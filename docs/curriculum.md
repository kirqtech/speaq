# Curriculum Overview (V2 — Verified & Seeded)

Validated by `npm run curriculum:validate` (**0 errors**, 11 minor interjection warnings like `آه`) and seeded into Neon Postgres via `npm run curriculum:seed`.

| Dataset | Units | Grammar Notes | Skills (5 stages each) | Curated Lexemes | Nateq Corpus | Morphology Drills | Reading Passages | Verbs | Dialogues |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Shami (Levantine)** | 12 | 12 | 48 (**240 stages**) | 404 Tier-1 | 2,207 deduped | **68** | **12** (36 Qs) | 20 | 10 |
| **Algerian Darja (Algiers)** | 12 | 12 | 48 (**240 stages**) | **880** (416 T1, 464 T2) | — | **68** | **12** (36 Qs) | 20 | 10 |
| **Contrast Pairs (Shami ↔ Darja)** | — | — | — | 74 pairs | — | — | — | — | — |

**Total in Neon Postgres:** **3,491 lexemes/phrases · 480 mastery-gated stages · 136 morphology drills · 24 graded reading passages (72 comprehension questions) · 40 verb paradigms · 20 branching dialogues · 74 contrast pairs · 24 German-hooked grammar cheat cards.**

## 5-Stage Mastery Ladder (Per Skill)
1. **Decode (75% gate):** New items ordered by adaptive priority + 15-sec German-hooked grammar primer.
2. **Build (80% gate):** Zero multiple choice — `morphology_snap`, `verb_drill`, `tile_build`, and `type_arabizi`.
3. **Spiral (80% gate):** 50% current skill + 30% highest-priority weak/due items from prior units + 20% unseen Tier-2 / Nateq pool.
4. **Plain (85% gate):** 100% unvoweled street Arabic + cloze sentences + speed recall.
5. **Synth (80% gate):** Free full-sentence translation graded live by `gemini-decision-2` + coached by `gemini-3.5-flash-lite`.

Units unlock sequentially once the prior unit reaches `>= 70%` completion (or pass a strict **85% unvoweled Test-Out** exam).
