# Speaq — Spoken Algiers Darja & Levantine Shami (Zero to A2)

**Not Fusha.** Speaq is a mobile-first, open-source PWA built to take learners from zero vocabulary and grammar (assuming basic harakat reading) to **real spoken and listening fluency** in **Algerian Darja (Algiers / Central)** and **Levantine Shami (Damascus / Beirut / Amman)** separately.

- **Authentic spoken Arabic only:** Strict anti-Fusha and anti-cross-dialect guards across curriculum, diagnostics, contrast pairs, and live AI voice roleplay.
- **Zero API key required for core learning:** All 24 units (`0..23`) per dialect, FSRS v6 reviews, morphology drills, graded reading passages, 72 verb paradigms, 42 branching scenarios, and 220 Darja ↔ Shami contrast pairs work deterministically with no key at all.
- **Optional BYOK Gemini AI:** Bring your own free Google AI Studio key in Settings for HD native-sounding TTS (`gemini-3.8-flash-lite-tts` / `gemini-3.8-flash-tts`), text roleplay, rule coaching, micro-stories, and Live Voice Boss Calls (`gemini-4-live`).
- **Honest mastery & FSRS v6:** Micro-wave Stage 1 teaches every word in calm groups of ≤5 before quizzing, tracks 4 mastery axes (`recognition`, `production`, `reading_plain`, `listening`), fades harakat adaptively, and flags real spoken errors (split negation `ما...ش`, gender, prefixes, Fusha leaks).
- **Zero-to-A2 scale (verified):** 1,917 curated lexemes + 2,517 unique Nateq Levantine entries · 1,000 mastery-gated stages · 220 morphology drills · 44 graded `i+1` reading passages · 72 linked 8/8 verbs · 42 branching scenarios · 220 contrast pairs · 44 HVPT minimal pairs.
- **6.7" Android-first OLED PWA:** Warm Casbah Espresso / Algiers Terracotta palette for Darja and Damascus Walnut / Cedar Emerald for Shami, offline service worker caching (up to 250 TTS blobs), and automatic device-voice fallback when uncached audio hits limits.

## 2-Minute BYOK Gemini Setup (Optional, Free Tier)

You can use the entire A0–A2 course without an API key. To unlock HD Arabic audio, AI roleplay, coaching explanations, and Live Voice calls:

1. Open [aistudio.google.com/apikey](https://aistudio.google.com/apikey), sign in with Google, and click **Create API key** (free tier, no credit card needed).
2. In Speaq, open **Settings → Gemini API Key**, paste your key, and tap **Test key** (uses **0 tokens**).
3. Tap **Save key**:
   - On servers with `SPEAQ_KEY_ENCRYPTION_SECRET` set, your key is **envelope-encrypted (AES-256-GCM)** in Postgres and syncs across your devices (never stored in plaintext, never returned by any API).
   - Without that env var, your key stays in **this browser only** (`localStorage` + ephemeral header) and clears automatically on sign-out.

> **Free-tier TTS note:** Google AI Studio caps `gemini-3.8-flash-lite-tts` and `gemini-3.8-flash-tts` at **3 RPM / 10 RPD each** (20 uncached clips/day total). Speaq automatically deduplicates and caches every clip permanently in Postgres (and optionally serves pre-warmed static packs from `public/audio/tts/` or R2/CDN via `TTS_STATIC_BASE_URL`), plus falls back seamlessly to your device's built-in Web Speech voice (`ar-DZ`/`ar-LB`) whenever uncached clips hit `429`.

## Self-Hosting Quick Start

1. **Configure env vars:** Copy `.env.example` → `.env.local` and set:
   - `DATABASE_URL` — free Postgres from [Neon](https://neon.tech)
   - `SESSION_SECRET` — `openssl rand -hex 32`
   - `SPEAQ_KEY_ENCRYPTION_SECRET` *(recommended)* — `openssl rand -hex 32` (enables cross-device encrypted BYOK storage)
   - `GEMINI_API_KEY` *(optional)* — shared server or single-user self-host key
2. **Push schema, validate, and seed** (idempotent upsert — preserves user progress):
   ```bash
   npm install
   npx drizzle-kit push --force
   npm run curriculum:validate
   npm run curriculum:seed
   ```
3. **Run locally:**
   ```bash
   npm run dev
   ```
4. **Verify:**
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

Deploy via **Vercel**, **Docker** (`Dockerfile` included), or any Node 22 host — see the full [Hosting & Multi-Tenant Setup Guide](docs/hosting.md).

## Spot a Dialect Slip?

Spoken dialect accuracy matters more than textbook perfection. If you're a native speaker of **Algiers Darja** or **Levantine Shami**:

- Open a quick issue using the **[Spot a dialect slip?](.github/ISSUE_TEMPLATE/dialect-slip.yml)** template (turns directly into curriculum PRs!).
- Help review the priority onboarding units in the **[Native Dialect QA Checklist](docs/native-qa.md)** (Algiers Units 00–05 & Shami Units 00–03).

## Screenshots

<p align="center">
  <img src="docs/screenshots/today-darja-mobile.png" alt="Speaq Today view — Algerian Darja (mobile)" width="220" />
  <img src="docs/screenshots/today-shami-mobile.png" alt="Speaq Today view — Levantine Shami (mobile)" width="220" />
  <img src="docs/screenshots/path-darja-mobile.png" alt="Speaq Path view — Unit 00 (mobile)" width="220" />
</p>

<p align="center">
  <img src="docs/screenshots/talk-darja-desktop.png" alt="Speaq Talk Live Voice Studio — Algerian Darja (desktop)" width="680" />
</p>

## Docs

- [Hosting, Self-Hosting & Multi-Tenant Setup](docs/hosting.md)
- [Native Dialect QA Checklist](docs/native-qa.md)
- [AI Quota Guard, BYOK & Allowlisted Models](docs/ai-quota.md)
- [Curriculum Overview & Verified Counts](docs/curriculum.md)
- [Architecture & Database](docs/architecture.md)
- [Pedagogy & Learning Engine](docs/pedagogy.md)
- [Nateq Integration & Mastery Bridge](docs/nateq-bridge.md)

## License

[MIT](LICENSE)
