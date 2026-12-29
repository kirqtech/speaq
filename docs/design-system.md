# Speaq Design System

> Authoritative visual specification for Speaq. Reference screens (gold standard): **Today** ([TodayView.tsx](../src/components/TodayView.tsx)), **Path** ([PathView.tsx](../src/components/PathView.tsx)), and **Progress** ([StatsView.tsx](../src/components/StatsView.tsx)).
> Source of truth for CSS tokens: [globals.css](../src/app/globals.css) and [layout.tsx](../src/app/layout.tsx).
> Reusable React primitives: [src/components/ui/](../src/components/ui/index.ts).

---

## 1. Aesthetic Direction

**Warm Dialect-Tinted Obsidian.** Calm, editorial, matte satin craft — never cold blue-slate gunmetal, neon gaming UI, or boxed SaaS dashboards.

1. **One hero focal surface per screen.** Use `<HeroSurface>` once per view for the primary task or readiness summary; let everything else breathe on the open canvas.
2. **Open-canvas hairlines, not card soup.** Group secondary rows with `<GroupedList>` (`divide-y divide-[var(--border)] border-y border-[var(--border)]`) instead of wrapping every item in a bordered rounded box.
3. **Matte satin primary controls.** Primary CTAs use solid `var(--accent)` with `var(--ink-on-accent)` and a subtle `1px` top inset highlight — never loud outer glow shadows.
4. **Dialect-adaptive color everywhere.** Never hardcode hex values in components; always consume semantic CSS custom properties so every language track adapts automatically via `html[data-dialect="..."]`.
5. **Respectful quietness.** No idle `animate-pulse` / `animate-ping` dots on static labels, cards, or headers. Motion is reserved for real state transitions (`animate-fade-up`, `animate-sheet-up`, `.accordion-grid`, active voice playback).

---

## 2. Color Tokens (`src/app/globals.css`)

All elevation neutrals, semantic roles, and typography colors adapt per dialect via `html[data-dialect="<track>"]`.

### Elevation & Typography Neutrals

| Dialect (`data-dialect`) | Palette | `--bg` | `--bg-elevated` | `--panel` | `--panel-raised` | `--text` | `--text-soft` | `--muted` | `--faint` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `shami` (`:root`) | Damascus Walnut | `#070908` | `#0e1210` | `#131815` | `#1a201c` | `#f4f2ec` | `#d4d1c8` | `#98968d` | `#87887f` |
| `algerian` | Casbah Espresso | `#090706` | `#120e0c` | `#181310` | `#211a16` | `#f5f1ea` | `#d9d1c6` | `#a0988f` | `#8c847b` |
| `german` | Warm Graphite | `#090807` | `#11100e` | `#161412` | `#1e1c19` | `#f5f1ea` | `#d9d3c9` | `#a19b92` | `#8c867d` |
| `bulgarian` | Deep Forest Slate | `#070908` | `#0d120f` | `#111613` | `#181f1b` | `#f5f1ea` | `#d5d7d4` | `#989c97` | `#848a84` |
| `lithuanian` | Baltic Obsidian | `#090806` | `#0e100d` | `#121512` | `#1a1e19` | `#f5f1ea` | `#d9d4c7` | `#9e9a90` | `#8a867c` |

`--faint` and `--muted` are tuned for WCAG AA contrast (`>= 4.6:1`) on `--panel-raised`.

### Semantic Role Tokens

| Role | Token(s) | Purpose |
| :--- | :--- | :--- |
| **Brand / Primary CTA** | `--accent`, `--accent-strong`, `--accent-soft`, `--accent-line`, `--accent-glow`, `--accent-rgb`, `--ink-on-accent` | Active tab/unit, primary CTA fill, focus rings, progress fill |
| **Mastery / Success** | `--correct`, `--correct-strong`, `--correct-soft`, `--correct-line`, `--correct-glow` | Completed units, cleared rules, plain-script mastery, correct feedback |
| **Grammar / Notes** | `--note`, `--note-soft`, `--note-line` | Grammar notes, English hooks, Arabizi tips, recall track |
| **Voice / Audio** | `--voice`, `--voice-soft`, `--voice-line`, `--voice-rgb` | Live Boss Calls, speaking axis, audio playback controls |
| **Warning / Fragile** | `--warn`, `--warn-soft`, `--warn-line` | Weak completions (`< 80%`), mistake repair wash when active |
| **Error / Missed** | `--error`, `--error-strong`, `--error-soft`, `--error-line`, `--error-glow` | Validation alerts, missed items, active error gaps |
| **Hairlines & Borders** | `--border`, `--border-strong`, `--border-glass`, `--border-hover` | Open-canvas dividers, surface rims, hover states |

