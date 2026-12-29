# Speaq 2.0 UI Iteration Log

> Visual verification harness: `scripts/audit-ui.mjs` (zero-dep headless Google Chrome CDP)
> Viewports audited: **6.7" Android PWA (`412×915`, DPR 2, touch)** & **Desktop (`1440×900`, DPR 1)**
>
> **Current rules:** This log records historical iteration audits. For current visual tokens, typography, Bidi, and mobile rules, see [design-system.md](design-system.md) and `AGENTS.md`.

## Iteration 0 — Palette Lab (`palette-lab.png`)
- **Problem diagnosed:** Old [globals.css](../src/app/globals.css) collapsed Darja `--accent` (`#38bdf8`) and `--correct` (`#56b6f5`) into the same sky-blue hue on flat `#000000`, losing semantic clarity and feeling cold/sterile.
- **Rendered 4 candidates side-by-side:**
  1. *A · Darja Terracotta* (`#de7d55` brand, `#e6bf70` brass/note, `#3fbf92` mint success, `#e85d75` rose error, `#b4a7fa` iris voice)
  2. *B · Darja Saffron* (`#d9a04a` brand, `#8fb4e8` slate note, `#3fbf92` mint success)
  3. *C · Darja Cobalt* (`#5b8def` brand, `#e2b462` brass note, `#3fbf92` mint success)
  4. *Shami Upgraded* (`#10b981` cedar emerald brand, `#e2be73` warm sand note, `#34d399` sage success, `#e85d75` rose error, `#6bcce0` teal voice)
- **Visual verdict:**
  - **Chosen for Darja: A · Algiers Terracotta (`#de7d55`)** — unmistakably North African warmth, strong separation from mint success (`#3fbf92`), crisp contrast (`#08090c` on `#de7d55` = `7.1:1`), and gorgeous sibling pairing next to Shami emerald.
  - **Rejected B:** warm brand and warm success felt slightly crowded against the cool note box.
  - **Rejected C:** cleaner than old sky-blue, still felt like generic SaaS cobalt.
- **Next tweak:** On live app screens, tune `--note-soft` fill slightly lower (`0.075`) so the Terracotta CTA clearly leads visual hierarchy.

*(Subsequent real-app iterations will be appended here after Wave 1 and Wave 5 screenshot reviews.)*

## Iteration 1 — Real Production Build Audit (`ui-audit-v1`, 12 screens)
Captured authenticated production build (`next start -p 3117`) across **6.7" Android PWA (`412×915`, DPR 2, touch)** and **Desktop (`1440×900`, DPR 1)** with a throwaway QA user (deleted post-audit) populated with sample FSRS cards, error mastery rows, 12-day activity, and 1 Live Boss Call scorecard.

- **Automated DOM PWA audit (all 12 screens):** `overflowPx: 0`, `smallInputs: []`, Google Fonts loaded (`Space Grotesk`, `IBM Plex Sans Arabic`). *(Current typography uses `Space Grotesk`, `Fraunces`, `Sofia Sans`, and Arabic fonts — no monospace font.)*
- **Defects caught by inspecting rendered pixels:**
  1. `AuthGate` flashed emerald despite saved `algerian` dialect because `DEFAULT_PREFS.activeDialect` was `"shami"` and `SpeaqApp` overwrote `data-dialect` before auth completed.
  2. `TodayView` hero kicker wrapped onto 2 uneven lines on `412px`, and `Live Boss Call` badge wrapped awkwardly (`Unlimited · Gemini 4` / `Live`).
  3. `.mobile-tab-bar` (`rgba(6,7,9,0.94)`) let scrolled text faintly bleed behind active icons.
  4. `LabView` stacked a redundant `Launch Typing Trainer` primary button right above the `Rapid Darja Typing` card.
  5. `LiveVoicePanel` scenario subtitles truncated with `...` on `412px`, and `Start Live Voice Call` clipped just below the `1440×900` fold.
  6. `PathView` wrapped `Grammar Card` / `Boss Call` / `Test out` into an awkward orphan row on mobile and lacked comma formatting (`1194 words`).
  7. `StatsView` showed `Production` in brand accent instead of brass `--note`, wrapped `core 3-track · 10 full 4-track`, and lacked comma formatting (`1194 total pool`).
  8. Mobile header `Darja` pill (`38px`) and `Jump to lesson instead` (`38px`) benefited from taller `>= 40–44px` touch heights.

