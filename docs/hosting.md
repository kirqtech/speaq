# Hosting, Self-Hosting & Multi-Tenant Setup

Speaq runs cleanly in two runtime modes (pure BYOK — the web server **never** reads `process.env.GEMINI_API_KEY`):

1. **Hosted multi-tenant or self-hosted BYOK** — users bring their own free Google AI Studio key in **Settings → Gemini API Key** (AES-256-GCM encrypted in Postgres when `SPEAQ_KEY_ENCRYPTION_SECRET` is set, or browser-only `localStorage` + ephemeral header otherwise). Their requests **never** consume or get blocked by another user's `ai_usage_log` counts.
2. **Zero-key core learning** — omit user keys entirely. All lessons, Unit 00 previews, FSRS v6 reviews, morphology drills, graded passages, verb paradigms, scenarios, stats, and automatic Web Speech pronunciation fallback work out of the box.

*(CLI-only: `GEMINI_API_KEY` is read exclusively by `scripts/prewarm-tts.ts --run` for offline static audio pack generation.)*

## 1. Database Setup (Neon Postgres)

Speaq uses **Neon Serverless Postgres** (`@neondatabase/serverless` over `drizzle-orm/neon-http`, 29 tables including `user_ai_keys`).

1. Create a free database at [neon.tech](https://neon.tech) and copy the pooled/direct Postgres connection string.
2. Copy `.env.example` to `.env.local` (or set env vars in your host) and configure:
   - `DATABASE_URL` — your Neon Postgres connection string (`?sslmode=require`)
   - `SESSION_SECRET` — generate with `openssl rand -hex 32`
   - `SPEAQ_KEY_ENCRYPTION_SECRET` *(recommended for hosted multi-tenant)* — generate a **separate** secret with `openssl rand -hex 32` so user BYOK keys are envelope-encrypted (AES-256-GCM) in Postgres and sync across devices
   - `NEXT_PUBLIC_SITE_URL` *(recommended for production)* — canonical origin for OpenGraph / Twitter cards (`metadataBase`; defaults to `https://speaq.czett.tech`)
   - `GEMINI_TTS_DAILY_CAP` *(optional)* — per-user daily cap for `TTS_LITE` / `TTS_FLASH` before auto-falling back to `gemini-4-live` (default `10`)
   - `GEMINI_API_KEY` *(CLI-only)* — ignored by the web server; used only by `npx tsx scripts/prewarm-tts.ts --run`
3. Push the schema, baseline migrations, and seed the full curriculum (idempotent upsert; preserves all user progress):
   ```bash
   npm install
   npx drizzle-kit push --force && npm run db:migrate:baseline
   npm run curriculum:validate
   npm run curriculum:seed
   ```
   *(Note: `src/data/generated/nateq-levantine.json` is already committed in the repo, so you only need `npm run curriculum:import-nateq` when regenerating from a sibling `kirqtech/nateq` checkout via `NATEQ_REPO_PATH`.)*

### SQL Migrations (`src/db/migrations/`)

Incremental schema changes live as numbered `NNNN_slug.sql` files under `src/db/migrations/` and are tracked in `schema_migrations`:

```bash
npm run db:migrate:status    # Read-only: list applied vs pending migrations
npm run db:migrate:dry-run   # Read-only: show what would run
npm run db:migrate           # Apply all pending migrations
npm run db:migrate:baseline  # Mark existing files applied (blank/pushed DBs only)
```

- **Vercel production builds** automatically run `node scripts/migrate.mjs --vercel-prod-only` before `next build`, so `VERCEL_ENV=production` applies pending migrations and fails loudly on SQL errors. Preview and local builds skip automatically.
- **Initial blank DBs:** Always run `npx drizzle-kit push --force && npm run db:migrate:baseline` once (the numbered SQL files are incremental, not a full blank-DB bootstrap).
- **Never edit an already-applied migration file** — always add a new `NNNN_slug.sql` file.
- **Write idempotent SQL:** Statements execute sequentially over Neon HTTP (non-transactional, which also supports `CONCURRENTLY` and `ALTER TYPE ... ADD VALUE`). Use `IF NOT EXISTS` / `IF EXISTS` so partial failures are safe to re-run.

## 2. Optional Self-Host Signup Controls

Registration (`POST /api/auth/register`) is open by default (username + password, zero email overhead). For a private self-hosted instance:

- Set `SPEAQ_INVITE_CODE=your-secret-phrase` to require an invite code during signup, **or**
- Create your account first, then set `SPEAQ_ALLOW_SIGNUP=false` to lock down registration.

## 3. Deploying on Vercel

1. Import your fork into [Vercel](https://vercel.com/new) (Next.js App Router auto-detected).
2. Add environment variables from `.env.example`:
   - Required: `DATABASE_URL`, `SESSION_SECRET`
   - Recommended: `SPEAQ_KEY_ENCRYPTION_SECRET`, `NEXT_PUBLIC_SITE_URL`
   - Optional: `TTS_STATIC_BASE_URL`, `GEMINI_TTS_DAILY_CAP`, signup control vars (`SPEAQ_ALLOW_SIGNUP`, `SPEAQ_INVITE_CODE`)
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

## 5. Multi-Tenant Pure-BYOK Usage Tracking

All AI usage logs carry `key_source` (`'byok'` for live web traffic; legacy `'server'` rows remain isolated for historical queries):

- **`key_source = 'byok'`** — user's own Gemini key (header or encrypted DB). **Never blocked** by global `ai_usage_log` counts or server pool caps. Logged per user solely for observability in **Settings → AI Usage**.
- `resolveGeminiKey()` in `src/lib/ai/byok.ts` never reads `process.env.GEMINI_API_KEY` (`serverConfigured` is hardcoded `false`), so there is no shared server key pool to configure or protect with `AI_PER_USER_*` caps.

## 6. Eliminating the 20 Clips/Day Free-Tier TTS Bottleneck

Brand-new users on free-tier Gemini keys hit `10 + 10 = 20` uncached standard TTS clips/day quickly during Units 00–01. Speaq layers **five** defenses:

1. **Pre-warmed static audio pack (`public/audio/tts/` or R2/S3/CDN):**
   - Lookup runs **before** Postgres or Gemini (0 DB reads, 0 quota spent).
   - Export already-cached clips from Postgres with **zero API calls**:
     ```bash
     npx tsx scripts/prewarm-tts.ts --dialect=all --units=0..5 --export-static=public/audio/tts
     ```
   - Either keep `public/audio/tts/` on disk (local/self-host) or upload it (including `manifest.json`) to Cloudflare R2 / S3 / Bunny CDN and set `TTS_STATIC_BASE_URL=https://audio.example.com/tts`.
2. **Shared Postgres `tts_audio_cache`:** Every synthesized clip is permanently cached and shared across **all** users on the instance — zero duplicate TTS calls ever.
3. **Automatic `gemini-4-live` one-shot TTS fallback (`src/lib/ai/live-tts.ts`):** Once a user hits `GEMINI_TTS_DAILY_CAP` (default `10` RPD each on `TTS_LITE` and `TTS_FLASH`) or encounters `429`/transient errors, Speaq automatically opens a tight one-shot `gemini-4-live` read-aloud session, encodes the 24 kHz PCM16 audio to WAV, and caches it permanently in `tts_audio_cache`.
4. **Browser Service Worker FIFO cache (`speaq-tts-v1`):** Stores up to 250 audio blobs locally for instant offline replay.
5. **Automatic Web Speech fallback:** When keyless, offline, or if synthesis fails, `SpeakButton` and exercise audio cues automatically fall back to `window.speechSynthesis` using each track's BCP-47 priority list (`ar-DZ`, `ar-LB`, `de-DE`, `bg-BG`, `lt-LT`) with a calm one-time toast notification.

To gradually warm Units 00–05 into `tts_audio_cache` (respecting 3 RPM free-tier pacing):

```bash
# Always dry-run first (safe default — prints cached vs missing + free-tier day estimate)
npx tsx scripts/prewarm-tts.ts --dialect=algerian --units=0..5

# Synthesize up to 20 uncached clips (21s spacing respects 3 RPM)
npx tsx scripts/prewarm-tts.ts --dialect=algerian --units=0..5 --limit=20 --delay-ms=21000 --run

# Export to static pack for R2/CDN or public/audio/tts
npx tsx scripts/prewarm-tts.ts --dialect=algerian --units=0..5 --export-static=public/audio/tts
```
