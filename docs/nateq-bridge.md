# kirqtech/nateq Integration

Speaq integrates deeply with `kirqtech/nateq`:

1. **UI Design System & Typing Trainer:** Warm dialect-tinted obsidian canvas (Casbah Espresso `#090706` for Darja, Damascus Walnut `#070908` for Shami, plus German/Bulgarian/Lithuanian track tints), specular rims, typography (`Space Grotesk`, `Fraunces`, `Sofia Sans`, `IBM Plex Sans Arabic`, `Amiri`, `Readex Pro`), daily goal ring, track switcher (`Alt+D` / `Ctrl+K`), cheat sheet drawer (`?` / `F1`), typeface modal, `InvisibleInk` canvas veil, and `src/components/NateqTypingTrainer.tsx` (responsive `--arabic-sample-size`, first-try accuracy sync, `Shift+Tab` restart guard, calm theme-harmonized results).
2. **Transliteration Engine (`src/lib/arabic/translit.ts`):** Typed port of `NateqTranslit` extended with Algerian Darja rules (`ch` → ش, `ou` → و, `9`/`g` → ق, `dj` → ج), sun-letter assimilation (`ish-shams`, `in-noor`), word-by-word multi-word Arabizi generation, progressive hints, targeted Arabizi digit legends, and gentle `softNote` tips.
3. **Levantine Corpus Importer (`scripts/import-nateq.ts`):** Reads `data/levantine/words.json` (1,254) and `phrases.json` (1,263), skips pure numbers, and assigns deterministic **SHA-256 IDs** (`nateq-lev-<16-char hash>`), fixing the previous base64url truncation collision (2,517 raw entries → **2,517 unique IDs**, 0 collisions). `scripts/seed.ts` deduplicates against curated Shami Tier-1 entries and existing Nateq rows before inserting.
4. **Mastery Sync Bridge (`/api/nateq/sync`):**
   - **Import:** Paste `localStorage.getItem('nateq_mastery')` JSON in Settings to seed FSRS `reading_plain` cards.
   - **Export:** Export Speaq Shami mastery in Nateq's exact `{ "levantine:<arabic_plain>": 0..3 }` format.
