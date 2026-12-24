import { describe, expect, it } from "vitest";
import {
  computeAdaptivePriority,
  computeUnitUnlockMap,
  getStagePassThreshold,
  isTrueMastered,
} from "@/lib/engine/adaptive-policy";
import { buildFreeTranslateExercise, buildGuidedZeroStage1Sequence, buildLexemeExercise } from "@/lib/engine/exercise-generator";
import type { LexemeRow } from "@/lib/engine/types";

describe("Adaptive reinforcement & spiral mastery policy", () => {
  it("enforces strict mastery gates instead of 60% guessing", () => {
    expect(getStagePassThreshold(1, "lesson")).toBe(75);
    expect(getStagePassThreshold(2, "lesson")).toBe(80);
    expect(getStagePassThreshold(4, "lesson")).toBe(85);
    expect(getStagePassThreshold(1, "placement")).toBe(85);
  });

  it("ranks lapsed/error-tag/missing-track items above strong items", () => {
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

    const weakScore = computeAdaptivePriority({
      item: { id: "b", pos: "verb", grammarTag: "negation_sh_drop", a1Tier: 1, frequencyRank: 20 },
      cards: [
        { lexemeId: "b", skill: "recognition", stability: 1, lapses: 2, reps: 3, lastReviewAt: new Date(now.getTime() - 4 * 86400000), harakatStage: 0, totalCorrect: 1, totalWrong: 3 },
      ],
      activeErrorTags: new Set(["negation_sh_drop", "prefix_verb"]),
      avgLatencyMs: 6500,
      now,
    });

    expect(weakScore).toBeGreaterThan(strongScore + 5);
  });

  it("requires all 3 tracks for true mastery", () => {
    const partial = [
      { lexemeId: "x", skill: "recognition", stability: 10, lapses: 0, reps: 4, lastReviewAt: new Date(), harakatStage: 2, totalCorrect: 4, totalWrong: 0 },
      { lexemeId: "x", skill: "production", stability: 8, lapses: 0, reps: 3, lastReviewAt: new Date(), harakatStage: 2, totalCorrect: 3, totalWrong: 0 },
    ];
    expect(isTrueMastered(partial)).toBe(false);
    expect(
      isTrueMastered([
        ...partial,
        { lexemeId: "x", skill: "reading_plain", stability: 6, lapses: 0, reps: 2, lastReviewAt: new Date(), harakatStage: 2, totalCorrect: 2, totalWrong: 0 },
      ])
    ).toBe(true);
  });

  it("unlocks units sequentially unless previous reached >=70% or tested out", () => {
    const map = computeUnitUnlockMap([
      { id: "u1", unitNumber: 1, progressPct: 50, testedOutCount: 0, skillCount: 4 },
      { id: "u2", unitNumber: 2, progressPct: 0, testedOutCount: 0, skillCount: 4 },
      { id: "u3", unitNumber: 3, progressPct: 0, testedOutCount: 0, skillCount: 4 },
    ]);
    expect(map.get("u1")).toBe(true);
    expect(map.get("u2")).toBe(false);

    const map2 = computeUnitUnlockMap([
      { id: "u1", unitNumber: 1, progressPct: 75, testedOutCount: 0, skillCount: 4 },
      { id: "u2", unitNumber: 2, progressPct: 0, testedOutCount: 4, skillCount: 4 },
      { id: "u3", unitNumber: 3, progressPct: 0, testedOutCount: 0, skillCount: 4 },
    ]);
    expect(map2.get("u2")).toBe(true);
    expect(map2.get("u3")).toBe(true);
  });

  it("never cold-quizzes an unseen word in Stage 1 (teaches before checking)", () => {
    const mkLex = (i: number): LexemeRow => ({
      id: `l${i}`,
      dialectId: "shami",
      unitId: "shami-u01",
      skillId: "shami-u01-s1",
      kind: "word",
      arabicVoweled: `كَلِمَة${i}`,
      arabicPlain: `كلمة${i}`,
      translit: [`kalime${i}`],
      translationEn: `word ${i}`,
      translationDe: `Wort ${i}`,
      pos: "word",
      root: null,
      gender: null,
      register: "spoken",
      regionNote: null,
      grammarTag: null,
      exampleAr: null,
      examplePlain: null,
      exampleTr: null,
      exampleEn: null,
      notes: null,
      frequencyRank: i,
      a1Tier: 1,
      source: "speaq",
      nateqKey: null,
    });
    const items = [1, 2, 3, 4, 5, 6].map(mkLex);
    const seq = buildGuidedZeroStage1Sequence({
      items,
      pool: items,
      dialectId: "shami",
      alreadySeenIds: new Set(["l1"]), // l1 already seen -> skipped from teach!
      harakatMode: "adaptive",
    });

    const firstIndex = (id: string, fn: (k: string) => boolean) =>
      seq.findIndex((e) => e.lexemeId === id && fn(e.kind));

    // Unseen l2..l6 MUST appear as teach_card strictly before any quiz check
    for (const id of ["l2", "l3", "l4", "l5", "l6"]) {
      const tIdx = firstIndex(id, (k) => k === "teach_card");
      const qIdx = firstIndex(id, (k) => k !== "teach_card");
      expect(tIdx).toBeGreaterThanOrEqual(0);
      expect(qIdx).toBeGreaterThan(tIdx);
    }
    // Already-seen l1 skips redundant teach_card
    expect(firstIndex("l1", (k) => k === "teach_card")).toBe(-1);
  });

  it("scopes option IDs per exercise and deduplicates distractors across meaning/arabic/cloze", () => {
    const mkLex = (i: number, ar: string, en: string): LexemeRow => ({
      id: `dup-${i}`,
      dialectId: "algerian",
      unitId: "algerian-u01",
      skillId: "algerian-u01-s1",
      kind: "word",
      arabicVoweled: ar,
      arabicPlain: ar,
      translit: [`tr${i}`],
      translationEn: en,
      translationDe: null,
      pos: "adj",
      root: null,
      gender: null,
      register: "spoken",
      regionNote: null,
      grammarTag: null,
      exampleAr: "صافي راني رايح تبقى على خير",
      examplePlain: "صافي راني رايح تبقى على خير",
      exampleTr: "safi rani raye7 teb9a 3la khir",
      exampleEn: "Alright I'm heading out, take care!",
      notes: null,
      frequencyRank: i,
      a1Tier: 1,
      source: "speaq",
      nateqKey: null,
    });
    const pool = [
      mkLex(1, "تبقى", "stay / take care"),
      mkLex(2, "عافاك", "please"),
      mkLex(3, "عافاك", "please"), // intentional duplicate Arabic & EN
      mkLex(4, "كلا", "no"),
      mkLex(5, "بلا", "without"),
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
    const a = buildLexemeExercise({
      item: pool[0]!,
      pool,
      dialectId: "algerian",
      stageNumber: 4,
      harakatStage: 2,
      harakatMode: "adaptive",
      forceKind: "arabic_choice",
      index: 2,
    });

    const mIds = new Set((m.options ?? []).map((o) => o.id));
    const cIds = new Set((c.options ?? []).map((o) => o.id));
    const aIds = new Set((a.options ?? []).map((o) => o.id));
    expect(mIds.size).toBe((m.options ?? []).length);
    expect(cIds.size).toBe((c.options ?? []).length);
    expect(aIds.size).toBe((a.options ?? []).length);
    for (const id of mIds) {
      expect(cIds.has(id)).toBe(false);
      expect(aIds.has(id)).toBe(false);
    }
    const clozeArs = (c.options ?? []).map((o) => o.arabicPlain);
    expect(new Set(clozeArs).size).toBe(clozeArs.length);
  });

  it("keeps Stage 5 grounded in Unit 1–3 and never leaks single-word DE hints onto sentences", () => {
    const item: LexemeRow = {
      id: "alg-labas",
      dialectId: "algerian",
      unitId: "algerian-u01",
      skillId: "algerian-u01-s1",
      kind: "word",
      arabicVoweled: "لَابَاس",
      arabicPlain: "لاباس",
      translit: ["labas"],
      translationEn: "well / in good shape",
      translationDe: "gut / wohlauf",
      pos: "adj",
      root: null,
      gender: null,
      register: "spoken",
      regionNote: null,
      grammarTag: null,
      exampleAr: "كُلّ وَاحَد فِي الدَّار رَاهُو لَابَاس اليُوم",
      examplePlain: "كل واحد في الدار راهو لاباس اليوم",
      exampleTr: "kull wa7ed fi d-dar rahu labas l-youm",
      exampleEn: "Everyone at home is well today.",
      notes: null,
      frequencyRank: 1,
      a1Tier: 1,
      source: "speaq",
      nateqKey: null,
    };

    const early = buildFreeTranslateExercise({ item, dialectId: "algerian", index: 0, unitNumber: 1 });
    expect(early.promptEn).toBe("well / in good shape");
    expect(early.promptDe).toBe("gut / wohlauf");
    expect(early.harakatStage).toBe(0);

    const later = buildFreeTranslateExercise({ item, dialectId: "algerian", index: 0, unitNumber: 5 });
    expect(later.promptEn).toBe("Everyone at home is well today.");
    expect(later.promptDe).toBeUndefined();
    expect(later.grammarNote).toContain("well / in good shape");
  });
});
