# Adding a Course to Speaq

Speaq is built around pluggable `LanguagePack` definitions so adding a new spoken language or dialect course requires zero changes to the FSRS scheduler, session runner, or core UI primitives.

Use the existing starter packs as live templates:
- **LTR, Latin script:** `src/lib/languages/german.ts` + `src/data/german/`
- **LTR, non-Latin script (Cyrillic):** `src/lib/languages/bulgarian.ts` + `src/data/bulgarian/`
- **Multi-dialect RTL pack:** `src/lib/languages/arabic.ts` + `src/data/algerian/` & `src/data/shami/`

---

## 1. Register the Language Pack & Dialect Tokens

### 1.1 Add the language ID and track metadata
Update `LanguageId` (and `DialectId` if adding a sibling dialect under an existing language) in `src/lib/languages/types.ts`:

```ts
export type LanguageId = "arabic" | "german" | "bulgarian" | "lithuanian" | "yourlang";
```

Then create `src/lib/languages/<yourlang>.ts` implementing `LanguagePack` from `src/lib/languages/types.ts`:

```ts
import type { LanguagePack } from "./types";
import { createGenericDiagnosticsAdapter } from "./defaults";

export const yourLangPack: LanguagePack = {
  id: "yourlang",
  name: "Your Language",
  nativeName: "Native Name",
  dir: "ltr", // or "rtl"
  script: "latin", // "arabic" | "latin" | "cyrillic"
  tracks: [
    {
      id: "yourlang",
      languageId: "yourlang",
      name: "Your Language",
      shortName: "YourLang",
      nativeName: "Native Name",
      region: "Primary region",
      regionDefault: "capital",
      description: "Short honest description of the spoken variety.",
      accent: "#...", // match globals.css --accent
      theme: { /* bg, panel, text, accent, accentStrong, accentRgb, inkOnAccent, note, voice */ },
      tts: {
        geminiVoice: "Charon",
        bcp47Priority: ["xx-XX"],
        fallbackLang: "xx-XX",
        htmlLang: "xx",
      },
      prompts: {
        displayLabel: "spoken Your Language",
        shortLabel: "YourLang",
        liveLabel: "Your Language",
        coachLabel: "Your Language",
        judgeLabel: "Your Language",
        personaSystemPrompt: () => "System prompt for natural spoken Your Language...",
        judgeCriteria: (promptEn) => ({ /* instructions + criteria */ }),
        debriefPromptFraming: "...",
        debriefScoringRules: "...",
      },
      sortOrder: 5,
      idPrefix: "yl",
    },
  ],
  features: {
    hasHarakatFading: false,
    hasArabizi: false,
    hasMorphologyLab: false,
    hasCliticSurgery: false,
    hasMinimalPairs: false,
    hasDialectContrast: false,
    hasNateqSync: false,
    hasVerbLab: true,
  },
  scriptAdapter: { /* script, dir, hasNonLatinScript, stripDiacritics, normalizeForComparison, tokenizeSentence */ },
  matcher: { /* gradeTextInput, matchNativeScript, matchTranslit */ },
  diagnostics: createGenericDiagnosticsAdapter(),
  async loadCurriculum(trackId) {
    const [{ YOUR_UNITS, YOUR_GRAMMAR_NOTES, YOUR_SKILLS }, { YOUR_LEXEMES }, { YOUR_VERBS }, { YOUR_SCENARIOS }] =
      await Promise.all([
        import("@/data/yourlang/structure"),
        import("@/data/yourlang/lexemes"),
        import("@/data/yourlang/verbs"),
        import("@/data/yourlang/scenarios"),
      ]);
    return {
      trackId,
      units: YOUR_UNITS,
      grammarNotes: YOUR_GRAMMAR_NOTES,
      skills: YOUR_SKILLS,
      lexemes: YOUR_LEXEMES,
      verbs: YOUR_VERBS,
      scenarios: YOUR_SCENARIOS,
    };
  },
};
```

> **Note:** `PromptConfig.personaSystemPrompt()` takes no arguments. Keep all coaching copy in crisp English — legacy German-hint fields (`showGermanHints`, `germanTip`) are deprecated and ignored by the app.

Register the pack in `src/lib/languages/registry.ts`:

```ts
export const LANGUAGE_PACKS: readonly LanguagePack[] = [
  arabicPack,
  germanPack,
  bulgarianPack,
  lithuanianPack,
  yourLangPack,
];
```

`REGISTERED_TRACK_IDS` and `trackIdSchema` derive automatically from `LANGUAGE_PACKS`, so Zod validation in API routes picks up the new track immediately. Also add the track's client-safe metadata entry to `LANGUAGE_METAS` / `TRACK_METAS` in `src/lib/languages/meta-registry.ts` (zero `zod`, zero server prompts, zero curriculum data imports) so client views and shell components stay decoupled from server packs.

