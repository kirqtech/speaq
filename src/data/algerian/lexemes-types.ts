import type { lexemes } from "@/db/schema";
import { stripArabicDiacritics } from "../../lib/arabic/translit";

export type LexemeInsert = typeof lexemes.$inferInsert;

export type RawLexeme = {
  id?: string;
  skill: string; // e.g. "algerian-u01-s1"
  kind: "word" | "chunk" | "phrase" | "sentence";
  ar: string;
  tr: string[];
  en: string;
  de: string;
  pos: string;
  tier?: 1 | 2;
  root?: string;
  gender?: string;
  regionNote?: string;
  grammarTag?: string;
  exAr?: string;
  exTr?: string;
  exEn?: string;
  literalGloss?: string;
  notes?: string;
};

export function expandLexemes(items: RawLexeme[], startRank = 1): LexemeInsert[] {
  return items.map((item, idx) => {
    const unitId = item.skill.replace(/-s\d+$/, "");
    const num = String(startRank + idx).padStart(3, "0");
    return {
      id: item.id ?? `alg-l${num}`,
      dialectId: "algerian",
      unitId,
      skillId: item.skill,
      kind: item.kind,
      arabicVoweled: item.ar,
      arabicPlain: stripArabicDiacritics(item.ar),
      translit: item.tr,
      translationEn: item.en,
      translationDe: item.de,
      pos: item.pos,
      root: item.root ?? null,
      gender: item.gender ?? null,
      register: "spoken",
      regionNote: item.regionNote ?? null,
      grammarTag: item.grammarTag ?? null,
      exampleAr: item.exAr ?? null,
      examplePlain: item.exAr ? stripArabicDiacritics(item.exAr) : null,
      exampleTr: item.exTr ?? null,
      exampleEn: item.exEn ?? null,
      literalGloss: item.literalGloss ?? null,
      notes: item.notes ?? null,
      frequencyRank: Math.min(600, startRank + idx),
      a1Tier: item.tier ?? 1,
      source: "speaq",
    };
  });
}
