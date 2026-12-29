# AI Quota Guard, Pure BYOK & Allowlisted Models

Speaq allowlists **five Google AI Studio models** inside `src/lib/ai/models.ts`:

| Model | Family | Real Free-Tier Limit (RPM / TPM / RPD) | Purpose | Runtime Quota Policy |
| --- | --- | --- | --- | --- |
| `gemini-4-live` | Live Voice | **Unlimited / 65K / Unlimited** | Bidirectional PCM voice roleplay via `v1alpha` ephemeral tokens (`30m` TTL), **plus** automatic one-shot TTS fallback (`src/lib/ai/live-tts.ts`) | **Unguarded (observability only)** |
| `gemini-3.5-flash-lite` | Flash-Lite | **15 / 250K / 500** | Roleplay tutor turns, i+1 micro-stories, rule coaching, adaptive repair lessons, live Boss Call debrief scorecards | BYOK user quota (logged per user) |
| `gemini-decision-2` | Decision | **200 / 50K / 10,000** | Semantic second-opinion grading on free-text misses (`v1beta`) | BYOK user quota (logged per user) |
| `gemini-3.8-flash-lite-tts` | TTS Lite | **3 / 10K / 10** | Primary cached speech synthesis (`Puck` Darja, `Kore` Shami, `Charon` DE, `Aoede` BG, `Leda` LT) | `GEMINI_TTS_DAILY_CAP` (default `10` RPD/user; permanent DB cache) |
| `gemini-3.8-flash-tts` | TTS Flash | **3 / 10K / 10** | Second-tier TTS when `TTS_LITE` hits its cap or `429`/transient errors | `GEMINI_TTS_DAILY_CAP` (default `10` RPD/user; auto-falls back to `gemini-4-live`) |

*(Additional free-tier pool models observed in AI Studio for future expansion: `gemini-2.5-flash-tts` 3/10K/10, `gemini-3.1-flash-lite` 15/250K/500, `gemini-decision-1` 200/50K/10K, `gemini-3.5-transcribe` 3/10K/25, `gemini-transcribe-live-1` Unlimited/50K/Unlimited.)*

Any call requesting a model outside this allowlist throws immediately via `assertAllowedModel()`.

## Pure BYOK Runtime (No Shared Server Key)

`resolveGeminiKey()` in `src/lib/ai/byok.ts` is **pure BYOK**:

- It **never** reads `process.env.GEMINI_API_KEY`.
- `getQuotaStatus()` hardcodes `serverConfigured: false`. There is **no** shared server key pool in the web runtime.
- Users optionally add their own free Google AI Studio key in **Settings → Gemini API Key** (`aistudio.google.com/apikey`). Key resolution follows strict precedence:
  1. **Ephemeral request header** `x-speaq-gemini-key` (browser-only mode when `SPEAQ_KEY_ENCRYPTION_SECRET` is unset, stored in `localStorage` and cleared on sign-out).
  2. **Envelope-encrypted DB row** in `user_ai_keys` (`AES-256-GCM`, HKDF-derived from `SPEAQ_KEY_ENCRYPTION_SECRET`, random 12-byte IV, auth tag verified). Plaintext keys are **never** stored in Postgres, **never** logged, and **never** returned by any `GET` endpoint.
  3. **None** (`BYOK_REQUIRED` / `403` on uncached AI endpoints; deterministic core lessons and Web Speech continue to work with zero key).

`POST /api/ai/key/test` verifies any key via `ai.models.get({ model: "gemini-3.5-flash-lite" })` with **zero token cost**.

`GEMINI_API_KEY` is read **only** by the offline CLI script `scripts/prewarm-tts.ts --run`.

## Automatic `gemini-4-live` One-Shot TTS Fallback

Standard Gemini TTS models cap at `10` RPD each (`gemini-3.8-flash-lite-tts` + `gemini-3.8-flash-tts`). To avoid leaving learners stranded after 20 uncached clips, `src/lib/ai/tts.ts` layers synthesis as follows:

1. **Pre-warmed static audio pack** (`TTS_STATIC_BASE_URL` or local `public/audio/tts/manifest.json`) — 0 DB reads, 0 API calls.
2. **Permanent shared Postgres `tts_audio_cache`** — hits serve instantly to all users at 0 quota cost.
3. **`gemini-3.8-flash-lite-tts`** — checked against per-user daily uncached usage via `getDailyTtsUsageCount()` and `getTtsDailyCap()` (`GEMINI_TTS_DAILY_CAP`, falling back to `AI_DAILY_TTS_LITE_LIMIT`, default `10`).
4. **`gemini-3.8-flash-tts`** — tried automatically when `TTS_LITE` hits its daily cap or returns `429`/transient errors (`GEMINI_TTS_DAILY_CAP`, falling back to `AI_DAILY_TTS_FLASH_LIMIT`, default `10`).
5. **`gemini-4-live` one-shot read-aloud (`src/lib/ai/live-tts.ts`)** — opens a fresh `v1alpha` WebSocket session with a strict verbatim `<speak>...</speak>` prompt (temperature `0`, zero intros/outros/Fusha drift), buffers 24 kHz PCM16 audio until `turnComplete`/`generationComplete`, immediately closes the session, encodes to RIFF/WAVE, and caches permanently in Postgres `tts_audio_cache` under `model_used = "gemini-4-live"`. Logged with `task: "tts_live_fallback"` so it never consumes standard TTS RPD budget.
6. **Automatic Web Speech fallback (`src/lib/audio/web-speech.ts`)** — used when no BYOK key is present, offline, or if the Live fallback hits a transient error.

## Why Live Is Unguarded & Other Models Are Logged

