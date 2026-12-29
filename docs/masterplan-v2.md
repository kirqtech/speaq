# Speaq 2.0 Masterplan — Historical Plan Snapshot

> [!NOTE]
> **Historical Plan Snapshot:** This document records the original Speaq 2.0 execution plan (`feat/speaq-2-darja-a2`). For current architecture, design rules, and pure-BYOK AI behavior, see [architecture.md](architecture.md), [design-system.md](design-system.md), [ai-quota.md](ai-quota.md), and [pedagogy.md](pedagogy.md).
> Primary Arabic Tracks: **Algerian Darja (Algiers / Central)** · **Shami (Damascus / Beirut / Amman)** *(now joined by DE / BG / LT Unit 00 starter packs via `LanguagePack`)*
> Primary Form Factor: **6.7" Android PWA (`412×915` logical CSS px, standalone, portrait-first, thumb-zone ergonomics)** · Secondary: Desktop (`1440×900`)

## North Star

Transform Speaq from a solid A0→A1 drill app into a **craft-built, research-backed, genuinely fun A0→A2 spoken Arabic acquisition engine** where:
- **Every visual surface** looks human-designed with restrained multi-role color hierarchy (never flat black + 1 hue, never Darja blue-on-blue collapse).
- **Every pedagogy choice** cites empirical SLA / cognitive science evidence and is verified by automated synthetic-learner simulation.
- **Every curriculum row** in Darja and Shami survives independent adversarial linguistic review + strict cumulative `i+1` validation (zero untaught leaks, zero Fusha/dialect bleed, zero orphan data).
- **AI capabilities match real rate limits**: `gemini-4-live` (unlimited) powers unit-scoped Boss Conversations with persistent scorecards & FSRS saves; `gemini-3.5-flash-lite` (generous) powers cached `i+1` micro-stories & repair lessons; `gemini-decision-2` (generous) powers fair semantic grading; `gemini-3.8-flash-lite-tts` / `flash-tts` permanently cache audio (with offline SW cache on Android).

## Non-Negotiable Done Criteria

1. **Reduce legacy German hint residue** in active app code, prompts, API routes, types, and UI (English-only phonetic/memory tips in rendered UI; note that legacy `germanTip` / `showGermanHints` fields still exist in DB schema `src/db/schema.ts`, preferences API, morphology types, and `dialectPersonaPrompt()` signatures as remaining technical debt).
2. **Single source of truth for mastery** shared across `adaptive-policy.ts`, `stats/route.ts`, and Progress Cockpit (`recognition` + `production` + `reading_plain` + `listening`).
3. **Zero blue-on-blue Darja palette**: 5 orthogonal semantic color roles (`brand`, `note/brass`, `success/mint`, `error/rose`, `voice/iris`) + 4 charcoal elevation steps on both dialects.
4. **6.7" Android PWA excellence**:
   - Crisp PNG icons (`192`, `512`, `maskable-512`, `apple-touch-icon-180`) + enhanced `manifest.webmanifest` (`display_override`, `shortcuts`).
   - Service Worker v2 with static SWR + runtime LRU cache for `/api/ai/tts` audio (offline playback!).
   - `env(safe-area-inset-*)`, `100dvh`, `interactiveWidget: "resizes-visual"`, `>= 48px` Material touch targets, `>= 16px` input font size, sticky thumb-zone bottom bars, zero horizontal overflow across `360px`–`430px` & `1440px`.
5. **19 real exercise kinds** adding ear-first `audio_first_pick`, `minimal_pair_snipe`, `dictation_arabizi`, `clitic_surgery`, `dialogue_sprint`, and `register_swap` (plus generic `type_target` and `dictation` for non-Arabic tracks).
6. **De-monolithed architecture**: `SessionPlayer`, `NateqTypingTrainer`, and `SpeaqApp` decomposed into focused hooks + composable UI modules.
7. **24 units (A0 → A2) per dialect** with expanded verbs, branching scenarios, graded `i+1` reading/WhatsApp passages, and 200+ Darja↔Shami contrast pairs — Darja primary, Shami neatly parallel.
8. **Synthetic learner simulation harness (`tests/sim/`)** proving `0` untaught leaks, `0` duplicate/broken distractors, `0` false mastery via MC spam, and measurable `ErrorTag` curing.
9. **Multi-round visual inspection**: real headless Chrome screenshots at `412×915` (Android PWA) and `1440×900` (Desktop) inspected and iterated until clean.

## Wave Architecture & Commit Cadence

| Wave | Scope | Key Outputs |
| --- | --- | --- |
| **Wave 0** | Foundation & Palette Lab | `docs/masterplan-v2.md`, `docs/research-evidence.md`, swatch comparison rendered in Chrome, additive DB schema (`voice_sessions`, `memory_tip`, prefs), raised AI quotas, context-injected `live-token`, post-call debrief API, `scripts/prewarm-tts.ts`, unified mastery predicate |
| **Wave 1** | Design System, Android PWA & De-monolith | 4-elevation + 5-role CSS tokens, PNG icons + `manifest.webmanifest` + `sw.js` v2, Web Audio tactile cues, `Today / Path / Talk / Lab / Progress` nav, `SessionPlayer` & `SpeaqApp` & `NateqTypingTrainer` split, **Talk Studio** (`LiveVoicePanel` 2.0 + Boss Call scorecard), 6 new drill renderers |
| **Wave 2** | Phonology Engine, Validator v2 & Simulator | `phonology.ts`, `morphology-engine.ts`, `minimal-pairs.ts`, `exercise-generator` v2 (now 19 kinds, 4 FSRS tracks), `scripts/validate-curriculum.ts` v2 (cumulative `i+1` passage audit), `tests/sim/` 6-archetype Monte Carlo harness |
| **Wave 3** | Darja-First A0→A2 Corpus + Adversarial Audit | Units 16–23 (`algerian`), expanded verbs/drills/scenarios/passages, fresh read-only adversarial linguist review, fixes, Validator v2 green, DB seed |
| **Wave 4** | Shami A0→A2 Parallel + Nateq Promotion + Contrast Pairs | Units 16–23 (`shami`), Nateq promotion into skills, adversarial linguist review, `contrast-pairs.ts` 84 → 220+, DB seed |
| **Wave 5** | Progress Cockpit, Prewarm & Full Visual Audit | 5-axis CEFR Readiness Radar, Rule Mastery Matrix, Plain-Script Fluency Curve, Honest A1/A2 Forecast, Boss History, TTS prewarm tool, multi-pass `412×915` & `1440×900` screenshot audit & polish |

## File Ownership & Verification Rules

- Commit after each clean green milestone (typecheck + relevant tests + validator).
- Never silence errors with `any`, `@ts-ignore`, empty `catch`, or weakened tests.
- Never overwrite user progress in Neon Postgres (`onConflictDoUpdate` + additive migrations only).
- Leave `AGENTS.md` untouched (auto-managed by Next.js 16 dev server).
- Document decisions, measurements, and visual findings inside [ui-iterations.md](ui-iterations.md).