## Iteration 2 — Polish Pass & Re-Audit (`ui-audit-v2`, 12 screens)
Applied targeted fixes across `globals.css`, `types-client.ts`, `SpeaqApp.tsx`, `TodayView.tsx`, `PathView.tsx`, `LabView.tsx`, `LiveVoicePanel.tsx`, and `StatsView.tsx`, rebuilt (`next build` 27/27 routes, 785ms Turbopack compile), and re-captured all 12 screens:

- `01-auth-mobile.png`: Algiers Terracotta `أَهْلًا وَسَهْلًا` renders cleanly with zero emerald flash!
- `02-today-darja-mobile.png` & `08-today-shami-mobile.png`: single-row `NEXT 6 MIN` pill, crisp single-line `Unlimited · Live` badge, `min-h-[44px]` secondary CTA, solid `rgba(7,8,12,0.98)` bottom bar (zero text bleed-through!).
- `03-path-darja-mobile.png`: clean 2-up `Grammar Card` / `Boss Call` + full-width `Test out`, `1,194 words`.
- `04-converse-darja-mobile.png` & `12-converse-darja-desktop.png`: zero `...` truncation; entire studio (orb + 6 scenarios + unit selector + register + pace + `Start Live Voice Call` + `Past Calls`) fits cleanly inside `1440×900`!
- `05-lab-darja-mobile.png`: redundant button removed; `Rapid Darja Typing` leads cleanly as a featured card.
- `10-progress-darja-desktop.png`: 4-track legend dots align harmoniously with the 5-Axis Radar (`Recognition` terracotta, `Production` brass, `Plain Read` mint, `Listening` iris), `1,194 total pool`, concise `3-track · X full 4-track`.
- **Remaining env note (non-code):** `.env.local` explicitly sets `AI_DAILY_FLASH_CALL_LIMIT=40` and `AI_DAILY_DECISION_CALL_LIMIT=80`, overriding the new `250` / `500` code defaults in `src/lib/ai/models.ts`. Update those values in `.env.local` whenever desired.

## Iteration 3 — Full Polish Audit, Wave A/B & Pass 3/4 (`ui-audit-v3` → `ui-audit-v5`, 28 views)
Ran two independent read-only audits (missing features/wiring + principal design director critique), then executed:
- **Wave A (Backend Truth & Engine):** Fixed Placement/Test-Out FSRS seeding (`scheduleFsrsReview` across `recognition`/`production`/`reading_plain`), dead `memoryTip` wiring (`buildMorphologyExercise`), dialect cookie default on register, `dialogue_sprint` mode + Stage 5 sprint, truthful A1/A2 readiness & `forecastRows`, `Key words:` glosses across all 28 A0–A1 passages (`i+1` avg `91.9%` Shami / `92.4%` Darja, `0` warnings), +10 A2 clitic templates (`26` Darja + `20` Shami = `46`).
- **Wave B (Warm Obsidian Design System):** Loaded `Fraunces` display serif, shifted neutrals to **Damascus Walnut (Shami)** and **Casbah Espresso (Darja)** (`--faint` AA `>= 4.6:1`), created `src/lib/copy.ts` (zero raw error codes / FSRS jargon), matte satin `.button--primary`, subtle `.hero-lattice`, `.accordion-grid` smooth accordions, `.speaq-switch`, and redesigned all major views + `SessionPlayer` / `Talk Studio` / `LibraryView` / `StatsView`.
- **Pass 3 & Pass 4 (Pixel-Level Fixes):** Replaced raw passage `Key words:` walls with collapsible chip drawer, fixed Path gap-banner Bidi ordering & wrapped skill titles, tightened `LiveVoicePanel` mobile rhythm so `Start Live Call` fits 100% above the tab bar on `412×915`, swapped `Scenario` kicker hierarchy, isolated Bidi `<bdi dir="ltr">`/`<bdi dir="rtl">` segments, stripped inline backticks in `BidiText`, moved `TeachCard` CTA 100% above the fold on both `412×915` and `1440×900`, removed double `?` in `NateqTypingTrainer`, renamed `"Adaptive FSRS Review"` → `"Smart Review"`, unified mobile/desktop nav label `"Progress"`, and bumped Traps search input to `16px` mobile.

