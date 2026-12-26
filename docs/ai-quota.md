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

## Protection Layers

1. **Deterministic first:** Transliteration matching, Arabic normalization, tile checks, verb drills, and error tagging run locally with **0 API calls**.
2. **Permanent & TTL Postgres caching:**
   - `tts_audio_cache`: permanent WAV cache + in-flight per-key deduplication map so concurrent clicks trigger only 1 synthesis.
   - `ai_cache`: SHA-256 keyed responses (14d roleplay & voice debrief, 30d stories with deterministic target selection, 30d Decision-2, 90d deep rule explanations, 7d adaptive lessons).
3. **Atomic reservation (TOCTOU-proof on `neon-http`):**
   - `reserveQuotaSlot()` executes a single Postgres `WITH lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtext(...))) INSERT INTO ai_usage_log ... SELECT ... WHERE (...) < limit ... RETURNING id` statement.
   - Counts `status IN ('ok', 'error')` plus recent `'reserved'` rows (`< 5 min`) so charged upstream errors and malformed JSON cannot evade daily caps.
   - Safe `envInt()` parsing prevents `NaN` from disabling caps and allows `0` to intentionally disable any capped model.
4. **Clean failure isolation:**
   - `judgeAnswerWithDecisionModel` records actual `usage.total_input_tokens` / `total_output_tokens` and returns `error: true` on failure so `evaluateFreeTranslation` never silently cascades into `FLASH_LITE`.
   - All Flash-Lite JSON outputs are validated with Zod before caching or returning.
   - Chat routes validate `ai_chat_sessions.userId === user.id` and defer session creation until after generation succeeds (zero empty orphan sessions on `429`).

## TTS Pre-Warming (`scripts/prewarm-tts.ts`)

Pre-populates `tts_audio_cache` from curated lexemes and scenarios while skipping any clip already cached. Defaults to **`--dry-run`** unless `--run` is explicitly passed so nobody accidentally burns TTS quota:

```bash
# Inspect missing vs cached counts (default dry-run)
npx tsx scripts/prewarm-tts.ts --dialect=algerian --tier=1

# Include example sentences and scenario turns
npx tsx scripts/prewarm-tts.ts --dialect=all --tier=1 --include-examples --include-scenarios

# Synthesize up to 25 missing clips with 400ms pacing
npx tsx scripts/prewarm-tts.ts --dialect=algerian --tier=1 --limit=25 --delay-ms=400 --run
```

## Environment Variables (`.env.example`)

- `AI_DAILY_FLASH_CALL_LIMIT` (default `450`, real free RPD `500`)
- `AI_DAILY_FLASH_TOKEN_LIMIT` (default `250000`, falls back to legacy `AI_DAILY_TOKEN_LIMIT`)
- `AI_DAILY_DECISION_CALL_LIMIT` (default `9000`, real free RPD `10,000`)
- `AI_DAILY_TTS_LITE_LIMIT` (default `10`, falls back to legacy `AI_DAILY_TTS_LIMIT`; real free RPD `10`)
- `AI_DAILY_TTS_FLASH_LIMIT` (default `10`, real free RPD `10`; auto-fallback when `TTS_LITE` is capped or `429`s)
