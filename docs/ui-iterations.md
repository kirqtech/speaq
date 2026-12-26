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
