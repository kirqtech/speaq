<p align="center">
  <img src="docs/assets/banner-dark.png" alt="speaq — Arabic as it's actually spoken." width="100%" />
</p>

Speaq is an open-source, mobile-first PWA for learning **Algiers Darja** and **Levantine Shami** separately from A0 to A2 — not Fusha. Core learning works without an API key, the code is MIT-licensed, and a live instance runs at [speaq.czett.tech](https://speaq.czett.tech).

## Screenshots

<p align="center">
  <img src="docs/screenshots/today-darja-mobile.png" alt="Today view — Algerian Darja (mobile)" width="190" />
  <img src="docs/screenshots/today-shami-mobile.png" alt="Today view — Levantine Shami (mobile)" width="190" />
  <img src="docs/screenshots/path-darja-mobile.png" alt="Path view — Unit 00 (mobile)" width="190" />
  <img src="docs/screenshots/auth-mobile.png" alt="Sign-in and dialect preview (mobile)" width="190" />
</p>

<p align="center">
  <img src="docs/screenshots/talk-darja-desktop.png" alt="Talk live voice studio — Algerian Darja (desktop)" width="780" />
</p>

## What's Inside

- 24 units (`0..23`) per dialect, kept separate with anti-Fusha and cross-dialect guards across lessons, diagnostics, contrast pairs, and voice roleplay.
- FSRS v6 review scheduling with four mastery axes (`recognition`, `production`, `reading_plain`, `listening`). Stage 1 teaches new words in groups of up to 5 before quizzing, fades harakat over time, and flags spoken errors such as split negation (`ما...ش`), gender, prefixes, and Fusha substitutions.
- No API key required for the core course: all units, reviews, morphology drills, reading passages, verb paradigms, branching scenarios, and contrast pairs run deterministically.
- Optional BYOK Gemini support in Settings for TTS (`gemini-3.8-flash-lite-tts` / `gemini-3.8-flash-tts`), text roleplay, rule explanations, micro-stories, and Live Voice calls (`gemini-4-live`).
- Warm dark PWA shell (`#090706` Casbah Espresso for Darja, `#070908` Damascus Walnut for Shami) with a service worker caching up to 250 TTS audio clips and Web Speech fallback (`ar-DZ` / `ar-LB`).
- Stack: Next.js 16, React 19, Drizzle ORM, Neon Postgres, and TypeScript.

### Verified Curriculum Counts

| Track | Units | Skills / Stages | Curated Lexemes | Nateq Corpus | Morph Drills | Passages (`i+1`) | Verbs (8/8) | Scenarios |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Algiers Darja | 24 | 100 / 500 | 1,194 | — | 110 | 22 (avg 92.4%) | 36 | 21 |
| Levantine Shami | 24 | 100 / 500 | 723 | 2,517 | 110 | 22 (avg 91.9%) | 36 | 21 |

Shared across both dialects: 220 Darja ↔ Shami contrast pairs, 48 grammar cards, 44 HVPT minimal pairs, and 46 clitic templates. Full breakdown in [docs/curriculum.md](docs/curriculum.md).

## Optional Gemini BYOK Setup

You can run the full A0–A2 curriculum without a Gemini key. If you want Gemini TTS, AI roleplay, coaching notes, or Live Voice calls:

1. Open [aistudio.google.com/apikey](https://aistudio.google.com/apikey), sign in with Google, and create a free-tier API key.
2. In Speaq, go to **Settings → Gemini API Key**, paste the key, and tap **Test key** (uses 0 tokens).
3. Tap **Save key**:
   - When `SPEAQ_KEY_ENCRYPTION_SECRET` is configured on the server, the key is encrypted with AES-256-GCM in Postgres and synced across devices. It is never stored in plaintext or returned by an API route.
   - Without that env var, the key stays in the current browser (`localStorage` + ephemeral request header) and is cleared on sign-out.

Google AI Studio's free tier limits `gemini-3.8-flash-lite-tts` and `gemini-3.8-flash-tts` to **3 RPM / 10 RPD each** (20 uncached clips per day total). Speaq deduplicates and caches generated clips in Postgres, can serve pre-generated static audio from `public/audio/tts/` or a CDN via `TTS_STATIC_BASE_URL`, and falls back to the device's Web Speech voice (`ar-DZ` / `ar-LB`) when uncached requests return `429`.

## Self-Hosting Quick Start

1. Copy `.env.example` to `.env.local` and set:
   - `DATABASE_URL` — Postgres connection string (e.g. [Neon](https://neon.tech))
   - `SESSION_SECRET` — `openssl rand -hex 32`
   - `SPEAQ_KEY_ENCRYPTION_SECRET` *(recommended)* — `openssl rand -hex 32` for encrypted cross-device BYOK storage
   - `GEMINI_API_KEY` *(optional)* — shared server key or single-user self-host key
2. Push the schema, validate curriculum data, and seed Postgres (idempotent upsert; preserves user progress):
   ```bash
   npm install
   npx drizzle-kit push --force
   npm run curriculum:validate
   npm run curriculum:seed
   ```
3. Run locally:
   ```bash
   npm run dev
   ```
4. Verify:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

Deployment works on Vercel, Docker (`Dockerfile` included), or any Node 22 host. See [docs/hosting.md](docs/hosting.md) for details.

## Spot a Dialect Slip?

If you speak Algiers Darja or Levantine Shami natively and spot an unnatural word, Fusha leak, or cross-dialect mix-up:

- Report it with the [dialect slip issue template](.github/ISSUE_TEMPLATE/dialect-slip.yml) (used to track curriculum fixes).
- Review the priority onboarding units in [docs/native-qa.md](docs/native-qa.md) (Algiers Units 00–05 and Shami Units 00–03).

## Docs

- [Hosting & Self-Hosting](docs/hosting.md)
- [Native Dialect QA Checklist](docs/native-qa.md)
- [AI Quota Guard, BYOK & Models](docs/ai-quota.md)
- [Curriculum Overview](docs/curriculum.md)
- [Architecture & Database](docs/architecture.md)
- [Pedagogy & Learning Engine](docs/pedagogy.md)
- [Nateq Integration & Mastery Bridge](docs/nateq-bridge.md)

## License

[MIT](LICENSE)
