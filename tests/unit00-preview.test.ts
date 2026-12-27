import { describe, expect, it } from "vitest";
import { ALGERIAN_EXTRA_LEXEMES } from "../src/data/algerian/extra-lexemes";
import { SHAMI_EXTRA_LEXEMES } from "../src/data/shami/extra-lexemes";
import {
  formatPreviewNote,
  getPreviewArabicText,
  UNIT00_PREVIEW_DATA,
} from "../src/data/unit00-preview";
import { hasHarakat, stripArabicDiacritics } from "../src/lib/arabic/translit";

describe("Unit 00 zero-account preview data", () => {
  it("contains 4 to 5 complete, unique phrases per dialect", () => {
    const seenIds = new Set<string>();

    for (const dialectId of ["algerian", "shami"] as const) {
      const meta = UNIT00_PREVIEW_DATA[dialectId];
      expect(meta.phrases.length).toBeGreaterThanOrEqual(4);
      expect(meta.phrases.length).toBeLessThanOrEqual(5);

      for (const phrase of meta.phrases) {
        expect(seenIds.has(phrase.id)).toBe(false);
        seenIds.add(phrase.id);

        expect(phrase.dialectId).toBe(dialectId);
        expect(phrase.arabicVoweled.trim().length).toBeGreaterThan(0);
        expect(phrase.arabicPlain.trim().length).toBeGreaterThan(0);
        expect(phrase.translit.trim().length).toBeGreaterThan(0);
        expect(phrase.literalGloss.trim().length).toBeGreaterThan(0);
        expect(phrase.translationEn.trim().length).toBeGreaterThan(0);
        expect(phrase.note.trim().length).toBeGreaterThan(0);
        expect(phrase.arabicPlain).toBe(stripArabicDiacritics(phrase.arabicVoweled));
        expect(hasHarakat(phrase.arabicVoweled)).toBe(true);
        expect(phrase.arabicPlain).not.toBe(phrase.arabicVoweled);
      }
    }
  });

  it("matches verbatim entries in the real curriculum seed data", () => {
    const algerianById = new Map(ALGERIAN_EXTRA_LEXEMES.map((item) => [item.id, item]));
    for (const phrase of UNIT00_PREVIEW_DATA.algerian.phrases) {
      const source = algerianById.get(phrase.id);
      expect(source, `Missing Algerian lexeme ${phrase.id}`).toBeDefined();
      expect(source?.skill.startsWith("algerian-u00-")).toBe(true);
      expect(phrase.kind).toBe(source?.kind);
      expect(phrase.arabicVoweled).toBe(source?.ar);
      expect(phrase.translit).toBe(source?.tr[0]);
      expect(phrase.literalGloss).toBe(source?.literalGloss);
      expect(phrase.translationEn).toBe(source?.en);
      expect(phrase.note).toBe(
        phrase.sourceField === "regionNote" ? source?.regionNote : source?.notes
      );
    }

    const shamiById = new Map(SHAMI_EXTRA_LEXEMES.map((item) => [item.id, item]));
    for (const phrase of UNIT00_PREVIEW_DATA.shami.phrases) {
      const source = shamiById.get(phrase.id);
      expect(source, `Missing Shami lexeme ${phrase.id}`).toBeDefined();
      expect(source?.unitId).toBe("shami-u00");
      expect(phrase.kind).toBe(source?.kind);
      expect(phrase.arabicVoweled).toBe(source?.arabicVoweled);
      expect(phrase.arabicPlain).toBe(source?.arabicPlain);
      expect(phrase.translit).toBe(source?.translit?.[0]);
      expect(phrase.literalGloss).toBe(source?.literalGloss);
      expect(phrase.translationEn).toBe(source?.translationEn);
      expect(phrase.note).toBe(
        phrase.sourceField === "regionNote" ? source?.regionNote : source?.notes
      );
    }
  });

  it("toggles harakat cleanly and formats markdown delimiters out of notes", () => {
    const sample = UNIT00_PREVIEW_DATA.algerian.phrases[1]!;
    expect(getPreviewArabicText(sample, true)).toBe(sample.arabicVoweled);
    expect(getPreviewArabicText(sample, false)).toBe(sample.arabicPlain);
    expect(formatPreviewNote(sample.note)).toBe(
      "Textbook Darja vowel drop: classical kitab squeezes down to one punchy syllable ktab."
    );
  });
});
