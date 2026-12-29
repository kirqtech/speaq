<p align="center">
  <img src="docs/assets/banner-dark.png" alt="speaq — Languages as they're actually spoken." width="100%" />
</p>

`speaq` is an open-source, mobile-first PWA for learning languages as people actually speak them — not stiff textbook prose. It evolved from a spoken-Arabic trainer into a modular multi-language platform built on `LanguagePack`s, keeping **Algerian Darja** and **Levantine Shami** as the flagship A0–A2 tracks alongside Unit 00 starter packs for **German**, **Bulgarian**, and **Lithuanian**. Core learning works without an API key, the code is MIT-licensed, and a live instance runs at [speaq.czett.tech](https://speaq.czett.tech).

## Languages & Palette

| Track (`trackId`) | Language / Dialect | Status | Accent | Locale / Gemini Voice |
| --- | --- | --- | --- | --- |
| `algerian` | Arabic · Algerian Darja | Flagship (Units 00–23) | `#df7d54` | `ar-DZ` · `Puck` |
| `shami` | Arabic · Levantine Shami | Flagship (Units 00–23) | `#1ea67a` | `ar-LB` · `Kore` |
| `german` | German (*Umgangssprache*) | Starter (Unit 00) | `#cfae62` | `de-DE` · `Charon` |
| `bulgarian` | Bulgarian (standard spoken) | Starter (Unit 00) | `#5ca37e` | `bg-BG` · `Aoede` |
| `lithuanian` | Lithuanian (standard spoken) | Starter (Unit 00) | `#d89c46` | `lt-LT` · `Leda` |

All track accents, `--note`, `--voice`, and `--ink-on-accent` pairings are tuned against dark obsidian surfaces (`#090706`–`#090807`) for WCAG 2.1 AA contrast (`≥ 4.5:1`). Bulgarian text enables OpenType localized Cyrillic glyphs (`[lang="bg"] { font-feature-settings: "locl" 1; }`) via Sofia Sans, and Latin-ext subsets cover Lithuanian diacritics (`ą č ę ė į š ų ū ž`).

## Screenshots

<p align="center">
  <img src="docs/screenshots/today-darja-mobile.png" alt="Today view — Algerian Darja (mobile)" width="190" />
  <img src="docs/screenshots/today-shami-mobile.png" alt="Today view — Levantine Shami (mobile)" width="190" />
  <img src="docs/screenshots/path-darja-mobile.png" alt="Path view — Unit 00 (mobile)" width="190" />
  <img src="docs/screenshots/auth-mobile.png" alt="Sign-in and track preview (mobile)" width="190" />
</p>

<p align="center">
  <img src="docs/screenshots/talk-darja-desktop.png" alt="Talk live voice studio — Algerian Darja (desktop)" width="780" />
</p>

## What's Inside

- **5 language tracks (`LanguagePack`):** Flagship A0–A2 Arabic tracks (**Algerian Darja** & **Levantine Shami**, Units 00–23) stay strictly separate with anti-Fusha and cross-dialect guards, alongside Unit 00 starter packs for **German**, **Bulgarian**, and **Lithuanian** (16 everyday lexemes, 3 core verbs, 1 spoken grammar note, and 1 café scenario each, ready for native review in [docs/native-review-checklist.md](docs/native-review-checklist.md)).
- **Interactive 3D globe & zero-account preview:** Explore tracks on the landing screen via `SpeaqGlobe` and try real Unit 00 phrases with Web Speech playback in `Unit00Preview` before creating an account.
- **Optional Script Bootcamp:** Non-Latin learners can open `ScriptBootcampModal` for Arabic script basics (short vowels, connectors, Arabizi digits, sun letters) or Cyrillic false friends and Bulgarian signatures (`Щ`, `Ъ`, `Ь`, etc.).
- **Guided Echo & Live Voice Call soft-lock:** Talk Studio supports `gemini-4-live` voice roleplay with unit/error context injection, Guided Echo repetition, Call soft-lock safeguards, and persistent post-call debrief scorecards saved to Postgres.
- **FSRS v6 scheduling:** Four mastery axes (`recognition`, `production`, `reading_plain`, `listening`), leech detection, and spiral revisits across **19 exercise kinds** (including `type_target` and `dictation` for non-Arabic tracks). Arabic tracks add adaptive harakat fading and spoken error diagnostics (split negation `ما...ش`, gender, prefixes, Fusha slips).
- **Keyless core learning:** All lessons, reviews, scenarios, morphology drills, passages, verb paradigms, and contrast pairs run deterministically with Web Speech playback and zero API key required.
- **Stack:** Next.js 16, React 19, Drizzle ORM, Neon Postgres, TypeScript, Tailwind CSS v4, and Vitest.

### Verified Curriculum Counts

| Track | Units | Skills / Stages | Curated Lexemes | Nateq Corpus | Morph Drills | Passages (`i+1`) | Verbs | Scenarios |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Algiers Darja | 24 | 100 / 500 | 1,194 | — | 110 | 22 (avg 92.4%) | 36 | 21 |
| Levantine Shami | 24 | 100 / 500 | 723 | 2,517 | 110 | 22 (avg 91.9%) | 36 | 21 |
| German starter | 1 | Unit 00 | 16 | — | — | — | 3 | 1 |
| Bulgarian starter | 1 | Unit 00 | 16 | — | — | — | 3 | 1 |
| Lithuanian starter | 1 | Unit 00 | 16 | — | — | — | 3 | 1 |

Shared across both Arabic dialects: 220 Darja ↔ Shami contrast pairs, 48 grammar cards, 44 HVPT minimal pairs, and 46 clitic templates. Full Arabic breakdown in [docs/curriculum.md](docs/curriculum.md).

## Pure BYOK (No Shared Server Key)

`speaq` is **pure BYOK at runtime** — the web server does **not** use a shared `GEMINI_API_KEY`. Local curriculum practice, FSRS reviews, zero-account Unit 00 previews, and device Web Speech audio all work without any key.

For optional AI features (Gemini HD TTS, text roleplay, rule explanations, micro-stories, and Live Voice calls):

1. Create a free-tier key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey).
2. In `speaq`, open **Settings → Gemini API Key**, paste your key, and tap **Test key** (0 tokens).
3. Tap **Save key**:
   - When `SPEAQ_KEY_ENCRYPTION_SECRET` is configured on the server, the key is encrypted with AES-256-GCM in Postgres and synced across devices. It is never stored in plaintext or returned by an API route.
   - Without that env var, the key stays in your browser (`localStorage` + ephemeral request header) and is cleared on sign-out.

