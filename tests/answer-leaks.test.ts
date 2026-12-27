import { describe, expect, it } from "vitest";
import { MORPHOLOGY_DRILLS } from "../src/data/morphology";
import {
  buildLexemeExercise,
  isDualDrill,
  isFutureDrill,
  resolveMorphRuleIntro,
} from "../src/lib/engine/exercise-generator";
import type { LexemeRow } from "../src/lib/engine/types";

function getDrill(id: string) {
  const drill = MORPHOLOGY_DRILLS.find((d) => d.id === id);
  if (!drill) {
    throw new Error(`Missing curriculum drill ${id}`);
  }
  return drill;
}

function makeLexeme(
  id: string,
  translationEn: string,
  arabicPlain: string,
  pos = "phrase"
): LexemeRow {
  return {
    id,
    dialectId: "shami",
    unitId: "shami-u01",
    skillId: null,
    kind: "phrase",
    arabicVoweled: arabicPlain,
    arabicPlain,
    translit: [id],
    translationEn,
    translationDe: null,
    pos,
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
}

describe("resolveMorphRuleIntro — dual and future banner suppression", () => {
  it("suppresses the pronoun-ending banner for dual suffix_snap drills", () => {
    for (const id of ["shami-m79", "shami-m80", "algerian-m80"]) {
      const drill = getDrill(id);
      const dialectId = drill.dialectId === "shami" ? "shami" : "algerian";
      expect(isDualDrill(drill)).toBe(true);
      expect(resolveMorphRuleIntro(drill, dialectId)).toBeUndefined();
    }
  });

  it("suppresses the Present-Tense Prefix banner for future prefix_conjugate drills", () => {
    for (const id of [
      "shami-m52",
      "shami-m53",
      "algerian-m53",
      "algerian-m54",
      "algerian-m90",
    ]) {
      const drill = getDrill(id);
      const dialectId = drill.dialectId === "shami" ? "shami" : "algerian";
      expect(isFutureDrill(drill)).toBe(true);
      expect(resolveMorphRuleIntro(drill, dialectId)).toBeUndefined();
    }
  });

  it("still attaches rule intros for true pronoun-ending and present-tense drills", () => {
    const shamiPronoun = getDrill("shami-m01");
    expect(isDualDrill(shamiPronoun)).toBe(false);
    expect(resolveMorphRuleIntro(shamiPronoun, "shami")?.title).toBe("Suffix Snapping");

    const presentPrefix = MORPHOLOGY_DRILLS.find(
      (d) =>
        d.dialectId === "shami" &&
        d.drillKind === "prefix_conjugate" &&
        !/\bfuture\b/i.test(d.promptEn)
    );
    expect(presentPrefix).toBeDefined();
    expect(isFutureDrill(presentPrefix!)).toBe(false);
    expect(resolveMorphRuleIntro(presentPrefix!, "shami")?.title).toBe("Present-Tense Prefix");
  });
});

describe("meaning_choice length-balanced distractors", () => {
  it("prefers distractors close in English length to a long target without duplicates", () => {
    const target = makeLexeme(
      "target",
      "where is the nearest pharmacy around here",
      "وين أقرب صيدلية"
    );
    const pool: LexemeRow[] = [
      target,
      makeLexeme("long-1", "how much does a taxi to the airport cost", "قديش التاكسي للمطار"),
      makeLexeme("long-2", "can you please repeat that a bit slower", "ممكن تعيدها شوي شوي"),
      makeLexeme("long-3", "I would like to book a table for tonight", "بدي احجز طاولة الليلة"),
      makeLexeme("short-1", "yes", "ايه"),
      makeLexeme("short-2", "no", "لا"),
      makeLexeme("short-3", "ok", "ماشي"),
      makeLexeme("short-4", "hi", "مرحبا"),
      makeLexeme("short-5", "tea", "شاي"),
      makeLexeme("short-6", "bye", "باي"),
    ];

    for (let run = 0; run < 20; run += 1) {
      const exercise = buildLexemeExercise({
        item: target,
        pool,
        dialectId: "shami",
        harakatStage: 0,
        harakatMode: "full",
        forceKind: "meaning_choice",
        index: run,
      });

      const options = exercise.options ?? [];
      expect(options).toHaveLength(4);
      const uniqueLabels = new Set(options.map((o) => o.label));
      expect(uniqueLabels.size).toBe(4);

      const distractors = options.filter((o) => !o.isCorrect);
      expect(distractors).toHaveLength(3);
      for (const d of distractors) {
        expect(d.label.length).toBeGreaterThanOrEqual(30);
      }
    }
  });

  it("falls back cleanly to other lengths when not enough close-length distractors exist", () => {
    const target = makeLexeme(
      "target",
      "where is the nearest pharmacy around here",
      "وين أقرب صيدلية"
    );
    const pool: LexemeRow[] = [
      target,
      makeLexeme("long-1", "how much does a taxi to the airport cost", "قديش التاكسي للمطار"),
      makeLexeme("short-1", "yes", "ايه"),
      makeLexeme("short-2", "no", "لا"),
      makeLexeme("short-3", "coffee", "قهوة"),
    ];

    const exercise = buildLexemeExercise({
      item: target,
      pool,
      dialectId: "shami",
      harakatStage: 0,
      harakatMode: "full",
      forceKind: "meaning_choice",
      index: 0,
    });

    const options = exercise.options ?? [];
    expect(options).toHaveLength(4);
    expect(options.some((o) => o.label.includes("taxi to the airport"))).toBe(true);
  });
});
