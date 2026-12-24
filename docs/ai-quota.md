# AI Quota Guard & Allowed Models

Speaq strictly allowlists **only three Google AI Studio models** inside `src/lib/ai/models.ts`:

| Model | Purpose | Method |
| --- | --- | --- |
| `gemini-3.5-flash-lite` | Roleplay tutor turns, i+1 micro-stories, coaching feedback | `ai.models.generateContent` |
| `gemini-decision-2` | Optional semantic second-opinion grading on free-text misses | `ai.decisions.create` (`v1beta`) |
| `gemini-4-live` | Single-use ephemeral tokens for live voice roleplay sessions | `ai.authTokens.create` (`v1alpha`) |

Any call requesting another model throws immediately via `assertAllowedModel()`.

## Quota Protection Layers

1. **Deterministic first:** Transliteration matching, Arabic normalization, tile checks, verb drills, and error tagging all execute locally in TypeScript with **zero API calls**.
2. **Postgres Response Cache (`ai_cache`):** SHA-256 keyed cache stores roleplay turns (14d TTL), stories (30d TTL), and Decision-2 judgments (30d TTL). Cached hits cost **0 quota**.
3. **Daily Ledger & Soft Caps (`ai_usage_log`):** Controlled by `.env.local`:
   - `AI_DAILY_FLASH_CALL_LIMIT` (default `40`)
   - `AI_DAILY_DECISION_CALL_LIMIT` (default `80`)
   - `AI_DAILY_LIVE_SESSION_LIMIT` (default `4`)
   - `AI_DAILY_TOKEN_LIMIT` (default `60000`)
4. **Live visibility:** Displayed directly in the AI Tutor view and Stats API so you always see remaining budget and cache hit count.