- **Gemini Live** has generous session limits, so it is **never** blocked by local token caps or daily session counters (returns `BYOK_REQUIRED` only when no user key is provided).
- Every row in `ai_usage_log` carries `key_source` (`'byok'` in live web traffic; legacy `'server'` rows remain isolated in quota queries for historical compatibility).
- `getQuotaStatus()` returns both `usage` (legacy `'server'` rows) and `byokUsage` (the authenticated user's own usage) so **Settings → AI Usage** shows accurate per-user observability.

## Live Boss Context Injection & Post-Call Debrief Pipeline

- **`POST /api/ai/live-token`** accepts optional `{ dialectId, unitId, scenarioSlug, scenarioContext, mode, pace, registerMode }`, hydrates Postgres context (unit title/goal + unit lexemes, up to 45 learner seen lexemes for comprehensible `i+1`, top 3 uncured `errorTag`s from `user_error_mastery`), builds the system prompt via `buildLiveBossSystemPrompt()`, and returns `{ token, model, expiresAt, unitTitle, targetWords, activeErrorTags, scenarioTitle }`.
- `buildLiveBossSystemPrompt()` keeps `gemini-4-live` strictly in the target spoken variety (e.g., Algiers urban Darja or urban Levantine Shami with zero Fusha bleed, or natural spoken DE/BG/LT), quietly creates natural openings to elicit active error tags, respects `registerMode` (`street` | `polite` | `natural`) and `pace` (`slow` | `natural` | `brisk`), and handles quick English rescue smoothly.
- **`POST /api/ai/live-debrief`** validates the call transcript with Zod, runs `generateVoiceCallDebrief()` on `gemini-3.5-flash-lite` (cached 14d, Zod-validated scorecard with `fluencyScore`, `purityScore`, `vocabReuseScore`, `strengths`, `fixes`, `leaks`, and `saveableVocab`), persists the session to `voice_sessions`, and gracefully returns a deterministic fallback scorecard if generation fails or no BYOK key is present.
- **`GET /api/ai/voice-sessions?dialect=algerian&limit=20`** returns recent persisted Boss Calls for the authenticated user and track.

## Protection Layers

1. **Deterministic first:** Transliteration matching, Arabic normalization, tile checks, verb drills, and error tagging run locally with **0 API calls**.
2. **Static pre-warmed TTS pack + permanent & TTL Postgres caching:**
   - `tts_audio_cache`: permanent shared WAV cache across all users + in-flight per-key deduplication map (`byok` isolated per user).
   - `ai_cache`: SHA-256 keyed responses (14d roleplay & voice debrief, 30d stories with deterministic target selection, 30d Decision-2, 90d deep rule explanations, 7d adaptive lessons).
3. **Fail-safe per-user TTS cap check:** `getDailyTtsUsageCount()` counts uncached `ok`/`error` calls and recent `reserved` rows (`< 5 min`) across UTC day before invoking `TTS_LITE` / `TTS_FLASH`, cleanly routing overflow to `gemini-4-live` instead of hammering 429s.
4. **Clean failure isolation:**
   - `judgeAnswerWithDecisionModel` records actual input/output tokens and returns `error: true` on failure so `evaluateFreeTranslation` never silently cascades into `FLASH_LITE`.
   - All Flash-Lite JSON outputs are validated with Zod before caching or returning.
   - Chat routes validate `ai_chat_sessions.userId === user.id` and defer session creation until after generation succeeds (zero empty orphan sessions on errors).

## TTS Pre-Warming & Static Export (`scripts/prewarm-tts.ts`)

Pre-populates `tts_audio_cache` from curated lexemes and scenarios while skipping any clip already cached. Defaults to **`--dry-run`** unless `--run` is explicitly passed:

```bash
# Inspect missing vs cached counts for onboarding Units 00–05 (default dry-run)
npx tsx scripts/prewarm-tts.ts --dialect=algerian --units=0..5

# Synthesize up to 20 missing clips with 21s spacing (CLI-only GEMINI_API_KEY)
npx tsx scripts/prewarm-tts.ts --dialect=algerian --units=0..5 --limit=20 --delay-ms=21000 --run

# Export already-cached DB clips to static files + manifest.json (0 API calls)
npx tsx scripts/prewarm-tts.ts --dialect=all --units=0..5 --export-static=public/audio/tts

# Include example sentences and scenario turns
npx tsx scripts/prewarm-tts.ts --dialect=all --tier=1 --include-examples --include-scenarios
```

## Environment Variables (`.env.example`)

- `SPEAQ_KEY_ENCRYPTION_SECRET` — optional 32+ byte secret enabling AES-256-GCM DB persistence for user BYOK keys (browser-only mode when unset).
- `GEMINI_TTS_DAILY_CAP` — optional global override for per-user daily uncached calls to `TTS_LITE` and `TTS_FLASH` before falling back to `gemini-4-live` (falls back to `AI_DAILY_TTS_LITE_LIMIT` / `AI_DAILY_TTS_FLASH_LIMIT`, default `10`).
- `TTS_STATIC_BASE_URL` — optional R2/S3/CDN base URL serving an exported static TTS pack + `manifest.json`.
- `GEMINI_API_KEY` — **CLI-only** for `scripts/prewarm-tts.ts --run`. Ignored by the web server.
- `NEXT_PUBLIC_SITE_URL` — optional canonical origin for OpenGraph / Twitter `metadataBase` in `src/app/layout.tsx` (defaults to `https://speaq.czett.tech`).
- *Legacy/vestigial server-pool vars* (`AI_DAILY_FLASH_CALL_LIMIT`, `AI_DAILY_FLASH_TOKEN_LIMIT`, `AI_DAILY_DECISION_CALL_LIMIT`, `AI_PER_USER_*`): retained in code for backwards compatibility only; not enforced for pure-BYOK web traffic.
