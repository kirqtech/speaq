import { describe, expect, it } from "vitest";
import {
  buildProgressiveHints,
  buildScriptProgressiveHints,
} from "@/lib/arabic/translit";
import {
  buildDictationExercise,
  buildLexemeExercise,
} from "@/lib/engine/exercise-generator";
import type { LexemeRow } from "@/lib/engine/types";

const ARABIC_SAMPLE: LexemeRow = {
  id: "lex-ar-marhaba",
  dialectId: "shami",
  unitId: "u1",
  skillId: null,
  kind: "phrase",
  arabicVoweled: "مَرْحَبًا",
  arabicPlain: "مرحبا",
  translit: ["mar7aba"],
  translationEn: "hello",
  translationDe: null,
  pos: "phrase",
  root: null,
  gender: null,
  register: "spoken",
  regionNote: null,
  grammarTag: null,
  exampleAr: null,
  examplePlain: null,
  exampleTr: null,
  exampleEn: null,
  literalGloss: null,
  notes: null,
  frequencyRank: 1,
  a1Tier: 1,
  source: "speaq",
  nateqKey: null,
};

const ARABIC_MULTI: LexemeRow = {
  ...ARABIC_SAMPLE,
  id: "lex-ar-sabah",
  arabicVoweled: "صَبَاح النُّور",
  arabicPlain: "صباح النور",
  translit: ["Sabaa7 in-noor"],
  translationEn: "good morning (reply)",
};

const BULGARIAN_SAMPLE: LexemeRow = {
  id: "lex-bg-zdravey",
  dialectId: "bulgarian",
  unitId: "bg-u1",
  skillId: null,
  kind: "phrase",
  arabicVoweled: "Здравей",
  arabicPlain: "Здравей",
  translit: ["zdravey"],
  translationEn: "hello",
  translationDe: null,
  pos: "phrase",
  root: null,
  gender: null,
  register: "spoken",
  regionNote: null,
  grammarTag: null,
  exampleAr: null,
  examplePlain: null,
  exampleTr: null,
  exampleEn: null,
  literalGloss: null,
  notes: null,
  frequencyRank: 1,
  a1Tier: 1,
  source: "speaq",
  nateqKey: null,
};

describe("script-aware progressive hint ladder", () => {
  it("builds Arabic target-script hints without leaking Latin transliteration", () => {
    const hints = buildScriptProgressiveHints("مَرْحَبًا", "arabic");
    expect(hints.nudge).toBe('Starts with "م…" · 5 letters');
    expect(hints.nudge).not.toMatch(/mar7aba|uses /i);
    expect(hints.skeleton).toBe("م___ا");
    expect(hints.full).toBe("مَرْحَبًا");

    const multi = buildProgressiveHints({
      arabicVoweled: "صَبَاح النُّور",
      translit: "Sabaa7 in-noor",
      dialectId: "shami",
      targetScript: "arabic",
    });
    expect(multi.nudge).toBe('Starts with "ص…" · 2 words');
    expect(multi.nudge).not.toMatch(/Sabaa7|7=ح|S=ص|uses /i);
    expect(multi.skeleton).toBe("ص__ح ا___ر");
    expect(multi.full).toBe("صَبَاح النُّور");
  });

  it("builds Bulgarian Cyrillic target-script hints without leaking Latin", () => {
    const single = buildScriptProgressiveHints("Здраве\u0301й", "cyrillic");
    expect(single.nudge).toBe('Starts with "З…" · 7 letters');
    expect(single.nudge).not.toMatch(/zdravey/i);
    expect(single.skeleton).toBe("З_____й");
    expect(single.full).toBe("Здраве\u0301й");

    const multi = buildProgressiveHints({
      arabicVoweled: "Добро утро",
      translit: "dobro utro",
      dialectId: "shami",
      targetScript: "cyrillic",
    });
    expect(multi.nudge).toBe('Starts with "Д…" · 2 words');
    expect(multi.nudge).not.toMatch(/dobro|utro/i);
    expect(multi.skeleton).toBe("Д___о у__о");
    expect(multi.full).toBe("Добро утро");
  });

  it("keeps Latin progressive hints for Arabizi mode", () => {
    const implicit = buildProgressiveHints({
      arabicVoweled: "صَبَاح النُّور",
      translit: "Sabaa7 in-noor",
      dialectId: "shami",
    });
    const explicit = buildProgressiveHints({
      arabicVoweled: "صَبَاح النُّور",
      translit: "Sabaa7 in-noor",
      dialectId: "shami",
      targetScript: "latin",
    });
    expect(implicit).toEqual(explicit);
    expect(implicit.nudge).toContain('Starts with "Sa…"');
    expect(implicit.nudge).toContain("2 words");
    expect(implicit.nudge).toContain("7=ح");
    expect(implicit.skeleton).toBe("S____7 i_____r");
    expect(implicit.full).toBe("Sabaa7 in-noor");
  });

  it("wires script-aware hints into exercise generator calls", () => {
    const typeArabic = buildLexemeExercise({
      item: ARABIC_MULTI,
      pool: [ARABIC_MULTI, ARABIC_SAMPLE],
      dialectId: "shami",
      harakatStage: 0,
      harakatMode: "full",
      forceKind: "type_arabic",
      index: 0,
    });
    expect(typeArabic.kind).toBe("type_arabic");
    expect(typeArabic.arabiziLegend).toBeUndefined();
    expect(typeArabic.hintLevels?.nudge).toBe('Starts with "ص…" · 2 words');
    expect(typeArabic.hintLevels?.nudge).not.toContain("Sabaa7");
    expect(typeArabic.hintLevels?.skeleton).toBe("ص__ح ا___ر");
    expect(typeArabic.hintLevels?.full).toBe("صَبَاح النُّور");

    const typeArabizi = buildLexemeExercise({
      item: ARABIC_MULTI,
      pool: [ARABIC_MULTI, ARABIC_SAMPLE],
      dialectId: "shami",
      harakatStage: 0,
      harakatMode: "full",
      forceKind: "type_arabizi",
      index: 0,
    });
    expect(typeArabizi.kind).toBe("type_arabizi");
    expect(typeArabizi.hintLevels?.nudge).toContain('Starts with "Sa…"');
    expect(typeArabizi.hintLevels?.full).toBe("Sabaa7 in-noor");

    const bgType = buildLexemeExercise({
      item: BULGARIAN_SAMPLE,
      pool: [BULGARIAN_SAMPLE],
      dialectId: "bulgarian",
      harakatStage: 0,
      harakatMode: "full",
      forceKind: "type_target",
      index: 0,
    });
    expect(bgType.kind).toBe("type_target");
    expect(bgType.hintLevels?.nudge).toBe('Starts with "З…" · 7 letters');
    expect(bgType.hintLevels?.nudge).not.toMatch(/zdravey/i);
    expect(bgType.hintLevels?.skeleton).toBe("З_____й");
    expect(bgType.hintLevels?.full).toBe("Здравей");

    const bgDict = buildDictationExercise({
      item: BULGARIAN_SAMPLE,
      dialectId: "bulgarian",
      index: 0,
    });
    expect(bgDict.kind).toBe("dictation");
    expect(bgDict.hintLevels?.nudge).toBe('Starts with "З…" · 7 letters');
    expect(bgDict.hintLevels?.full).toBe("Здравей");
  });
});
