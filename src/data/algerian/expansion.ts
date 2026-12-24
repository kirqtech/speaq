import { stripArabicDiacritics } from "../../lib/arabic/translit";
import { ALGERIAN_EXPANSION_PART1, type RawExpansionLexeme } from "./expansion-part1";
import { ALGERIAN_EXPANSION_PART2 } from "./expansion-part2";
import type { LexemeInsert } from "./lexemes-types";

function expandExpansion(items: RawExpansionLexeme[], startIdx = 1): LexemeInsert[] {
  return items.map((item, idx) => {
    const seq = startIdx + idx;
    return {
      id: `alg-x${String(seq).padStart(3, "0")}`,
      dialectId: "algerian",
      unitId: item.unit,
      skillId: null,
      kind: item.kind,
      arabicVoweled: item.ar,
      arabicPlain: stripArabicDiacritics(item.ar),
      translit: item.tr,
      translationEn: item.en,
      translationDe: item.de,
      pos: item.pos,
      root: item.root ?? null,
      gender: item.gender ?? null,
      register: item.register ?? "spoken",
      regionNote: item.regionNote ?? null,
      grammarTag: item.grammarTag ?? null,
      exampleAr: item.exAr,
      examplePlain: stripArabicDiacritics(item.exAr),
      exampleTr: item.exTr,
      exampleEn: item.exEn,
      notes: item.notes ?? null,
      frequencyRank: 499 + seq, // 500..899
      a1Tier: 2,
      source: "speaq",
    };
  });
}

export const ALGERIAN_EXPANSION: LexemeInsert[] = expandExpansion(
  [...ALGERIAN_EXPANSION_PART1, ...ALGERIAN_EXPANSION_PART2],
  1
);
