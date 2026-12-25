# AI Quota Guard & Allowlisted Models

Speaq allowlists **five Google AI Studio models** inside `src/lib/ai/models.ts`:

| Model | Family | Purpose | Daily Quota Guard |
| --- | --- | --- | --- |
| `gemini-4-live` | Live Voice | Bidirectional PCM voice roleplay via `v1alpha` ephemeral tokens (`30m` TTL) | **None (unlimited / observability only)** — rate limits are generous |
| `gemini-3.5-flash-lite` | Flash-Lite | Roleplay tutor turns, i+1 micro-stories, rule coaching, adaptive repair lessons | **Strict & isolated** (`AI_DAILY_FLASH_CALL_LIMIT` + `AI_DAILY_FLASH_TOKEN_LIMIT`) |
| `gemini-decision-2` | Decision | Semantic second-opinion grading on free-text misses (`v1beta`) | **Strict & isolated** (`AI_DAILY_DECISION_CALL_LIMIT`) |
| `gemini-3.8-flash-lite-tts` | TTS Lite | Primary cached Arabic speech synthesis (`Kore` Shami / `Puck` Darja) | **Strict & isolated** (`AI_DAILY_TTS_LITE_LIMIT`, permanent DB cache) |
| `gemini-3.8-flash-tts` | TTS Flash | Fallback TTS only when `TTS_LITE` hits `429`/transient errors | **Strict & isolated** (`AI_DAILY_TTS_FLASH_LIMIT`) |

Any call requesting a model outside this allowlist throws immediately via `assertAllowedModel()`.

## Why Live Is Unguarded & Flash/Flash-Lite Are Hardened

- **Gemini Live** has generous session limits, so it is **never** blocked by local token caps or daily session counters (only returns `503` if `GEMINI_API_KEY` is missing). Token issuance is logged purely for observability.
- **Flash-Lite, Decision-2, TTS-Lite, and TTS-Flash** each have **isolated budgets** — exhausting TTS tokens or Flash-Lite calls can never block Live or Decision-2 (and vice versa).

## Protection Layers

1. **Deterministic first:** Transliteration matching, Arabic normalization, tile checks, verb drills, and error tagging run locally with **0 API calls**.
2. **Permanent & TTL Postgres caching:**
   - `tts_audio_cache`: permanent WAV cache + in-flight per-key deduplication map so concurrent clicks trigger only 1 synthesis.
   - `ai_cache`: SHA-256 keyed responses (14d roleplay, 30d stories with deterministic target selection, 30d Decision-2, 90d deep rule explanations, 7d adaptive lessons).
3. **Atomic reservation (TOCTOU-proof on `neon-http`):**
   - `reserveQuotaSlot()` executes a single Postgres `WITH lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtext(...))) INSERT INTO ai_usage_log ... SELECT ... WHERE (...) < limit ... RETURNING id` statement.
   - Counts `status IN ('ok', 'error')` plus recent `'reserved'` rows (`< 5 min`) so charged upstream errors and malformed JSON cannot evade daily caps.
   - Safe `envInt()` parsing prevents `NaN` from disabling caps and allows `0` to intentionally disable any capped model.
4. **Clean failure isolation:**
   - `judgeAnswerWithDecisionModel` records actual `usage.total_input_tokens` / `total_output_tokens` and returns `error: true` on failure so `evaluateFreeTranslation` never silently cascades into `FLASH_LITE`.
   - All Flash-Lite JSON outputs are validated with Zod before caching or returning.
   - Chat routes validate `ai_chat_sessions.userId === user.id` and defer session creation until after generation succeeds (zero empty orphan sessions on `429`).

## Environment Variables (`.env.example`)

- `AI_DAILY_FLASH_CALL_LIMIT` (default `40`)
- `AI_DAILY_FLASH_TOKEN_LIMIT` (default `40000`, falls back to legacy `AI_DAILY_TOKEN_LIMIT`)
- `AI_DAILY_DECISION_CALL_LIMIT` (default `80`)
- `AI_DAILY_TTS_LITE_LIMIT` (default `120`, falls back to legacy `AI_DAILY_TTS_LIMIT`)
- `AI_DAILY_TTS_FLASH_LIMIT` (default `25`)
