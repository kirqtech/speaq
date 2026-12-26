# Speaq 2.0 UI Iteration Log

> Visual verification harness: `scripts/audit-ui.mjs` (zero-dep headless Google Chrome 159 CDP)
> Viewports audited: **6.7" Android PWA (`412×915`, DPR 2, touch)** & **Desktop (`1440×900`, DPR 1)**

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

- **Automated DOM PWA audit (all 12 screens):** `overflowPx: 0`, `smallInputs: []`, Google Fonts loaded (`Space Grotesk`, `IBM Plex Sans Arabic`, `IBM Plex Mono`).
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
