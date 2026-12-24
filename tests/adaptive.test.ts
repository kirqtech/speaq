import { describe, expect, it } from "vitest";
import {
  computeAdaptivePriority,
  computeUnitUnlockMap,
  getStagePassThreshold,
  isTrueMastered,
} from "@/lib/engine/adaptive-policy";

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
});
