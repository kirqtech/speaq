# Research Evidence & Pedagogical Architecture

Every learning mechanic in Speaq 2.0 maps directly to established Second Language Acquisition (SLA), phonetics, and cognitive psychology findings — never arbitrary gamification.

## 1. Nation's Four Strands (Paul Nation, 2007)
Effective language courses balance time across four equal pillars:
1. **Meaning-focused input (~25%)**: Graded `i+1` reading passages, WhatsApp threads, `audio_first_pick` listening, and comprehensible Live Voice partner speech (`>= 90–95%` known lexemes).
2. **Meaning-focused output (~25%)**: `gemini-4-live` Unit Boss Calls, branching real-life scenarios, `dialogue_sprint`, and short verified free-translation production.
3. **Language-focused learning (~25%)**: `teach_card` micro-waves, `morphology_snap`, `clitic_surgery`, `minimal_pair_snipe`, `register_swap`, and rule-by-rule feedback loops.
4. **Fluency development (~25%)**: Nateq speed typing trainer, plain unvoweled reading passes, and timed dialogue sprints using **already-known** material.

**Implementation:** The 5-axis Progress Cockpit tracks all strands directly (`Listening`, `Reading`, `Recall & Build`, `Grammar Rules`, `Live Speaking`) so the learner immediately spots imbalance.

## 2. High-Variability Phonetic Training (HVPT — Logan, Lively & Pisoni, 1991)
Non-native speakers fail to discriminate contrasts absent from their L1 (e.g., Arabic `ح /7/` vs `ه /h/`, `ع /3/` vs `أ`, `ق /9/` vs `ك /k/`, emphatics `ص ض ط ظ` vs plain `س د ت ز`, singleton vs geminate shadda) when tested only visually.
- **Implementation:** `minimal_pair_snipe` + `audio_first_pick` + `dictation_arabizi` isolate the exact phonological contrast triggered by the learner's active `ErrorTag` (`guttural_mix`, `emphatic_mix`, `shadda_miss`, `vowel_length`). Pairs are drawn from real Algiers Darja / urban Shami minimal pairs rather than nonsense syllables.

## 3. Sweller's Cognitive Load Theory & Cowan's Working-Memory Limit
- **New chunks per wave:** Strictly capped at `<= 5` unseen Tier-1 items in Stage 1 micro-waves (Cowan, 2001).
- **Zero untaught cold-testing:** Learners never encounter an unintroduced word inside distractors, cloze targets, or verb drills (errorless initial encoding reduces extraneous load).
- **Progressive 3-level hint ladder:** Nudge (free) → skeleton shape (free) → full reveal (`Rating.Hard`).
- **Cumulative `i+1` reading validation:** Validator v2 computes the cumulative vocabulary set available at every unit and flags untaught words inside passages so passages remain genuinely readable.

## 4. Retrieval Practice & Testing Effect (Roediger & Karpicke, 2006)
- Viewing a `teach_card` creates a neutral unreviewed FSRS snapshot (`reps: 0, stability: 0, difficulty: 0`) — never a fake review.
- `Rating.Easy` is prohibited on multiple-choice recognition clicks; only fast, unhinted **production**, **listening**, or **plain reading** earns `Easy`.
- First-attempt honesty: retries and repair drills improve memory inside the session, but mastery gates count **first attempts only**.

## 5. Desirable Difficulties & Adaptive Harakat Fading (Bjork, 1994; FSRS-6)
- Real street Arabic (WhatsApp, signs, menus, subtitles) has **zero harakat**. Learners kept on full vowels permanently become dependent on crutches.
- Adaptive fading moves `Full (0) → Partial (1) → Plain (2)` as FSRS stability rises (`>= 2d & reps >= 2` → Partial; `>= 7d & reps >= 4` → Plain), with zero-CLS layout locking and a single-tap `vowels` peek.
- Stage 4 enforces partial fading in Units 0–2 and plain unvoweled street reading from Unit 3 onward.

## 6. Interleaving & Cross-Track Mastery (Kornell & Bjork, 2008)
- Stage 3 spirals `55%` current skill + `35%` weakest *already-reviewed* lexemes + up to `2` introduced Tier-2 items.
- **Unified 4-track mastery predicate (`isTrueMastered`):** A lexeme is only truly mastered when `recognition`, `production`, `reading_plain`, and `listening` each reach `stability >= 5d && reps >= 2` (legacy 3-track records gracefully count `listening` once introduced in active review sessions, ensuring no broken progress — reported honestly in Progress Cockpit!).

## 7. Explicit Contrastive Awareness & Anti-Fossilization (Lyster, 2004; Ellis, 2006)
- **Darja vs. Fusha & Darja vs. Shami:** `register_swap` and `contrast-pairs` explicitly highlight false friends and dialect-specific syntax (`ma...sh` vs `ma`/`mish`, `n-` vs `b-`, `kayan` vs `fi`, `ta3` vs `taba3`, honest French loan conjugation in Algiers Darja).
- **Output-driven noticing (Swain, 1995):** `gemini-4-live` Boss Conversations force real-time spoken retrieval, then surface **2–3 exact reformulations** of what the learner actually said with 1-tap FSRS save.

## 8. Proof by Simulation (`tests/sim/`)
Pedagogy claims are treated as **hypotheses until fuzz-tested**:
- 6 synthetic learner profiles execute thousands of sessions against the real `exercise-generator` + `adaptive-policy` + `fsrs/scheduler`.
- CI verifies: `0` untaught leaks, `0` duplicate/ambiguous options, `0` unwinnable prompts, MC-spam cannot falsely trigger mastery, and active `ErrorTag`s reliably decay to `cured`.

## 9. Mobile Ergonomics for 6.7" Android PWA
- **Thumb-zone reach (Steven Hoober, 2013):** ~49% of users hold phones one-handed; primary actions (`Check`, `Continue`, `Replay`, `Hint`, Bottom Nav) live in the lower third (`env(safe-area-inset-bottom)`-aware) with `>= 48dp` targets (Material Design 3 minimum).
- **Micro-session design:** Waves complete in 2–4 minutes to exploit distributed practice (Cepeda et al., 2006) during commute windows.
- **Offline audio continuity:** Service Worker v2 caches `/api/ai/tts` WAV blobs so listening & ear-training drills keep working on flaky mobile connections.
