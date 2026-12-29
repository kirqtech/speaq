# Curriculum Overview (A0→A2 Arabic + DE/BG/LT Starter Packs)

Validated by `npm run curriculum:validate` (`npx tsx scripts/validate-curriculum.ts`) and upserted cleanly into Neon Postgres via `npm run curriculum:seed` (preserves all user progress). Run `npm run curriculum:validate` locally or in CI for current live pass/warning counts.

| Dataset | Units (`0..23`) | Grammar Notes | Skills (5 stages each) | Curated Lexemes | Nateq Corpus | Morphology Drills | Reading Passages | Verbs (8/8 & linked) | Scenarios (branching) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Algerian Darja (Algiers — Primary)** | **24** | **24** | **100** (500 stages) | **1,194** (727 T1, 467 T2) | — | **110** | **22** (all 22 at **82.5–100.0%** `i+1`, avg **92.4%**) | **36** (36/36 linked) | **21** (8 A2 × 16 turns, 15 links) |
| **Shami (Levantine — Parallel)** | **24** | **24** | **100** (500 stages) | **723** (712 T1, 11 T2; 8 Nateq promoted) | **2,517** (SHA-256 IDs, 0 collisions) | **110** | **22** (all 22 at **85.7–98.8%** `i+1`, avg **91.9%**) | **36** (36/36 linked) | **21** (8 A2 × 16 turns, 15 links) |
| **Contrast Pairs (Darja ↔ Shami)** | — | — | — | **220** pairs (`false_friend:34`, `grammar:40`, `negation:31`, `question:26`, `vocab:89`) | — | — | — | — | — |

**Totals:** **1,917 curated lexemes** + **2,517 unique Nateq entries** · **1,000 mastery-gated stages** · **220 morphology drills (`220/220` English `memoryTip`, `0` German-only)** · **44 graded reading passages (`0` above 25% untaught; `44/44` parsed into collapsible Key Words)** · **72 verb paradigms (100% 8/8 pronouns, 100% linked to `lexemes`)** · **42 real-life branching scenarios** · **220 contrast pairs** · **48 grammar cards** · **44 HVPT minimal pairs** · **46 clitic-surgery templates** (`26` Darja incl. `-iw` loans + `20` Shami).

## Unit Progression (0 → 23, Both Dialects)

- **A0 (0):** Sounds, Arabizi Digits, Sun Letters & First Glue Words
- **A0+ (1–3):** First Contact · Copula `راني`/Wants/`ما...ش` (or Shami `بدّي`/`عند`/`مش`) · Present Tense & Daily Verbs
- **A1.1 (4–7):** Numbers, Prices & Clock Time · Questions & Directions · Food, Café & Hosting · People, Family & Possession
- **A1.2 (8–11):** Days, Months, Colors & Clothes · Home, Work & Routine · Past Tense & Storytelling · Active Participles & States
- **A1+ (12–15):** Future, Plans & Excuses · Connectors & Flow · WhatsApp, Health & Street Arabic · Work, Study, Travel & Emergencies
- **A2.1 (16–19):** Past Storytelling & Habitual `كان` · Indirect Objects & Clitic Chains · Wishes, Obligations & Modals · Relative Clauses, Comparisons & Opinions
- **A2.2–A2+ (20–23):** Honest Code-Switching & Registers (incl. Algiers French loan verbs `-iw`) · Errands, Bank, Bureaucracy & Housing · Social Life, Banter & Idioms · A2 Street Fluency Checkpoint

## Quality Assurance & Adversarial Review

Every Wave 3 (Darja A2) and Wave 4 (Shami A2) unit underwent a **fresh read-only adversarial native-standard review** catching Fusha leaks, cross-dialect bleed, faux-amis, agreement errors, and verb-form bugs, followed by:
- **Validator & Pedagogy CI Linter** (`scripts/validate-curriculum.ts`): dynamic `0..N` contiguity, cumulative `i+1` passage audits, duplicate normalized lexeme detection, `memoryTip` telemetry, 8/8 verb completeness, plus per-scenario choice length balance, `!` parity, and `i+1` closure checks added in PR #55.
- **Monte Carlo Learner Simulation** (`tests/sim/learner-sim.test.ts`): 6 synthetic learner archetypes + full-corpus exercise generation sweep over all 1,917 lexemes.

See [masterplan-v2.md](masterplan-v2.md), [research-evidence.md](research-evidence.md), and [pedagogy.md](pedagogy.md).
