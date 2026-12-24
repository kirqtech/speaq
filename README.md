# speaq — Shami & Algerian Arabic to A1

Long-horizon, mobile-first PWA built on **Nateq's** OLED design system to take a **German native / English C1** learner who already reads harakat (~20 WPM) to **genuine spoken & comprehension A1** in **Levantine (Shami)** and **Algerian Darja** separately.

- Zero Fusha contamination
- Zero alphabet tracing / number drills
- 100% Neon Postgres backed (no hardcoded lessons)
- FSRS v6 scheduling + adaptive harakat fading (`Full` → `Partial` → `Unvoweled`)
- Native **kirqtech/nateq** corpus integration (2,500+ Levantine entries), transliteration engine, Invisible Ink veil, and mastery JSON sync bridge
- Strict quota-guarded Gemini AI integration (`gemini-3.5-flash-lite`, `gemini-4-live`, `gemini-decision-2` only)

## Quick Start

1. Copy `.env.example` → `.env.local` and configure `DATABASE_URL`, `SESSION_SECRET`, and optionally `GEMINI_API_KEY`.
2. Push schema and populate data:
   ```bash
   npm install
   npx drizzle-kit push --force
   npm run curriculum:import-nateq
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

## Docs

- [Curriculum Overview & Verified Counts](docs/curriculum.md)
- [Architecture & Database](docs/architecture.md)
- [AI Quota Guard & Allowed Models](docs/ai-quota.md)
- [Nateq Integration & Mastery Bridge](docs/nateq-bridge.md)
