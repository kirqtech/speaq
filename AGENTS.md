<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Speaq Design System & UI Agent Rules

Every UI change MUST match the gold-standard aesthetic of **Today**, **Path**, and **Progress** — warm dialect-tinted obsidian, Fraunces display serif + Space Grotesk UI sans, open-canvas hairlines, and matte satin restraint. Full specification: [docs/design-system.md](docs/design-system.md).

### Mandatory Rules

1. **Reuse primitives from `@/components/ui`:**
   - Surfaces: `HeroSurface` (max 1 per view), `SurfaceCard`, `TonalCell`
   - Typography: `PageHeading`, `SectionTitle`, `Eyebrow`, `MetricValue`
   - Controls: `Button`, `IconButton` (`>= 44×44px`), `SegmentedControl`, `ProgressBar`
   - Data & status: `GroupedList`, `ListRow`, `Badge` (static, zero pulse)
   - Overlays: `DialogShell` (portaled to `document.body`, `overlay-backdrop`, `overlay-surface`, `useFocusTrap`, `useSheetDragDismiss`, `>= 44px` close button)
   - Shared DTO types live in `@/lib/types-curriculum` (never define shared DTOs inside view components).
2. **Tokens only — zero hardcoded colors:** Use CSS custom properties defined in `src/app/globals.css` (`--bg`, `--bg-elevated`, `--panel`, `--panel-raised`, `--text`, `--text-soft`, `--muted`, `--faint`, `--accent*`, `--correct*`, `--note*`, `--voice*`, `--warn*`, `--error*`, `--border*`, `--ink-on-accent`). For sibling dialect dots, read `getTrackMeta(id).accent` from `@/lib/languages/registry`.
3. **Typography:** `Fraunces` (`.font-display-serif`) for headings, hero titles, unit titles, and KPI numerals; `Space Grotesk` (`--font-ui`) for body, controls, and metadata; `tabular-nums` on every number/percentage/timer/streak. Wrap mixed RTL/LTR strings in `<BidiText>`.
4. **Open-canvas discipline & pill budget:** Use hairline `<GroupedList>` dividers instead of nested bordered cards. Reserve pills for real controls plus at most 1 quiet `<Badge>` per row/card. Matte satin primary buttons — no glowing outer shadows.
5. **Touch targets & inputs:** Minimum `44×44px` mobile hit targets on buttons, tabs, icon buttons, and close controls. Minimum `16px` font-size on all `<input>`, `<textarea>`, and `<select>`.
6. **Honest copy:** Pure BYOK — never write `"Unlimited voice"` or invented metrics.

### Explicit Bans

- **NO** `font-mono`, `monospace`, or mono font stacks anywhere in `src/`.
- **NO** raw Tailwind hue classes (`bg-emerald-*`, `text-amber-*`, `border-cyan-*`, `bg-slate-*`, etc.) in `src/components/`.
- **NO** hardcoded hex colors (`#070606`, `#f5f1ea`, `#1ea67a`, `#df7d54`, `#6ac7da`, `#a99ff2`, etc.) in `src/components/` (outside `globe/` shaders).
- **NO** undefined `var(--*)` tokens (notably `var(--text-muted)` does NOT exist — use `var(--muted)` or `var(--faint)`).
- **NO** idle `animate-pulse` / `animate-ping` on static badges, cards, or labels (live audio playback/recording only, gated with `motion-safe:`).
- **NO** neon outer `box-shadow` glows on bars, cards, pills, or buttons.

### Grep Checks (Run Before PR)

```bash
grep -rnE "font-mono|font-family:\s*monospace|Plex Mono|JetBrains Mono|Fira Code" src/
grep -rnE "(bg|text|border|ring)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}" src/components/
grep -rnE "#(070606|f5f1ea|f4f2ec|1ea67a|df7d54|6ac7da|a99ff2|43c995|3fbf92|e0bd72|e5c074|e85d75)" src/components/ --exclude-dir=globe
grep -rnE "animate-pulse|animate-ping" src/components/
```

### Mandatory Visual Verification (`scripts/audit-ui.mjs`)

For any UI change, capture and inspect **both** mobile (`412×915`, DPR 2, touch) and desktop (`1440×900`, DPR 1) screenshots side-by-side against **Today**, **Path**, and **Progress**:

```bash
node scripts/audit-ui.mjs --url http://localhost:3117 --out /tmp/speaq-audit --width 412 --height 915 --dpr 2 --mobile --name view-mobile.png
node scripts/audit-ui.mjs --url http://localhost:3117 --out /tmp/speaq-audit --width 1440 --height 900 --dpr 1 --name view-desktop.png
```

Confirm `overflowPx === 0`, `smallInputs: []`, zero unexpected `smallTargets`, loaded `Space Grotesk` + `Fraunces` fonts, opaque `.mobile-tab-bar` with zero bleed-through, and clean Bidi rendering on both `algerian` and `shami`.
