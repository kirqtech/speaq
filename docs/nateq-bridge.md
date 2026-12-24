# kirqtech/nateq Integration

Speaq integrates deeply with `kirqtech/nateq` without requiring any breaking changes to Nateq:

1. **UI Design System & Typing Trainer (1:1 Port):** OLED canvas, specular rims, typography (`Space Grotesk`, `IBM Plex Sans Arabic`, `Amiri`, `Readex Pro`, `IBM Plex Mono`), daily goal ring, dialect switcher (`Alt+D` / `Ctrl+K`), cheat sheet drawer (`?` / `F1`), typeface modal, `InvisibleInk` canvas veil, and `src/components/NateqTypingTrainer.tsx` (1:1 typing mechanics, caret, ZWJ cursive spans, `abc`/`عربي`, `Full`/`Plain`, `Flash`, `Auto`, blurred RTL `up next` queue, CV consistency, and `Tab+Enter` repeat missed) wired to `nateq_drill` and `reading_plain`.
2. **Transliteration Engine (`src/lib/arabic/translit.ts`):** Typed port of `NateqTranslit` extended with Algerian Darja rules (`ch` → ش, `ou` → و, `9/g` → ق, `dj` → ج) and forgiving casual Arabizi matching.
3. **Levantine Corpus Importer (`scripts/import-nateq.ts`):** Reads `data/levantine/words.json` (1,254) and `phrases.json` (1,263), skips pure numbers, deduplicates against curated Tier-1 Shami units, and imports the remaining entries into Neon as `source = 'nateq'` (`a1Tier = 2 | 3`) with `nateq_key = 'levantine:<arabic_plain>'`.
4. **Mastery Sync Bridge (`/api/nateq/sync`):**
   - **Import:** Paste `localStorage.getItem('nateq_mastery')` JSON in Settings to seed FSRS `reading_plain` cards for words you already read fast in Nateq.
   - **Export:** Export Speaq Shami mastery right back in Nateq's exact `{ "levantine:<arabic_plain>": 0..3 }` format.
