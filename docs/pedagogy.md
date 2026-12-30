# Speaq Pedagogy — Zero to Solid A2

Speaq teaches **spoken Levantine (Shami)** and **Algerian Darja** from absolute zero vocabulary and grammar through **A2**, alongside **Unit 00 starter packs** for **German**, **Bulgarian**, and **Lithuanian**. Learners who want a non-Latin script refresher can open the optional **Script Bootcamp** (`ScriptBootcampModal`) for Arabic (short vowels, connecting shapes, Arabizi digits, 14 sun letters) or Cyrillic (false friends & Bulgarian signatures; PR #51 adds `И и` for full 30/30 Cyrillic coverage, with follow-up issue #49 tracking full interactive script tracks). Every design choice maps directly to established Second Language Acquisition (SLA) and cognitive science principles.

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
   - **Per-track desired retention (`DESIRED_RETENTION_BY_SKILL` in `src/lib/fsrs/scheduler.ts`):** Uses `ts-fsrs` v6 `desiredRetention: 0.85` for receptive `recognition` and `reading_plain` (lower maintenance burden), and `0.90` for active `production` and `listening`. Cached `DefaultScheduler` instances are keyed by retention bucket while keeping `enableFuzz: true` and `maximumInterval: 180`. Any future per-user FSRS parameter optimization is gated behind `200–1,000` logged reviews (`FSRS_OPTIMIZATION_MIN_REVIEWS` / `FSRS_OPTIMIZATION_TARGET_REVIEWS`).
   - **Overdue backlog guard (`computeDailySessionBudget` in `src/lib/engine/adaptive-policy.ts`):** Automatically pauses introducing *new* lexemes (`backlogPaused: true`, `newCapReached: true`, `remainingNewBudget: 0`) whenever `dueReviewCount > 2 * dailyGoalCards`. Today surfaces a calm Catch-up mode prioritizing lowest-retrievability items first, while keeping explicit manual unit lessons reachable.
   - Fast multiple-choice recognition clicks cap at `Rating.Good`; `Rating.Easy` is reserved for fast unhinted **production** or plain-script reading.
   - `review` mode is **track-aware**: it generates exercises matching the exact overdue track (`recognition`, `production`, `reading_plain`, or `listening`).
   - **Leech detection (`computeLeechStatus` in `src/lib/engine/adaptive-policy.ts`):** Flags repeatedly forgotten cards (`lapses >= 4` or `>= 3` misses within the last `6` reviews) so sessions shift toward contrast, mnemonic, or morphology reinforcement instead of spamming retries.
   - **Spiral revisits (`reinforcementSource: "spiral_weak"`):** Weaves weakest already-reviewed items back into Stage 3 and review flows alongside new material.
   - **Multi-track exercise coverage (19 kinds):** Non-Arabic tracks use `type_target` and `dictation` instead of `type_arabizi` / `type_arabic` / `dictation_arabizi`, while keeping Arabic phonology/morphology drills isolated inside `arabicPack`.
   - Adaptive harakat fading moves `Full (0) → Partial (1) → Plain (2)` as stability rises; Stage 4 uses gentle partial fading in Units 0–2 and true plain unvoweled reading from Unit 3 onward, with a working `vowels` peek toggle on every card (including `cloze`).

6. **Live Adaptive Weakness Loop (Spaced Multi-Day + Productive Curing):**
   - `src/lib/arabic/diagnostics.ts` maps curriculum `grammarTag` values (`b-present`, `negation_mash`, `pseudo-verb`, `copula_rani`, etc.) directly to diagnostic `ErrorTag`s (`prefix_verb`, `negation_sh_drop`, `suffix_pronoun`, `gender_flip`, `guttural_mix`, `emphatic_mix`, `fusha_leak`, `dialect_leak`, `word_order`, `shadda_miss`, `vowel_length`).
   - `session/start` feeds real average latency from `review_logs` into `computeAdaptivePriority`.
   - Active errors cure (`src/lib/engine/error-mastery.ts`) across **any** matching exercise (not only `morphology_snap`), **only after** `>= 3` unhinted first-try correct answers across `>= 2` distinct calendar days including `>= 1` productive/build item (not solely multiple-choice recognition). A miss resets all three counters. Progress/Stats displays honest status copy (e.g. `"Practicing · 2/3 (needs 1 more day)"`).
   - Dropped shaddas or lowercase emphatics remain accepted in beginner mode while surfacing a gentle `softNote` coaching tip so learners build accurate phonological habits without false-red frustration.

7. **Fluency Replay — Optional "Second Take (no hints)" (`ScenarioPlayer.tsx`):**
   - Completing any branching scenario offers a single optional **Second Take (no hints)** replay (`mode: "fluency_replay"`), inspired by task-repetition fluency research (Nation's Fluency strand; Liu & Tang 2025).
   - Hints, glosses, transliteration, and inline turn hints are suppressed by default with a light non-stressful elapsed timer (no countdown punishment).
   - On completion, displays a calm Take 1 vs. Take 2 delta summary (completion time, hints used, clean turns) using `@/components/ui` primitives and persists `take`, `durationMs`, `hintCount`, `cleanTurns`, and `totalTurns` in `learning_sessions.summary`. Strictly capped at 1 suggested replay per run.

8. **Forgiving "Never Miss Twice" Streak (`computeForgivingStreak` in `src/lib/date.ts`):**
   - Deterministically derived from `daily_activity` dates (zero DB drift, zero monetized streak-freeze patterns).
   - Automatically banks **1 Grace Pass per 5 active days** (capped at `2` banked max) and silently bridges a **single** missed day with calm acknowledgment (`"Rest day covered — welcome back"`).
   - On a `2+` day gap, replaces punitive streak-loss messaging with a calm fresh-start welcome (`"Pick up where you left off — X reviews ready"`).

## 5-Stage Mastery Ladder (Per Skill)

| Stage | Name | Gate (first-try) | Focus |
| ---: | --- | ---: | --- |
| 1 | **Learn** | 75% | Calm micro-waves (≤5 new words): teach → meaning check → reverse pick → gentle build/type |
| 2 | **Build** | 80% | Tile building, guided Arabizi typing, unit-scoped morphology snaps (unhyphenated display chips), unit- & tense-gated verb drills |
| 3 | **Spiral** | 80% | 55% current skill + 35% weakest *already-reviewed* items + up to 2 unit Tier-2 words (always taught first) |
| 4 | **Plain** | 85% | Partial fading in U0–2, unvoweled street Arabic in U3+, exact-word `cloze` with audio & `vowels` peek |
| 5 | **Produce** | 80% | Grounded phrase recall in U0–3; short verified sentences (≤6 words) in U4+ with deterministic check + optional Decision-2 / Flash-Lite coaching |

Units unlock sequentially from **Unit 0** once the prior unit reaches `>= 70%` stage progress (or passes an **85% unvoweled Test-Out**, which also seeds baseline recognition FSRS cards).

## Unit Sequence — Flagship Arabic Tracks (0 → 23, Darja & Shami)

| # | ID | Band | Topic (Darja / Shami) |
| ---: | --- | --- | --- |
| 0 | `u00` | A0 | Sounds, Arabizi & First Words |
| 1 | `u01` | A0+ | First Contact & Survival |
| 2 | `u02` | A0+ | Copula `رَانِي`, Wants & `مَا...ش` / Wants, Needs & Haves |
| 3 | `u03` | A0+ | Present Tense `ن-...(-و)` & Daily Rhythm / Present `ب-` & `عَم` Progressive |
| 4 | `u13` | A1.1 | Numbers, Prices & Clock Time *(before cafés & shopping)* |
| 5 | `u04` | A1.1 | Questions & Getting Around |
| 6 | `u05` | A1.1 | Café, Food & Hosting / Food, Café & Hosting |
| 7 | `u06` | A1.1 | People, Family & Possession (`تَاع` / Shami suffixes) |
| 8 | `u14` | A1.2 | Days, Months, Colors & Clothes |
| 9 | `u07` | A1.2 | Home, Work & Algiers Everyday / Home, Work & Routine |
| 10 | `u08` | A1.2 | Past Tense Core |
| 11 | `u09` | A1.2 | Active Participles & Moods / States |
| 12 | `u10` | A1+ | Future `رَاح`/`غَادِي`, Plans & Excuses / Future `رَح`, Plans & Excuses |
| 13 | `u11` | A1+ | Connectors & Discourse Glue / Connected Speech |
| 14 | `u12` | A1+ | WhatsApp, Health & Algiers / City Capstone |
| 15 | `u15` | A1+ | Work, Study, Countries, Travel & Emergencies |
| 16 | `u16` | A2.1 | Past Storytelling & Habitual Chains |
| 17 | `u17` | A2.1 | Indirect Objects & Clitic Chains / Attached Pronouns |
| 18 | `u18` | A2.1 | Wishes, Obligations & Modals |
| 19 | `u19` | A2.1 | Relative Clauses, Comparisons & Opinions |
| 20 | `u20` | A2.2 | Honest Algiers Code-Switching *(French loan verbs `-iw`, register shifts)* / Shami register band |
| 21 | `u21` | A2.2 | Errands, Bank, Bureaucracy & Housing |
| 22 | `u22` | A2.2 | Social Life, Banter, Humor & Idioms |
| 23 | `u23` | A2+ | A2 Street Fluency & Checkpoint |

## Starter Packs (Unit 00 — German, Bulgarian, Lithuanian)

Each non-Arabic track ships an isolated **1-unit starter pack** (`de-u00`, `bg-u00`, `lt-u00`) designed for immediate spoken utility and native review ([docs/native-review-checklist.md](native-review-checklist.md)):
- **16 everyday lexemes** + **3 core verbs** + **1 spoken grammar note** + **1 café scenario**
- Uses generic Latin/Cyrillic typing and listening modes (`type_target`, `dictation`) with BCP-47 Web Speech playback (`de-DE`, `bg-BG`, `lt-LT`).

## Pedagogy CI Linter (`scripts/validate-curriculum.ts`)

Curriculum data is guarded by `npm run curriculum:validate` (`scripts/validate-curriculum.ts`), which checks unique IDs, harakat/plain parity, Fusha/cross-dialect leaks, `0..N` unit contiguity, cumulative `i+1` reading passages, and 8/8 verb paradigms. PR #55 extends the linter with per-scenario choice length balance, exclamation-mark (`!`) parity, and tighter `i+1` closure checks.