## Iteration 4 — Independent Final Audits & Wave C (`ui-audit-v6` & `ui-deep-v5`)
Two fresh independent audits scored the visual state at **7.4/10** (strong art direction, execution leaks remaining) and caught `splitCulturalNote` missing 7/8 Algerian A2 passages plus pure-Algiers `عَافَاك` leaks, `rp01` semantic error, `sc05` gender mismatch, and unhandled fetches in `SpeaqApp.tsx`. Fixed across 4 parallel tracks:
- **Opaque chrome & zero bleed:** Solid opaque `.mobile-tab-bar` with `24px` top fade scrim; fixed Settings `.speaq-switch` thumb luminance (muted grey OFF, glowing cream ON); removed duplicate `M` & added bottom scroll fade; removed Dialect modal search bar (only 2 dialects), `"Nateq"` leak, and theme token labels.
- **Readwise-level Passage Reader:** Fixed `splitCulturalNote` regex for **44/44 passages** (`Key words here:`, `Useful words:`, `Handy words:`, `Glosses:`); hid outer `Practice | Scenarios | Library` switcher while reading; collapsed `←` + `Vowels | Arabizi | EN` into **1 slim sticky bar**; default-collapsed `Key words (N)` as a clean **2-column hairline gloss list** (2 full dialogue turns visible above the fold on `412×915`).
- **Color, typography & numeric honesty:** Removed clipped `Marhaba` watermark; moved `بدون حركات` clear of `LabView` chevron; full-width `Lab` sub-tabs; single-line edge-faded RTL `UP NEXT` marquee in `NateqTypingTrainer`; dimmed pre-start `-` metrics; centered `LEARN` badge on `TeachCardView`; suppressed stuttering `"PLAIN"` tag; harmonized Darja `Talk` (`Ready` dot + satin terracotta `Start Live Call`, zero emerald leak, centered desktop tabs, `Unit 00` zero-padded); dynamic `Unit 00` onboarding eyebrow & `58%` float-rounding fix (`23/40`) on `TodayView`; hollow-vs-filled Path dots + pill trio; `35% SKILL SCORE`, 5 distinct radar hues, labeled `10 words` + mini bars on `StatsView`.
- **Algiers Darja integrity & error resilience:** Updated pure-Algiers `عَافَاك` → `تْعَيِّش` / `تْعَيِّشِي` / `مِنْ فَضْلَك` (kept all 4 accurate regional notes), fixed `rp01` `"Tea is awesome, please!"` → `"thanks so much!"` (`صَحَّة يْعَيِّشْكُم`), fixed `sc05` `khobz skhoun`, added `forceBossCall` + `try/catch` error toasts in `SpeaqApp.tsx`.
- **Verified:** `overflowPx: 0` and `smallInputs: []` across all 28 views; `smallTargetsCount: 0` on Auth, Talk, Lab, Progress, Traps, Roots, Typing Trainer, Chat, and Story Maker (remaining flagged targets are intentionally inline Arabic words, desktop 36px tabs, and Path inline stage dots).