### 1.2 Add dialect theme tokens in `src/app/globals.css`
Add a `html[data-dialect="<trackId>"]` block matching the token structure of existing dialects in `src/app/globals.css` (warm obsidian neutrals + WCAG AA contrast on `--panel-raised`):

- Elevation: `--bg`, `--bg-elevated`, `--panel`, `--panel-raised`, `--panel-soft`
- Typography: `--text`, `--text-soft`, `--muted`, `--faint`
- Accent & semantic: `--accent`, `--accent-strong`, `--accent-soft`, `--accent-line`, `--accent-glow`, `--accent-rgb`, `--correct*`, `--note*`, `--voice*`, `--error*`, `--warn*`, `--ink-on-accent`
- Hairlines & surfaces: `--border*`, `--surface-*`, `--raised-*`

Also add your track ID and `--bg` hex to the pre-paint dialect bootstrap map in `src/app/layout.tsx` (the inline script setting `document.documentElement.dataset.dialect`, `dataset.dir`, and `theme-color`).

---

## 2. Author the Curriculum Pack

Create `src/data/<trackId>/` following the structure in `src/data/german/` and `src/data/bulgarian/`:

| File | Exports | Purpose |
| --- | --- | --- |
| `structure.ts` | `UNITS`, `GRAMMAR_NOTES`, `SKILLS` | Unit progression (`unitNumber: 0` starter, `cefrBand`, `goalSummary`), grammar notes, and skill nodes |
| `lexemes.ts` | `LEXEMES` | Spoken words, chunks, phrases, and sentences with `arabicVoweled` / target text, `arabicPlain`, `translit[]`, `translationEn`, `pos`, optional `exampleAr`/`exampleTr`/`exampleEn`, `notes`, and `a1Tier` |
| `verbs.ts` | `VERBS` | Core spoken verbs with conjugations (`present`, `past`, `imperative`, etc. as applicable) |
| `scenarios.ts` | `SCENARIOS` | Multi-turn spoken dialogues (`turns: ScenarioTurn[]`) with balanced distractor lengths and natural replies |

Optional course data modules (wired into `loadCurriculum`):
- `contrastPairs` — side-by-side dialect contrast items (used when `hasDialectContrast: true`)
- `morphologyDrills` — suffix/prefix/negation snap drills (use `memoryTip` in English; do **not** populate the deprecated `germanTip` DB column)
- `readingPassages` — graded reading passages with comprehension questions

### Authoring rules & `i+1` targets
- **Unique, prefixed IDs:** Use your track's `idPrefix` (e.g., `de-u00`, `de-l001`, `bg-u00`, `bg-l001`). Avoid collisions across tracks.
- **Spoken register first:** Teach natural everyday speech (contractions, particles, real phrasing) rather than textbook written prose.
- **Controlled `i+1`:** Introduce new vocabulary incrementally in `exampleAr` / scenario turns so learners mostly see already-taught tokens plus 1–2 new items per step.
- **Balanced scenario options:** `scripts/validate-curriculum.ts` checks scenario pedagogy balance (strict-longest option rate `<= 50%`, mean length ratio `<= 1.25x`, and `!` punctuation skew `<= ±12pp` between best answer and distractors).
- **Zero invented metrics:** Keep descriptions and unit goals honest (pure BYOK for AI features).

### Validate & seed
Run the curriculum validator before committing (reads directly from `LANGUAGE_PACKS`):

```bash
npm run curriculum:validate
```

When you are ready to upsert into Neon/Postgres (preserves all existing user progress):

```bash
npm run curriculum:seed
```

> **Schema note:** `src/db/schema.ts` retains two deprecated legacy columns (`user_preferences.show_german_hints` and `morphology_drills.german_tip`) solely to avoid destructive `DROP COLUMN` migrations. New courses should never write to them.

---

## 3. Add a Script Trainer Pack (Non-Latin Scripts Only)

If your course uses a non-Latin script without an existing trainer pack (Arabic and Cyrillic already exist in `src/lib/script-trainer/packs/`):

1. Create `src/lib/script-trainer/packs/<script>.ts` exporting a `ScriptTrainerPack` (see `src/lib/script-trainer/types.ts`).
2. Register it in `SCRIPT_TRAINER_PACKS` and add a `case` for your `trackId` in `getScriptTrainerPackForTrack()` inside `src/lib/script-trainer/index.ts`.
3. Add its client-safe card metadata entry to `SCRIPT_BOOTCAMP_METAS` (and a `case` in `getScriptBootcampMetaForTrack()`) inside `src/lib/script-trainer/meta.ts` so entry cards in `TodayView`, `PathView`, and `LabView` never pull the full script pack into their initial bundle.