### Dialect Accent Values

| Dialect | `--accent` | `--accent-strong` | `--note` | `--voice` | `--ink-on-accent` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `shami` | `#1ea67a` | `#68d4ae` | `#e0bd72` | `#6ac7da` | `#090b0a` |
| `algerian` | `#df7d54` | `#f2a482` | `#e5c074` | `#a99ff2` | `#0d0907` |
| `german` | `#cfae62` | `#e6cc8c` | `#ca5f57` | `#8aa3ba` | `#0d0907` |
| `bulgarian` | `#5ca37e` | `#8ec7a8` | `#cb5f64` | `#b8c2c7` | `#0d0907` |
| `lithuanian` | `#d89c46` | `#ecc07a` | `#c86258` | `#3e9a6b` | `#0d0907` |

When displaying a **sibling dialect** dot (e.g. Shami ↔ Darja bridge), never hardcode `#1ea67a` or `#df7d54` — read `getTrackMeta("shami").accent` / `getTrackMeta("algerian").accent` from `@/lib/languages/registry`.

> **Undefined variables are banned.** Notably, `--text-muted` does **not** exist in `globals.css` — use `--muted` or `--faint`.

---

## 3. Typography (`src/app/layout.tsx`)

| Role | CSS Variable / Utility | Font Stack | Rules |
| :--- | :--- | :--- | :--- |
| **UI & Body** | `--font-ui` (default on `body`) | **Space Grotesk** (+ Sofia Sans for Cyrillic) | Clean sans for navigation, labels, controls, body prose, and numeric readouts |
| **Display Serif** | `--font-display` / `.font-display-serif` | **Fraunces** (`SOFT 40`, `WONK 0`, `-0.025em`) | Page headings, hero titles, unit titles, section titles, large KPI values |
| **Arabic** | `--font-arabic` + `.arabic-inline` / `.arabic-reading` / `.arabic-display` | **IBM Plex Sans Arabic** (default), **Amiri** (`.font-classical`), **Readex Pro** (`.font-display`) | Always wrap with `lang="ar"` and `dir="rtl"`, or use `<BidiText>` for mixed prose |
| **Cyrillic** | `--font-cyrillic` (auto via `[lang^="bg"]`) | **Sofia Sans** | Always `dir="ltr"`, `unicode-bidi: isolate` |
| **Numbers** | `tabular-nums` | Space Grotesk / Fraunces | **Mandatory** on all percentages, counts, streaks, timers, ratios, and chart ticks |

**Strict ban:** Zero monospace fonts (`font-mono`, `monospace`, `IBM Plex Mono`, `JetBrains Mono`, `Fira Code`, etc.). Use `font-sans` / `--font-ui` with `tabular-nums` for codes, patterns, shortcuts, and numeric data.

---

## 4. Layout Rhythm & Spacing

- **Shell container:** `.app-shell` → `.main-content` capped at `--content-width: 1120px`, horizontal padding `clamp(0.75rem, 3.6vw, 2.75rem)`.
- **Mobile-first viewport targets:** `412×915` (Android PWA, DPR 2, touch) and `1440×900` (desktop, DPR 1). Zero horizontal overflow (`overflowPx === 0`) at `320px+`.
- **Today rhythm:** Open-canvas greeting header → asymmetric desktop bento (`lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]`) with one `<HeroSurface>` on the left and quick modes + hairline `<GroupedList>` on the right.
- **Path rhythm:** Open readiness header + progress bar → quiet CEFR `<SegmentedControl>` → vertical timeline spine with hairline dividers between units and `.accordion-grid` smooth expansion.
- **Progress rhythm:** Single `max-w-[58rem]` editorial column: `<HeroSurface>` readiness radar → open 4-up typographic KPI strip (`border-y border-[var(--border)]`) → `<SurfaceCard>` analytical sections with `<TonalCell>` inner metrics.
- **Touch targets:** Minimum `44×44px` on mobile for all primary buttons, icon buttons, close buttons, tab controls, and form toggles.
- **Mobile inputs:** Minimum `16px` font-size on `<input>`, `<textarea>`, and `<select>` (prevents iOS auto-zoom).
- **Safe areas & bottom bar:** `.mobile-tab-bar` is opaque `var(--bg)` with a `24px` top fade scrim so scrolled text never bleeds behind icons. Account for `env(safe-area-inset-bottom, 0px)` in fixed docks/footers.
- **Pill budget:** Reserve pills for true controls (segmented tabs, filter chips, header dialect pill) and max 1 quiet status `<Badge>` per row/card. Never stack rows of decorative glowing pills.

---

## 5. Surfaces & Elevation