When your key hits the standard daily TTS caps (10 RPD each on `gemini-3.8-flash-lite-tts` and `gemini-3.8-flash-tts`), `speaq` automatically falls back to one-shot `gemini-4-live` read-aloud synthesis (`src/lib/ai/live-tts.ts`) and caches the WAV permanently in Postgres `tts_audio_cache`.

`scripts/prewarm-tts.ts` is **CLI-only** for offline static audio pack generation (`public/audio/tts/` or CDN via `TTS_STATIC_BASE_URL`).

## `LanguagePack` Architecture

Each track lives behind a unified `LanguagePack` contract in `src/lib/languages/`:

- **Flat `trackId` identifiers:** `algerian`, `shami`, `german`, `bulgarian`, and `lithuanian` map directly to `dialects.id` in Postgres alongside additive `language_id` and `dir` (`rtl` / `ltr`) metadata.
- **Lazy curriculum loading:** `loadCurriculum` keeps non-selected packs out of initial client bundles and cold API routes.
- **Optional language adapters:** `phonology`, `morphology`, and `diagnostics` are optional on each pack and fall back cleanly to generic behavior when omitted. `arabicPack` retains the full Arabic harakat, phonology, morphology, Nateq bridge, and diagnostic stack unchanged.
- **Script-aware shell:** `dir`, `htmlLang`, `data-dialect`, Web Speech BCP-47 priority lists, and font families switch dynamically per track; geometric lattice hero textures stay scoped to Arabic tracks only.

## PWA & Offline Support

- Installable dark-mode PWA (`#090706` background/theme color) with `manifest.webmanifest` shortcuts for **Today**, **Boss Call**, and **Typing**.
- Service worker (`public/sw.js`) handles offline fallbacks and caches TTS audio clips locally.
- When uncached Gemini TTS is unavailable or offline, playback falls back to the device's Web Speech voice using each track's BCP-47 priority list (`ar-DZ`, `ar-LB`, `de-DE`, `bg-BG`, `lt-LT`).

## Self-Hosting Quick Start

1. Copy `.env.example` to `.env.local` and set:
   - `DATABASE_URL` — Postgres connection string (e.g. [Neon](https://neon.tech))
   - `SESSION_SECRET` — `openssl rand -hex 32`
   - `SPEAQ_KEY_ENCRYPTION_SECRET` *(recommended)* — `openssl rand -hex 32` for encrypted cross-device BYOK storage
2. Push the schema, validate curriculum data, and seed Postgres (idempotent upsert; preserves user progress):
   ```bash
   npm install
   npm run db:push
   npm run curriculum:validate
   npm run curriculum:seed
   ```
3. Start development:
   ```bash
   npm run dev
   ```
4. Verify:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

Deploy on Vercel, Docker (`Dockerfile` included), or any Node 22 host. See [docs/hosting.md](docs/hosting.md).

## Contributing & Native Review

- **Code, docs & testing:** see [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, pure-BYOK rules, verification checks, and PR conventions.
- **German, Bulgarian, and Lithuanian starters:** review phrases, register labels, stress, and diacritics in [docs/native-review-checklist.md](docs/native-review-checklist.md).
- **Arabic dialects:** check Algiers Units 00–05 and Shami Units 00–03 in [docs/native-qa.md](docs/native-qa.md), or open a [dialect slip issue](.github/ISSUE_TEMPLATE/dialect-slip.yml).

## Docs

- [Design System](docs/design-system.md) *(visual tokens, typography, Bidi & mobile rules — landing in PR #53)*
- [Architecture & Database](docs/architecture.md)
- [AI Quota Guard, BYOK & Models](docs/ai-quota.md)
- [Hosting & Self-Hosting](docs/hosting.md)
- [Curriculum Overview](docs/curriculum.md)
- [Pedagogy & Learning Engine](docs/pedagogy.md)
- [Research Evidence](docs/research-evidence.md)
- [Nateq Integration & Mastery Bridge](docs/nateq-bridge.md)
- [UI Iteration Log](docs/ui-iterations.md)
- [Masterplan v2 (Historical Snapshot)](docs/masterplan-v2.md)
- [Native Review Checklist (DE / BG / LT)](docs/native-review-checklist.md)
- [Native Dialect QA Checklist (AR)](docs/native-qa.md)

## License

[MIT](LICENSE)
