# Curriculum Overview (Verified & Seeded)

Validated by `npm run curriculum:validate` (**0 errors**, 11 minor interjection warnings like `آه`) and seeded into Neon Postgres via `npm run curriculum:seed`.

| Dataset | Units | Grammar Notes | Skills | Curated Lexemes | Nateq Corpus | Verbs | Branching Dialogues |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Shami (Levantine)** | 12 | 12 | 48 (202 stages) | 404 Tier-1 | 2,207 deduped (2,517 imported) | 20 | 10 (7 turns each) |
| **Algerian Darja (Algiers)** | 12 | 12 | 48 (204 stages) | 480 (416 T1, 64 T2) | — | 20 | 10 (6–8 turns each) |
| **Contrast Pairs (Shami ↔ Darja)** | — | — | — | 74 pairs | — | — | — |

## Pedagogical Notes

- **Target learner:** German native / English C1 who already reads Arabic with harakat (~20 WPM) and knows numbers. Zero letter-tracing or number drills.
- **Strict dialect isolation:** Automated validator rejects Fusha-only markers (`هل`, `ماذا`, `لماذا`, `سوف`, `ليس`, `أريد`, `أين`) and cross-dialect leaks across primary content, grammar examples, and best dialogue replies. Intentional Fusha/dialect traps exist only inside `isBest: false` dialogue distractors.
- **Unvoweled WhatsApp capstones:** `shami-sc09`, `algerian-sc04`, and `algerian-g12` intentionally drop harakat to mirror real native texting.
- **Adaptive harakat fading:** Each FSRS card progresses automatically from Stage 0 (full harakat) → Stage 1 (partial) → Stage 2 (unvoweled plain Arabic) as memory stability grows.