| Surface | Class / Primitive | Visual Treatment | When to Use |
| :--- | :--- | :--- | :--- |
| **Open Canvas** | `body` (no box) | Warm radial obsidian tint over `var(--bg)` | Page headers, greetings, KPI strips, hairline lists |
| **Hero Surface** | `<HeroSurface>` (`.hero-surface` + optional `.hero-lattice`) | Subtle `--accent-rgb` radial glow, `--border-strong`, `--radius-lg` | **At most 1 per view** for primary focus or readiness summary |
| **Surface Card** | `<SurfaceCard>` (`.surface-card`) | `var(--panel)`, `1px solid var(--border)`, `--radius-md` | Secondary analytical/reference blocks on desktop/mobile |
| **Tonal Cell** | `<TonalCell tone="...">` | `rounded-xl`, soft `white/[0.03]` or semantic `-soft`/`-line` tint | Compact inner KPI tiles, skill cards, summary stats inside a `<SurfaceCard>` |
| **Grouped List** | `<GroupedList>` + `<ListRow>` | `divide-y divide-[var(--border)] border-y border-[var(--border)]` | Lists, settings, quick links, unit footer rows |
| **Overlay / Sheet** | `<DialogShell>` (`.overlay-backdrop` + `.overlay-surface`) | Portaled to `document.body`, opaque `var(--top-surface)`, mobile bottom-sheet | Every modal, drawer, primer, or confirmation dialog |

Radius tokens: `--radius-sm` (`0.5rem`), `--radius-md` (`0.85rem`), `--radius-lg` (`1.2rem`).

---

## 6. Reusable Primitives (`src/components/ui/`)

Import from `@/components/ui` (barrel export) or individual modules:

```tsx
import {
  Badge,
  Button,
  DialogShell,
  Eyebrow,
  GroupedList,
  HeroSurface,
  IconButton,
  ListRow,
  MetricValue,
  PageHeading,
  ProgressBar,
  SectionTitle,
  SegmentedControl,
  SurfaceCard,
  TonalCell,
} from "@/components/ui";
```

| Primitive | File | Key Props & Guarantees |
| :--- | :--- | :--- |
| `HeroSurface`, `SurfaceCard`, `TonalCell` | `Surface.tsx` | `HeroSurface`: `lattice` (default `true`), `as`. `TonalCell`: `tone` (`default \| quiet \| accent \| correct \| warn \| note \| voice \| error`). |
| `PageHeading`, `SectionTitle`, `Eyebrow`, `MetricValue` | `Typography.tsx` | Fraunces serif display scale, `tabular-nums` on `MetricValue`, `Eyebrow` `variant="kicker" \| "sentence"`. |
| `SegmentedControl<T>` | `SegmentedControl.tsx` | Generic typed tabs (`variant="track" \| "quiet"`), `role="tablist"`, `aria-selected`, `>= 44px` mobile height. |
| `Button`, `IconButton` | `Button.tsx` | Wraps `.button--*` / `.icon-button`, matte satin primary, `loading` spinner, `IconButton` enforces `44×44px` + required `aria-label`. |
| `Badge` | `Badge.tsx` | Strictly static semantic pill (`tone`, `size="xs" \| "sm"`). Zero pulse, ping, or neon glow. |
| `GroupedList`, `ListRow` | `ListRow.tsx` | Open-canvas hairline rows with `leading`, `meta`, `title`, `subtitle`, `trailing`, auto `ChevronRight` when interactive. |
| `ProgressBar` | `ProgressBar.tsx` | Wraps `.progress-track` / `.progress-fill`, clamps `0..100`, optional `ariaLabel` for `role="progressbar"`. |
| `DialogShell` | `DialogShell.tsx` | Portaled to `document.body`, `overlay-backdrop` + `overlay-surface`, `useFocusTrap`, `useSheetDragDismiss`, Escape handler, body scroll lock, `>= 44px` close button. |

Shared curriculum DTO types (`TabId`, `LabToolId`, `GrammarNoteDTO`, `SkillDTO`, `UnitDTO`, `ScenarioSummaryDTO`, `CurriculumPayload`, `StartSessionParams`) live in `@/lib/types-curriculum` (and are re-exported from `PathView.tsx` for backwards compatibility).

---

## 7. Anti-Patterns (Strictly Forbidden)

