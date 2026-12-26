# AI Quota Guard & Allowlisted Models

Speaq allowlists **five Google AI Studio models** inside `src/lib/ai/models.ts`:

| Model | Family | Real Free-Tier Limit (RPM / TPM / RPD) | Purpose | Daily Quota Guard |
| --- | --- | --- | --- | --- |
| `gemini-4-live` | Live Voice | **Unlimited / 65K / Unlimited** | Bidirectional PCM voice roleplay via `v1alpha` ephemeral tokens (`30m` TTL) | **None (unguarded / observability only)** |
| `gemini-3.5-flash-lite` | Flash-Lite | **15 / 250K / 500** | Roleplay tutor turns, i+1 micro-stories, rule coaching, adaptive repair lessons, live Boss Call debrief scorecards | `AI_DAILY_FLASH_CALL_LIMIT` (`450`) + `AI_DAILY_FLASH_TOKEN_LIMIT` (`250000`) |
| `gemini-decision-2` | Decision | **200 / 50K / 10,000** | Semantic second-opinion grading on free-text misses (`v1beta`) | `AI_DAILY_DECISION_CALL_LIMIT` (`9000`) |
| `gemini-3.8-flash-lite-tts` | TTS Lite | **3 / 10K / 10** | Primary cached Arabic speech synthesis (`Kore` Shami / `Puck` Darja) | `AI_DAILY_TTS_LITE_LIMIT` (`10`, permanent DB cache) |
| `gemini-3.8-flash-tts` | TTS Flash | **3 / 10K / 10** | Fallback TTS when `TTS_LITE` hits its daily cap or `429`/transient errors | `AI_DAILY_TTS_FLASH_LIMIT` (`10`, `20` total uncached clips/day) |

*(Additional free-tier pool models observed in AI Studio for future expansion: `gemini-2.5-flash-tts` 3/10K/10, `gemini-3.1-flash-lite` 15/250K/500, `gemini-decision-1` 200/50K/10K, `gemini-3.5-transcribe` 3/10K/25, `gemini-transcribe-live-1` Unlimited/50K/Unlimited.)*

Any call requesting a model outside this allowlist throws immediately via `assertAllowedModel()`.

## Why Live Is Unguarded & Flash/Flash-Lite Are Hardened

- **Gemini Live** has generous session limits, so it is **never** blocked by local token caps or daily session counters (only returns `503` if `GEMINI_API_KEY` is missing). Token issuance is logged purely for observability.
- **Flash-Lite, Decision-2, TTS-Lite, and TTS-Flash** each have **isolated budgets** — exhausting TTS tokens or Flash-Lite calls can never block Live or Decision-2 (and vice versa).

## Live Boss Context Injection & Post-Call Debrief Pipeline

- **`POST /api/ai/live-token`** accepts optional `{ dialectId, unitId, scenarioSlug, scenarioContext, mode, pace, registerMode }`, hydrates Postgres context (unit title/goal + unit lexemes, up to 45 learner seen lexemes for comprehensible `i+1`, top 3 uncured `errorTag`s from `user_error_mastery`), builds the system prompt via `buildLiveBossSystemPrompt()`, and returns `{ token, model, expiresAt, unitTitle, targetWords, activeErrorTags, scenarioTitle }`.
- `buildLiveBossSystemPrompt()` keeps `gemini-4-live` strictly in Algiers urban Darja or urban Levantine Shami (zero Fusha bleed), quietly creates natural openings to elicit active error tags, respects `registerMode` (`street` | `polite` | `natural`) and `pace` (`slow` | `natural` | `brisk`), and handles quick English rescue smoothly.
- **`POST /api/ai/live-debrief`** validates the call transcript with Zod, runs `generateVoiceCallDebrief()` on `gemini-3.5-flash-lite` (cached 14d, atomic quota reservation, Zod-validated scorecard with `fluencyScore`, `purityScore`, `vocabReuseScore`, `strengths`, `fixes`, `leaks`, and `saveableVocab`), persists the session to `voice_sessions`, and gracefully returns a deterministic fallback scorecard (with `quotaBlocked` / `configError`) if quota is hit or `GEMINI_API_KEY` is unset.
- **`GET /api/ai/voice-sessions?dialect=algerian&limit=20`** returns recent persisted Boss Calls for the authenticated user and dialect.

## BYOK Gemini Keys & Security (`src/lib/ai/byok.ts`)

Users can optionally add their own Google AI Studio key in **Settings → Gemini API Key** (`aistudio.google.com/apikey`). Key resolution follows strict precedence:

1. **Ephemeral request header** `x-speaq-gemini-key` (browser-only mode when `SPEAQ_KEY_ENCRYPTION_SECRET` is unset, stored in `localStorage` and cleared on sign-out).
2. **Envelope-encrypted DB row** in `user_ai_keys` (`AES-256-GCM`, HKDF-derived from `SPEAQ_KEY_ENCRYPTION_SECRET`, random 12-byte IV, auth tag verified). Plaintext keys are **never** stored in Postgres, **never** logged, and **never** returned by any `GET` endpoint.
3. **Server `GEMINI_API_KEY`** (shared fallback pool or single-key self-host).

`POST /api/ai/key/test` verifies any key via `ai.models.get({ model: "gemini-3.5-flash-lite" })` with **zero token cost**.

