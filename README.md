# speaq — Spoken Shami & Algerian Darja, Zero to A1

Mobile-first OLED PWA built on **Nateq's** design system to take learners from **zero vocabulary and grammar** (assuming basic harakat reading) to **solid spoken & comprehension A1** in **Levantine (Shami)** and **Algerian Darja** separately.

- **Zero untaught items:** Micro-wave Stage 1 teaches every word in calm groups of ≤5 before quizzing, with progressive 3-level hints, `literalGloss` morpheme breakdowns, and targeted Arabizi digit legends
- **Honest mastery & FSRS v6:** First-try accuracy gates (retries teach without inflating scores), neutral unreviewed `teach_card` lifecycle, 3-track mastery (`recognition`, `production`, `reading_plain`), adaptive harakat fading, and unit- & tense-gated verbs
- **16 units (`0..15`) per dialect:** 68 skills/dialect (680 mastery-gated stages), 520 Shami Tier-1 + 2,517 unique Nateq entries, 999 Algerian curated lexemes, 180 morphology drills, 28 reading passages, 40 linked verbs, 26 branching dialogues, and 84 contrast pairs
- **Calm, unified dialect theming:** Cohesive emerald OLED palette for Shami and harmonized sky-only OLED palette for Darja (zero blue/green clash, flash-free initial paint)
- **Unguarded Gemini Live + hardened Flash/Flash-Lite:** `gemini-4-live` voice roleplay has no quota guard; `gemini-3.5-flash-lite`, `gemini-decision-2`, `gemini-3.8-flash-lite-tts`, and `gemini-3.8-flash-tts` enforce isolated, atomic Postgres daily budgets

## Quick Start

1. Copy `.env.example` → `.env.local` and configure `DATABASE_URL`, `SESSION_SECRET`, and optionally `GEMINI_API_KEY`.
2. Push schema, import, validate, and upsert seed data (preserves user progress):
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

- [Pedagogy & Zero-to-A1 Learning Engine](docs/pedagogy.md)
- [Curriculum Overview & Verified Counts (V3)](docs/curriculum.md)
- [Architecture & Database](docs/architecture.md)
- [AI Quota Guard & Allowlisted Models](docs/ai-quota.md)
- [Nateq Integration & Mastery Bridge](docs/nateq-bridge.md)