1. **Monospace anywhere:** `font-mono`, `font-family: monospace`, `IBM Plex Mono`, etc.
2. **Hardcoded hex colors in components:** `#070606`, `#f5f1ea`, `#1ea67a`, `#df7d54`, `#6ac7da`, `#a99ff2`, etc. (Always use `var(--*)` or `getTrackMeta(id).accent`.)
3. **Raw Tailwind palette classes:** `bg-emerald-*`, `text-amber-*`, `border-cyan-*`, `bg-slate-*`, `text-zinc-*`, etc. Use semantic CSS variables (`var(--correct)`, `var(--note)`, `var(--voice)`, `var(--panel)`).
4. **Undefined CSS custom properties:** e.g. `var(--text-muted)` (use `var(--muted)` or `var(--faint)`).
5. **Idle pulsing / pinging pills & dots:** `animate-pulse` or `animate-ping` on non-active UI chrome. Only active live-audio/mic indicators during an active recording/playback state may pulse subtly (wrapped in `motion-safe:`).
6. **Neon outer glows:** Large colored `box-shadow: 0 0 18px ...` on bars, cards, buttons, or pills. Stick to matte satin inset rims (`inset 0 1px 0 rgba(255,255,255,0.22)`).
7. **Box soup:** Nesting bordered cards inside bordered cards inside bordered cards. Use `<SurfaceCard>` + `<TonalCell>` or open `<GroupedList>` hairlines.
8. **False / hype copy:** Never write `"Unlimited voice"` or invented metrics — describe BYOK honestly (e.g. `"Guided voice session"`).
9. **Tiny mobile hit targets or `< 16px` inputs:** No `< 44px` interactive icon/close buttons on mobile; no `< 16px` text inputs.

---

## 8. Grep-able Compliance Checks

Run these before opening or approving any UI PR:

```bash
# 1. Zero monospace classes or font stacks
grep -rnE "font-mono|font-family:\s*monospace|Plex Mono|JetBrains Mono|Fira Code" src/

# 2. Zero raw Tailwind hue utilities in UI components
grep -rnE "(bg|text|border|ring)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}" src/components/

# 3. Zero hardcoded design hexes in components (outside globe 3D shaders)
grep -rnE "#(070606|f5f1ea|f4f2ec|1ea67a|df7d54|6ac7da|a99ff2|43c995|3fbf92|e0bd72|e5c074|e85d75)" src/components/ --exclude-dir=globe

# 4. Zero undefined CSS variables in src/
comm -23 \
  <(grep -rhoE "var\(--[a-z0-9-]+\)" src/ | sed 's/var(//;s/)//' | sort -u) \
  <(grep -rhoE -e "--[a-z0-9-]+:" src/app/globals.css src/app/layout.tsx | tr -d ':' | sort -u)

# 5. Audit idle pulse / ping animations (verify every match is gated on active live audio)
grep -rnE "animate-pulse|animate-ping" src/components/
```

---

## 9. Mandatory Visual Verification Protocol (`scripts/audit-ui.mjs`)

Code review alone cannot catch truncation, bleed-through, contrast drift, or broken mobile proportions. For **any** UI change, capture and visually inspect both target viewports using [scripts/audit-ui.mjs](../scripts/audit-ui.mjs):

1. Start the app locally (production build preferred: `npm run build && npm run start -- -p 3117`).
2. Capture **6.7" Android PWA mobile (`412×915`, DPR 2, touch)** and **Desktop (`1440×900`, DPR 1)**:
   ```bash
   # Mobile (412×915)
   node scripts/audit-ui.mjs --url http://localhost:3117 --out /tmp/speaq-audit \
     --width 412 --height 915 --dpr 2 --mobile --name view-mobile.png

   # Desktop (1440×900)
   node scripts/audit-ui.mjs --url http://localhost:3117 --out /tmp/speaq-audit \
     --width 1440 --height 900 --dpr 1 --name view-desktop.png
   ```
3. Check the JSON DOM PWA audit output printed by `scripts/audit-ui.mjs`:
   - `overflowPx === 0` (zero horizontal overflow)
   - `smallInputs` is empty (`[]`) — every visible input is `>= 16px`
   - `smallTargets` contains zero buttons/tabs/close icons `< 40px`
   - `uniqueLoadedFonts` confirms `Space Grotesk` and `Fraunces` loaded (plus `IBM Plex Sans Arabic` on Arabic tracks)
4. **Open and inspect every PNG side-by-side against Today, Path, and Progress** (check both `algerian` and `shami` dialects when colors or Bidi change):
   - No clipped text, `...` truncation on primary labels, or text bleeding behind `.mobile-tab-bar` / sticky headers
   - Primary CTA clearly leads hierarchy without neon glows or competing pills
   - Modals/sheets open above the viewport cleanly via `<DialogShell>`, with drag handle on mobile and `>= 44px` close button
   - RTL Arabic text is cleanly isolated with `<BidiText>` and has zero reversed punctuation or Latin collision