## Quota Isolation: BYOK vs Shared Server Key

Every row in `ai_usage_log` carries `key_source` (`'server' | 'byok'`):

- **`key_source = 'byok'`** — user's own key is **never** blocked by another user's `ai_usage_log` counts, server pool caps, or missing `GEMINI_API_KEY`. Logged per user solely for observability in **Settings → AI Usage**.
- **`key_source = 'server'`** — atomic Postgres advisory-lock caps count **only** `key_source = 'server'` rows. For hosted multi-tenant instances sharing a server key, optional fair-share per-user caps can be set via `AI_PER_USER_FLASH_CALL_LIMIT`, `AI_PER_USER_DECISION_CALL_LIMIT`, `AI_PER_USER_TTS_LITE_LIMIT`, and `AI_PER_USER_TTS_FLASH_LIMIT`.

## Protection Layers

1. **Deterministic first:** Transliteration matching, Arabic normalization, tile checks, verb drills, and error tagging run locally with **0 API calls**.
2. **Static pre-warmed TTS pack + permanent & TTL Postgres caching:**
   - Static audio pack (`TTS_STATIC_BASE_URL` R2/CDN or local `public/audio/tts/manifest.json`) checked **before** Postgres or Gemini (0 DB reads, 0 quota spent).
   - `tts_audio_cache`: permanent shared WAV cache across all users + in-flight per-key deduplication map (`byok` isolated from `server`).
   - Automatic Web Speech fallback (`src/lib/audio/web-speech.ts`) when uncached TTS hits `429`, `503`, or network errors, with a calm one-time session toast.
   - `ai_cache`: SHA-256 keyed responses (14d roleplay & voice debrief, 30d stories with deterministic target selection, 30d Decision-2, 90d deep rule explanations, 7d adaptive lessons).
3. **Atomic reservation (TOCTOU-proof on `neon-http`):**
   - `reserveQuotaSlot()` executes a single Postgres `WITH lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtext(...))) INSERT INTO ai_usage_log ... SELECT ... WHERE (...) < limit ... RETURNING id` statement.
   - Counts `status IN ('ok', 'error')` plus recent `'reserved'` rows (`< 5 min`) so charged upstream errors and malformed JSON cannot evade daily caps.
   - Safe `envInt()` parsing prevents `NaN` from disabling caps and allows `0` to intentionally disable any capped model.
4. **Clean failure isolation:**
   - `judgeAnswerWithDecisionModel` records actual `usage.total_input_tokens` / `total_output_tokens` and returns `error: true` on failure so `evaluateFreeTranslation` never silently cascades into `FLASH_LITE`.
   - All Flash-Lite JSON outputs are validated with Zod before caching or returning.
   - Chat routes validate `ai_chat_sessions.userId === user.id` and defer session creation until after generation succeeds (zero empty orphan sessions on `429`).

## TTS Pre-Warming & Static Export (`scripts/prewarm-tts.ts`)

Pre-populates `tts_audio_cache` from curated lexemes and scenarios while skipping any clip already cached. Defaults to **`--dry-run`** unless `--run` is explicitly passed so nobody accidentally burns TTS quota:

```bash
# Inspect missing vs cached counts for onboarding Units 00–05 (default dry-run)
npx tsx scripts/prewarm-tts.ts --dialect=algerian --units=0..5

# Synthesize up to 20 missing clips with 21s spacing (respects 3 RPM free tier)
npx tsx scripts/prewarm-tts.ts --dialect=algerian --units=0..5 --limit=20 --delay-ms=21000 --run

# Export already-cached DB clips to static files + manifest.json (0 API calls)
npx tsx scripts/prewarm-tts.ts --dialect=all --units=0..5 --export-static=public/audio/tts

# Include example sentences and scenario turns
npx tsx scripts/prewarm-tts.ts --dialect=all --tier=1 --include-examples --include-scenarios
```

## Environment Variables (`.env.example`)

- `SPEAQ_KEY_ENCRYPTION_SECRET` (optional 32+ byte secret enabling AES-256-GCM DB persistence for user BYOK keys; browser-only mode when unset)
- `TTS_STATIC_BASE_URL` (optional R2/S3/CDN base URL serving an exported static TTS pack + `manifest.json`)
- `AI_DAILY_FLASH_CALL_LIMIT` (default `450`, real free RPD `500`)
- `AI_DAILY_FLASH_TOKEN_LIMIT` (default `250000`, falls back to legacy `AI_DAILY_TOKEN_LIMIT`)
- `AI_DAILY_DECISION_CALL_LIMIT` (default `9000`, real free RPD `10,000`)
- `AI_DAILY_TTS_LITE_LIMIT` (default `10`, falls back to legacy `AI_DAILY_TTS_LIMIT`; real free RPD `10`)
- `AI_DAILY_TTS_FLASH_LIMIT` (default `10`, real free RPD `10`; auto-fallback when `TTS_LITE` is capped or `429`s)
- `AI_PER_USER_FLASH_CALL_LIMIT`, `AI_PER_USER_DECISION_CALL_LIMIT`, `AI_PER_USER_TTS_LITE_LIMIT`, `AI_PER_USER_TTS_FLASH_LIMIT` (optional fair-share caps for hosted multi-tenant instances sharing the server key)