No UI or engine changes are needed — Latin-script tracks return `null` from `getScriptTrainerPackForTrack()`.

---

## 4. Polymorphic FSRS Card Keys

All spaced-repetition scheduling in Speaq uses canonical polymorphic card keys implemented in `src/lib/fsrs/card-key.ts` (`user_fsrs_cards.card_key` and `review_logs.card_key`):

| Kind | Format | Example |
| --- | --- | --- |
| `lexeme` | `<refId>` (bare ID for legacy compatibility) | `de-l001` |
| `drill` | `drill:<subtype>:<refId>` | `drill:morphology_snap:alg-morph-01` |
| `pattern` | `pattern:<subtype>:<refId>` | `pattern:negation:alg-ma-sh` |
| `scenario` | `scenario:<subtype>:<refId>` | `scenario:dialogue_sprint:alg-sc-cafe` |

Built-in drill subtypes are `morphology_snap`, `clitic_surgery`, `minimal_pair_snipe`, `contrast_pick`, `register_swap`, and `verb_drill`. Custom course drills may use any lowercase `snake_case` subtype matching `/^[a-z][a-z0-9_]{1,39}$/` without changing core FSRS code.

Use the helpers in `src/lib/fsrs/card-key.ts`: `formatLexemeCardKey`, `formatDrillCardKey`, `formatPatternCardKey`, `formatScenarioCardKey`, `formatCardKey`, and `parseCardKey`.

---

## 5. Prewarm TTS Audio

`scripts/prewarm-tts.ts` collects unique candidate clips directly from `loadCurriculum(trackId)` for any registered track.

Preview missing clips without spending API quota (`--dry-run` is the default when `--run` is omitted):

```bash
npm run tts:prewarm -- --dialect yourlang --units 0 --dry-run
```

Generate and cache clips in Postgres (default spacing is `--delay-ms 21000` for free-tier 3 RPM safety):

```bash
npm run tts:prewarm -- --dialect yourlang --units 0 --include-examples --include-scenarios --limit 20 --run
```

Available flags (from `src/lib/audio/prewarm.ts`):
- `--dialect <trackId|all>` — target a single registered track or `all`
- `--tier <n|all>` — filter lexemes by `a1Tier`
- `--units <0|0,1|0..5>` — filter by unit number(s) or range
- `--include-examples` — include lexeme example sentences
- `--include-scenarios` — include scenario dialogue turns
- `--include-minimal-pairs` — include minimal pair drills (Arabic)
- `--limit <n>` — max uncached clips to synthesize (default `20`)
- `--delay-ms <ms>` — delay between API calls (default `21000`)
- `--export-static <dir>` — export cached clips + `manifest.json` for static hosting (`public/audio/tts` or CDN via `TTS_STATIC_BASE_URL`)
- `--dry-run` / `--run` — preview only (default) vs synthesize and store
- `--help` / `-h` — print CLI usage

---

## 6. Verification Checklist

Before opening a PR for a new or updated course, run:

1. **Typecheck, tests, and curriculum validation:**
   ```bash
   npm run typecheck
   npm test
   npm run curriculum:validate
   ```

2. **Design-system grep checks (from `AGENTS.md` — all 4 should return zero unintended hits):**
   ```bash
   grep -rnE "font-mono|font-family:\s*monospace|Plex Mono|JetBrains Mono|Fira Code" src/
   grep -rnE "(bg|text|border|ring)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}" src/components/
   grep -rnE "#(070606|f5f1ea|f4f2ec|1ea67a|df7d54|6ac7da|a99ff2|43c995|3fbf92|e0bd72|e5c074|e85d75)" src/components/ --exclude-dir=globe
   grep -rnE "animate-pulse|animate-ping" src/components/
   ```

3. **Visual audit (for any UI/theme change — mobile and desktop):**
   ```bash
   node scripts/audit-ui.mjs --url http://localhost:3117 --out /tmp/speaq-audit --width 412 --height 915 --dpr 2 --mobile --name view-mobile.png
   node scripts/audit-ui.mjs --url http://localhost:3117 --out /tmp/speaq-audit --width 1440 --height 900 --dpr 1 --name view-desktop.png
   ```
   Confirm `overflowPx === 0`, `smallInputs: []`, zero unexpected `smallTargets`, loaded `Space Grotesk` + `Fraunces` fonts, opaque `.mobile-tab-bar` with zero bleed-through, and clean Bidi rendering.
