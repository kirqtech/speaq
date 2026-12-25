# Speaq Pedagogy — Zero to Solid A1

Speaq teaches **spoken Levantine (Shami)** and **Algerian Darja** from absolute zero vocabulary and grammar (assuming basic harakat reading speed, so zero alphabet tracing or rote counting drills). Every design choice maps directly to established Second Language Acquisition (SLA) and cognitive science principles.

## Core Invariants

1. **Zero Untaught Items (Sweller's Cognitive Load Theory + Errorless Initial Encoding):**
   - No quiz item is presented cold before a `teach_card` introduces it inside the session or earlier in the learner's history.
   - Multiple-choice, tile-build, and cloze distractors draw strictly from the current skill plus already-seen lexemes (never random strangers from Units 8–15).
   - Stage 2 verb drills are strictly gated by both `unitNumber` and unlocked tense (`present` in U0–2, `+negatedPresent` in U3–9, `+past`/`negatedPast` in U10, `+imperative`/`participle` in U11+).
   - Stage 2 morphology drills prefer the current unit (never later units) and render a 1-line inline rule intro the first time each `drillKind` appears.

2. **Micro-Wave Teach → Recognize → Recall (Barcroft TOPRA + Cowan's 4–5 Chunk Limit):**
   - Stage 1 **never slices off items** from a skill. When a skill has more than 5 unseen Tier-1 words, `buildGuidedZeroStage1Sequence` splits it automatically into calm micro-waves of at most 5 new items (`Wave 1/2`, `Wave 2/2`).
   - Within each wave, items move in pairs:
     1. **`teach_card`** — Vocalized Arabic, normal + `0.78×` slow TTS, transliteration, English meaning, `literalGloss` morpheme breakdown, targeted Arabizi digit legend (only for special letters inside *that* word, e.g. `7 = ح`, `3 = ع`, `S = ص`), and a clean example sentence.
     2. **`meaning_choice`** — Immediate recognition for *every* item in the pair (zero raw POS tag spoilers).
     3. **`arabic_choice`** — Reverse form recognition for *every* item in the pair (never skips item 2).
     4. **Wrap-up production** — `tile_build` for multi-word phrases, scaffolded `type_arabizi` for single words (with 3-level progressive hints).
   - Stage 1 only unlocks Stage 2 once **every** Tier-1 word in the skill has been introduced and the wave passes its first-try gate.

3. **Progressive 3-Level Hint Ladder (Avoids All-or-Nothing Answer Dumps):**
   - **Level 1 (`nudge`, free):** Starting sound, word count, and special Arabizi digit clue (e.g. `Starts with "Sa…" · 2 words · uses 7=ح, S=ص`). Does **not** penalize FSRS.
   - **Level 2 (`shape`, free):** Word skeleton (`S____7 i_-___r`).
   - **Level 3 (`reveal`, `Rating.Hard`):** Full transliteration reveal.

4. **Honest First-Try Mastery Gates (No Retry Inflation):**
   - Missed items queue a retry or a targeted `morphology_snap` rule-repair drill so the learner leaves knowing the word, **but `accuracyPct` and stage unlocks count first attempts only.**
   - `"My answer also works?"` cleanly updates the first-attempt result and cancels the queued retry instead of double-counting.
   - `"Practice missed"` starts a fresh practice state (`sessionId: null`) so it never overwrites the completed lesson record.

5. **Clean FSRS v6 Lifecycle (No Poisoned Difficulty):**
   - Viewing a `teach_card` creates a **neutral unreviewed card** (`state: 0, reps: 0, stability: 0, difficulty: 0, lastReviewAt: null`) via `createIntroducedCardSnapshot()`. It never records a fake `Rating.Hard` rep before the first real recall test.
   - Fast multiple-choice recognition clicks cap at `Rating.Good`; `Rating.Easy` is reserved for fast unhinted **production** or plain-script reading.
   - `review` mode is **track-aware**: it generates exercises matching the exact overdue track (`recognition`, `production`, or `reading_plain`).
   - Adaptive harakat fading moves `Full (0) → Partial (1) → Plain (2)` as stability rises; Stage 4 uses gentle partial fading in Units 0–2 and true plain unvoweled reading from Unit 3 onward, with a working `vowels` peek toggle on every card (including `cloze`).

6. **Live Adaptive Weakness Loop:**
   - `src/lib/arabic/diagnostics.ts` maps curriculum `grammarTag` values (`b-present`, `negation_mash`, `pseudo-verb`, `copula_rani`, etc.) directly to diagnostic `ErrorTag`s (`prefix_verb`, `negation_sh_drop`, `suffix_pronoun`, `gender_flip`, `guttural_mix`, `emphatic_mix`, `fusha_leak`, `dialect_leak`, `word_order`, `shadda_miss`, `vowel_length`).
   - `session/start` feeds real average latency from `review_logs` into `computeAdaptivePriority`.
   - Active errors cure (`recoveryStreak === 3`) across **any** matching exercise (not only `morphology_snap`).
   - Dropped shaddas or lowercase emphatics remain accepted in beginner mode while surfacing a gentle `softNote` coaching tip so learners build accurate phonological habits without false-red frustration.

## 5-Stage Mastery Ladder (Per Skill)

| Stage | Name | Gate (first-try) | Focus |
| ---: | --- | ---: | --- |
| 1 | **Learn** | 75% | Calm micro-waves (≤5 new words): teach → meaning check → reverse pick → gentle build/type |
| 2 | **Build** | 80% | Tile building, guided Arabizi typing, unit-scoped morphology snaps (unhyphenated display chips), unit- & tense-gated verb drills |
| 3 | **Spiral** | 80% | 55% current skill + 35% weakest *already-reviewed* items + up to 2 unit Tier-2 words (always taught first) |
| 4 | **Plain** | 85% | Partial fading in U0–2, unvoweled street Arabic in U3+, exact-word `cloze` with audio & `vowels` peek |
| 5 | **Produce** | 80% | Grounded phrase recall in U0–3; short verified sentences (≤6 words) in U4+ with deterministic check + optional Decision-2 / Flash-Lite coaching |

Units unlock sequentially from **Unit 0** once the prior unit reaches `>= 70%` stage progress (or passes an **85% unvoweled Test-Out**, which also seeds baseline recognition FSRS cards).

## Unit Sequence (0 → 15, Both Dialects)

| # | ID | Band | Topic |
| ---: | --- | --- | --- |
| 0 | `u00` | A0 | Sounds, Arabizi, Sun Letters & First Glue Words |
| 1 | `u01` | A0+ | First Contact, Greetings & Survival |
| 2 | `u02` | A0+ | Pronouns, Want/Have/Copula & Negation |
| 3 | `u03` | A0+ | Present Tense & Daily Verbs |
| 4 | `u13` | A1.1 | Numbers, Prices, Currency & Clock Time *(before cafés & shopping)* |
| 5 | `u04` | A1.1 | Questions, Directions & Getting Around |
| 6 | `u05` | A1.1 | Food, Café & Hosting |
| 7 | `u06` | A1.1 | People, Family & Possession |
| 8 | `u14` | A1.2 | Days, Months, Colors, Clothes & Descriptors |
| 9 | `u07` | A1.2 | Home, Work & Routine |
| 10 | `u08` | A1.2 | Past Tense & Storytelling |
| 11 | `u09` | A1.2 | Active Participles & States |
| 12 | `u10` | A1+ | Future, Plans & Excuses |
| 13 | `u11` | A1+ | Connectors, Fillers & Flow |
| 14 | `u12` | A1+ | WhatsApp, Health & Real Street Arabic |
| 15 | `u15` | A1+ | Work, Study, Countries, Travel, Body & Emergencies |
