import { describe, expect, it } from "vitest";
import {
  computeAdaptivePriority,
  computeAxisReadiness,
  computeUnitUnlockMap,
  getLexemeTrackStatus,
  getStagePassThreshold,
  isTrueMastered,
} from "@/lib/engine/adaptive-policy";
import {
  allowedVerbTensesForUnit,
  buildFreeTranslateExercise,
  buildGuidedZeroStage1Sequence,
  buildLexemeExercise,
} from "@/lib/engine/exercise-generator";
import type { LexemeRow } from "@/lib/engine/types";

const mkLex = (i: number, overrides: Partial<LexemeRow> = {}): LexemeRow => ({
  id: `l${i}`,
  dialectId: "shami",
  unitId: "shami-u01",
  skillId: "shami-u01-s1",
  kind: "word",
  arabicVoweled: `كَلِمَة${i}`,
  arabicPlain: `كلمة${i}`,
  translit: [`kalime${i}`],
  translationEn: `word ${i}`,
  translationDe: null,
  pos: "noun",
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
  frequencyRank: i,
  a1Tier: 1,
  source: "speaq",
  nateqKey: null,
  ...overrides,
});

describe("Adaptive reinforcement & zero-to-A1 mastery policy", () => {
  it("enforces strict mastery gates instead of 60% guessing", () => {
    expect(getStagePassThreshold(1, "lesson")).toBe(75);
    expect(getStagePassThreshold(2, "lesson")).toBe(80);
    expect(getStagePassThreshold(4, "lesson")).toBe(85);
    expect(getStagePassThreshold(1, "placement")).toBe(85);
  });

  it("bridges curriculum grammarTags to diagnostic ErrorTags in adaptive priority", () => {
    const now = new Date("2026-12-24T12:00:00Z");
    const strongScore = computeAdaptivePriority({
      item: { id: "a", pos: "word", a1Tier: 1, frequencyRank: 20 },
      cards: [
        { lexemeId: "a", skill: "recognition", stability: 20, lapses: 0, reps: 5, lastReviewAt: now, harakatStage: 2, totalCorrect: 5, totalWrong: 0 },
        { lexemeId: "a", skill: "production", stability: 15, lapses: 0, reps: 4, lastReviewAt: now, harakatStage: 2, totalCorrect: 4, totalWrong: 0 },
        { lexemeId: "a", skill: "reading_plain", stability: 12, lapses: 0, reps: 3, lastReviewAt: now, harakatStage: 2, totalCorrect: 3, totalWrong: 0 },
      ],
      activeErrorTags: new Set(),
      now,
    });

    const mappedTagScore = computeAdaptivePriority({
      item: { id: "b", pos: "verb", grammarTag: "negation_mash", a1Tier: 1, frequencyRank: 20 },
      cards: [
        { lexemeId: "b", skill: "recognition", stability: 1, lapses: 2, reps: 3, lastReviewAt: new Date(now.getTime() - 4 * 86400000), harakatStage: 0, totalCorrect: 1, totalWrong: 3 },
      ],
      activeErrorTags: new Set(["negation_sh_drop", "prefix_verb"]),
      avgLatencyMs: 6500,
      now,
    });

    expect(mappedTagScore).toBeGreaterThan(strongScore + 5);
  });

  it("tracks all 4 FSRS skills via getLexemeTrackStatus and keeps listening opt-in for isTrueMastered", () => {
    const now = new Date("2026-12-24T12:00:00Z");
    const coreTwo = [
      { lexemeId: "x", skill: "recognition", stability: 10, lapses: 0, reps: 4, lastReviewAt: now, harakatStage: 2, totalCorrect: 4, totalWrong: 0 },
      { lexemeId: "x", skill: "production", stability: 8, lapses: 0, reps: 3, lastReviewAt: now, harakatStage: 2, totalCorrect: 3, totalWrong: 0 },
    ];
    expect(isTrueMastered(coreTwo)).toBe(false);
    expect(getLexemeTrackStatus(coreTwo)).toEqual({
      recognition: true,
      production: true,
      reading_plain: false,
      listening: false,
      coreThreeMastered: false,
      fullFourMastered: false,
      avgStability: 9,
    });

    const coreThree = [
      ...coreTwo,
      { lexemeId: "x", skill: "reading_plain", stability: 6, lapses: 0, reps: 2, lastReviewAt: now, harakatStage: 2, totalCorrect: 2, totalWrong: 0 },
    ];
    expect(isTrueMastered(coreThree)).toBe(true);
    expect(isTrueMastered(coreThree, { requireListening: true })).toBe(false);
    expect(getLexemeTrackStatus(coreThree).fullFourMastered).toBe(false);

    const allFour = [
      ...coreThree,
      { lexemeId: "x", skill: "listening", stability: 5, lapses: 0, reps: 2, lastReviewAt: now, harakatStage: 1, totalCorrect: 2, totalWrong: 0 },
    ];
    expect(isTrueMastered(allFour, { requireListening: true })).toBe(true);
    expect(getLexemeTrackStatus(allFour)).toEqual({
      recognition: true,
      production: true,
      reading_plain: true,
      listening: true,
      coreThreeMastered: true,
      fullFourMastered: true,
      avgStability: 7.25,
    });

    // Missing listening adds 0.45 gentle bonus, while missing one core track adds 0.65
    const missingListening = computeAdaptivePriority({
      item: { id: "x", pos: "noun", a1Tier: 1, frequencyRank: 10 },
      cards: coreThree,
      activeErrorTags: new Set(),
      now,
    });
    const hasAllFour = computeAdaptivePriority({
      item: { id: "x", pos: "noun", a1Tier: 1, frequencyRank: 10 },
      cards: allFour,
      activeErrorTags: new Set(),
      now,
    });
    expect(missingListening - hasAllFour).toBeCloseTo(0.45, 2);
  });

  it("computes normalized 0..100 readiness across all 5 axes", () => {
    const now = new Date("2026-12-24T12:00:00Z");
    expect(computeAxisReadiness({ cards: [], now })).toEqual({
      listening: 0,
      reading: 0,
      recall: 0,
      grammar: 0,
      speaking: 0,
    });

    const readiness = computeAxisReadiness({
      cards: [
        { lexemeId: "a", skill: "recognition", stability: 7, lapses: 0, reps: 4, lastReviewAt: now, harakatStage: 2, totalCorrect: 4, totalWrong: 0 },
        { lexemeId: "a", skill: "production", stability: 7, lapses: 0, reps: 3, lastReviewAt: now, harakatStage: 2, totalCorrect: 3, totalWrong: 0 },
        { lexemeId: "a", skill: "reading_plain", stability: 7, lapses: 0, reps: 3, lastReviewAt: now, harakatStage: 2, totalCorrect: 3, totalWrong: 0 },
        { lexemeId: "a", skill: "listening", stability: 3.5, lapses: 0, reps: 2, lastReviewAt: now, harakatStage: 1, totalCorrect: 2, totalWrong: 0 },
      ],
      passagesCompleted: 2,
      passagesTotal: 4,
      grammarAccuracyPct: 80,
      morphologyCompleted: 5,
      morphologyTotal: 10,
      activeErrorCount: 1,
      curedErrorCount: 3,
      voiceSessionsCount: 3,
      avgFluencyScore: 70,
      avgPurityScore: 80,
      avgVocabReuseScore: 90,
      now,
    });

    expect(readiness.listening).toBe(77);
    expect(readiness.reading).toBe(83);
    expect(readiness.recall).toBe(100);
    expect(readiness.grammar).toBe(70);
    expect(readiness.speaking).toBe(80);
  });

  it("unlocks units sequentially starting from Unit 0", () => {
    const map = computeUnitUnlockMap([
      { id: "u0", unitNumber: 0, progressPct: 50, testedOutCount: 0, skillCount: 5 },
      { id: "u1", unitNumber: 1, progressPct: 0, testedOutCount: 0, skillCount: 4 },
      { id: "u2", unitNumber: 2, progressPct: 0, testedOutCount: 0, skillCount: 4 },
    ]);
    expect(map.get("u0")).toBe(true);
    expect(map.get("u1")).toBe(false);

    const map2 = computeUnitUnlockMap([
      { id: "u0", unitNumber: 0, progressPct: 75, testedOutCount: 0, skillCount: 5 },
      { id: "u1", unitNumber: 1, progressPct: 0, testedOutCount: 4, skillCount: 4 },
      { id: "u2", unitNumber: 2, progressPct: 0, testedOutCount: 0, skillCount: 4 },
    ]);
    expect(map2.get("u1")).toBe(true);
    expect(map2.get("u2")).toBe(true);
  });

  it("never drops items in Stage 1 and splits oversized skills into calm micro-waves", () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => mkLex(i));

    // Wave 1: 0 introduced -> teaches items 1..5, marks completesSkillStage1 = false
    const wave1 = buildGuidedZeroStage1Sequence({
      items,
      pool: items,
      dialectId: "shami",
      alreadySeenIds: new Set(),
      harakatMode: "adaptive",
      unitNumber: 1,
      waveSize: 5,
    });
    expect(wave1.waveInfo.batch).toBe(1);
    expect(wave1.waveInfo.totalBatches).toBe(2);
    expect(wave1.waveInfo.introducedCount).toBe(5);
    expect(wave1.waveInfo.completesSkillStage1).toBe(false);

    // Every single item in wave 1 gets teach -> meaning_choice -> arabic_choice in order!
    for (const id of ["l1", "l2", "l3", "l4", "l5"]) {
      const tIdx = wave1.exercises.findIndex((e) => e.lexemeId === id && e.kind === "teach_card");
      const mIdx = wave1.exercises.findIndex((e) => e.lexemeId === id && e.kind === "meaning_choice");
      const aIdx = wave1.exercises.findIndex((e) => e.lexemeId === id && e.kind === "arabic_choice");
      expect(tIdx).toBeGreaterThanOrEqual(0);
      expect(mIdx).toBeGreaterThan(tIdx);
      expect(aIdx).toBeGreaterThan(mIdx);
    }

    // Wave 2: 5 already introduced -> teaches remaining 6..9 and completes Stage 1!
    const wave2 = buildGuidedZeroStage1Sequence({
      items,
      pool: items,
      dialectId: "shami",
      alreadySeenIds: new Set(["l1", "l2", "l3", "l4", "l5"]),
      harakatMode: "adaptive",
      unitNumber: 1,
      waveSize: 5,
    });
    expect(wave2.waveInfo.batch).toBe(2);
    expect(wave2.waveInfo.introducedCount).toBe(9);
    expect(wave2.waveInfo.completesSkillStage1).toBe(true);
    for (const id of ["l6", "l7", "l8", "l9"]) {
      expect(wave2.exercises.some((e) => e.lexemeId === id && e.kind === "teach_card")).toBe(true);
    }
  });

  it("gates verb tenses strictly by unit number", () => {
    expect(allowedVerbTensesForUnit(1)).toEqual(["present"]);
    expect(allowedVerbTensesForUnit(3)).toEqual(["present", "negatedPresent"]);
    expect(allowedVerbTensesForUnit(10)).toContain("past");
    expect(allowedVerbTensesForUnit(10)).not.toContain("imperative");
    expect(allowedVerbTensesForUnit(11)).toContain("imperative");
  });

  it("scopes option IDs per exercise, removes POS spoilers, and fixes cloze target metadata", () => {
    const pool = [
      mkLex(1, {
        dialectId: "algerian",
        arabicVoweled: "تَبْقَى",
        arabicPlain: "تبقى",
        translit: ["teb9a"],
        translationEn: "stay / take care",
        pos: "verb",
        exampleAr: "صَافِي رَانِي رَايَح تَبْقَى عَلَى خِير",
        examplePlain: "صافي راني رايح تبقى على خير",
        exampleTr: "safi rani raye7 teb9a 3la khir",
        exampleEn: "Alright I'm heading out, take care!",
      }),
      mkLex(2, { dialectId: "algerian", arabicVoweled: "عَافَاك", arabicPlain: "عافاك", translationEn: "please", pos: "verb" }),
      mkLex(3, { dialectId: "algerian", arabicVoweled: "عَافَاك", arabicPlain: "عافاك", translationEn: "please", pos: "verb" }),
      mkLex(4, { dialectId: "algerian", arabicVoweled: "لَا لَا", arabicPlain: "لا لا", translationEn: "no", pos: "verb" }),
      mkLex(5, { dialectId: "algerian", arabicVoweled: "بْلَا", arabicPlain: "بلا", translationEn: "without", pos: "verb" }),
    ];

    const m = buildLexemeExercise({
      item: pool[0]!,
      pool,
      dialectId: "algerian",
      stageNumber: 4,
      harakatStage: 2,
      harakatMode: "adaptive",
      forceKind: "meaning_choice",
      index: 0,
    });
    const c = buildLexemeExercise({
      item: pool[0]!,
      pool,
      dialectId: "algerian",
      stageNumber: 4,
      harakatStage: 2,
      harakatMode: "adaptive",
      forceKind: "cloze",
      index: 1,
    });

    // No raw POS tag spoilers on meaning_choice!
    expect((m.options ?? []).every((o) => o.sublabel === undefined)).toBe(true);
    // Cloze always carries full voweled sentence for "vowels" peek!
    expect(c.promptArabicFull).toBe(pool[0]!.exampleAr);
    expect(c.expectedPlain).toBe("تبقى");
    expect(c.expectedTranslit).toEqual(["teb9a"]);
    const clozeArs = (c.options ?? []).map((o) => o.arabicPlain);
    expect(new Set(clozeArs).size).toBe(clozeArs.length);
  });

  it("keeps Stage 5 strictly grounded in Units 0–3 and caps sentence length to <=6 words", () => {
    const shortExItem = mkLex(1, {
      dialectId: "algerian",
      arabicVoweled: "لَابَاس",
      arabicPlain: "لاباس",
      translit: ["labas"],
      translationEn: "well / in good shape",
      exampleAr: "كُلّ وَاحَد فِي الدَّار لَابَاس",
      examplePlain: "كل واحد في الدار لاباس",
      exampleTr: "kull wa7ed fi d-dar labas",
      exampleEn: "Everyone at home is well.",
    });
    const longExItem = mkLex(2, {
      ...shortExItem,
      id: "alg-long",
      exampleAr: "كُلّ وَاحَد فِي الدَّار رَاهُو لَابَاس اليُوم",
      examplePlain: "كل واحد في الدار راهو لاباس اليوم",
    });

    const early = buildFreeTranslateExercise({ item: shortExItem, dialectId: "algerian", index: 0, unitNumber: 1 });
    expect(early.promptEn).toBe("well / in good shape");
    expect(early.harakatStage).toBe(0);

    const later = buildFreeTranslateExercise({ item: shortExItem, dialectId: "algerian", index: 0, unitNumber: 5 });
    expect(later.promptEn).toBe("Everyone at home is well.");
    expect(later.grammarNote).toContain("well / in good shape");

    const tooLong = buildFreeTranslateExercise({ item: longExItem, dialectId: "algerian", index: 0, unitNumber: 5 });
    expect(tooLong.promptEn).toBe("well / in good shape");
  });
});
