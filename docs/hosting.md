# Hosting, Self-Hosting & Multi-Tenant Setup

Speaq runs cleanly in three modes:

1. **Hosted multi-tenant BYOK** — users bring their own free Google AI Studio key in **Settings → Gemini API Key** (encrypted at rest when `SPEAQ_KEY_ENCRYPTION_SECRET` is set, or browser-only otherwise). Their requests **never** consume or get blocked by another user's `ai_usage_log` counts.
2. **Single-key self-host** — you set `GEMINI_API_KEY` on your own server for personal/family use. Quota caps keep your daily budget predictable.
3. **Zero-key core learning** — omit both `GEMINI_API_KEY` and user keys. All A0–A2 lessons, FSRS v6 reviews, morphology drills, graded passages, verb paradigms, scenarios, stats, and automatic Web Speech pronunciation fallback work out of the box.

## 1. Database Setup (Neon Postgres)

Speaq uses **Neon Serverless Postgres** (`@neondatabase/serverless` over `drizzle-orm/neon-http`, 29 tables including `user_ai_keys`).

1. Create a free database at [neon.tech](https://neon.tech) and copy the pooled/direct Postgres connection string.
2. Copy `.env.example` to `.env.local` (or set env vars in your host) and configure:
   - `DATABASE_URL` — your Neon Postgres connection string (`?sslmode=require`)
   - `SESSION_SECRET` — generate with `openssl rand -hex 32`
   - `SPEAQ_KEY_ENCRYPTION_SECRET` *(recommended for hosted multi-tenant)* — generate a **separate** secret with `openssl rand -hex 32` so user BYOK keys are envelope-encrypted (AES-256-GCM) in Postgres and sync across devices
   - `GEMINI_API_KEY` *(optional)* — shared server key or single-user self-host key
3. Push the schema and seed the full curriculum (idempotent upsert; preserves all user progress):
   ```bash
   npm install
   npx drizzle-kit push --force
   npm run curriculum:validate
   npm run curriculum:seed
   ```
   *(Note: `src/data/generated/nateq-levantine.json` is already committed in the repo, so you only need `npm run curriculum:import-nateq` when regenerating from a sibling `kirqtech/nateq` checkout via `NATEQ_REPO_PATH`.)*

## 2. Optional Self-Host Signup Controls

Registration (`POST /api/auth/register`) is open by default (username + password, zero email overhead). For a private self-hosted instance:

- Set `SPEAQ_INVITE_CODE=your-secret-phrase` to require an invite code during signup, **or**
- Create your account first, then set `SPEAQ_ALLOW_SIGNUP=false` to lock down registration.

## 3. Deploying on Vercel

1. Import your fork into [Vercel](https://vercel.com/new) (Next.js App Router auto-detected).
2. Add environment variables from `.env.example`:
   - Required: `DATABASE_URL`, `SESSION_SECRET`
   - Recommended: `SPEAQ_KEY_ENCRYPTION_SECRET`
   - Optional: `GEMINI_API_KEY`, `TTS_STATIC_BASE_URL`, quota/signup vars
3. Deploy, then run once against your production `DATABASE_URL`:
   ```bash
   DATABASE_URL="postgresql://..." npx drizzle-kit push --force
   DATABASE_URL="postgresql://..." npm run curriculum:seed
   ```

## 4. Deploying with Docker

Build and run the multi-stage container:

```bash
docker build -t speaq .
docker run -d --name speaq -p 3000:3000 --env-file .env.local speaq
```

Push the schema and seed once (from your workstation or inside the container):

```bash
npx drizzle-kit push --force
npm run curriculum:seed
```

> Put Speaq behind HTTPS (Caddy, Nginx, Traefik, or Fly.io/Railway) so `secure` session cookies and mobile PWA installation/mic access (`getUserMedia` for Live Voice) work properly on Android/iOS.

## 5. Multi-Tenant vs Single-Key Quota Tracking

All AI usage logs carry `key_source` (`'server' | 'byok'`):

- **`key_source = 'byok'`** — user's own Gemini key (header or encrypted DB). **Never blocked** by global `ai_usage_log` counts, `GEMINI_API_KEY` absence, or server pool caps. Logged per user solely for observability in **Settings → AI Usage**.
- **`key_source = 'server'`** — shared `GEMINI_API_KEY`. Enforces atomic Postgres advisory-lock caps over `key_source = 'server'` rows only (defaulting to Google AI Studio free-tier limits: `450` Flash-Lite calls / `250K` tokens, `9000` Decision-2 calls, `10` TTS-Lite + `10` TTS-Flash uncached clips/day; Gemini Live is unguarded).
- For hosted instances that share a server key across multiple learners, optionally set fair-share per-user caps:
  ```env
  AI_PER_USER_FLASH_CALL_LIMIT=40
  AI_PER_USER_DECISION_CALL_LIMIT=100
  AI_PER_USER_TTS_LITE_LIMIT=5
  AI_PER_USER_TTS_FLASH_LIMIT=5
  ```

## 6. Eliminating the 20 Clips/Day Free-Tier TTS Bottleneck

Brand-new users on free-tier Gemini keys hit `10 + 10 = 20` uncached TTS clips/day fast during Units 00–01. Speaq layers **four** defenses:

1. **Pre-warmed static audio pack (`public/audio/tts/` or R2/S3/CDN):**
   - Lookup runs **before** Postgres or Gemini (0 DB reads, 0 quota spent).
   - Export already-cached clips from Postgres with **zero API calls**:
     ```bash
     npx tsx scripts/prewarm-tts.ts --dialect=all --units=0..5 --export-static=public/audio/tts
     ```
   - Either keep `public/audio/tts/` on disk (local/self-host) or upload it (including `manifest.json`) to Cloudflare R2 / S3 / Bunny CDN and set `TTS_STATIC_BASE_URL=https://audio.example.com/tts`.
2. **Shared Postgres `tts_audio_cache`:** Every synthesized clip is permanently cached and shared across **all** users on the instance — zero duplicate TTS calls ever.
3. **Browser Service Worker FIFO cache (`speaq-tts-v1`):** Stores up to 250 WAV blobs locally for instant offline replay.
4. **Automatic Web Speech fallback:** If an uncached clip hits `429`, `503` (no key), or network failure, `SpeakButton` and exercise audio cues automatically fall back to `window.speechSynthesis` (`ar-DZ` → `ar-TN`/`ar-MA`/`ar` for Darja; `ar-LB` → `ar-SY`/`ar-JO`/`ar-PS`/`ar` for Shami) with a calm one-time toast notification.

To gradually warm Units 00–05 into `tts_audio_cache` (respecting 3 RPM free-tier pacing):

```bash
# Always dry-run first (safe default — prints cached vs missing + free-tier day estimate)
npx tsx scripts/prewarm-tts.ts --dialect=algerian --units=0..5

# Synthesize up to 20 uncached clips (21s spacing respects 3 RPM)
npx tsx scripts/prewarm-tts.ts --dialect=algerian --units=0..5 --limit=20 --delay-ms=21000 --run

# Export to static pack for R2/CDN or public/audio/tts
npx tsx scripts/prewarm-tts.ts --dialect=algerian --units=0..5 --export-static=public/audio/tts
```
