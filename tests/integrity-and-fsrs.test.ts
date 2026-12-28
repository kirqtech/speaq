import { describe, expect, it } from "vitest";
import {
  classifyAnswerError,
  damerauLevenshtein,
} from "@/lib/arabic/diagnostics";
import {
  computeLeechStatus,
  computeLexemeReinforcement,
  evaluatePlacementSkillResults,
  getLexemeTrackStatus,
  isLeechCard,
  isTrueMastered,
  prioritizeReviewCards,
  type FsrsSnapshot,
  type LexemeReinforcement,
} from "@/lib/engine/adaptive-policy";
import { gradeDeterministicAnswer } from "@/lib/engine/grading";
import {
  estimateRetrievability,
  extractHintLevelFromLog,
  extractSessionIdFromLog,
  FSRS6_DECAY,
  FSRS6_FACTOR,
  getFsrsScheduler,
  isRetryLog,
  Rating,
  scheduleFsrsReview,
} from "@/lib/fsrs/scheduler";

const day = (offsetDays: number) =>
  new Date(new Date("2026-12-01T10:00:00Z").getTime() + offsetDays * 86_400_000);

describe("FSRS-6 tuning & metadata helpers", () => {
  it("enables enableFuzz and caps maximumInterval at 180", async () => {
    const scheduler = await getFsrsScheduler();
    const config = scheduler.config as unknown as {
      enableFuzz?: boolean;
      maximumInterval?: number;
    };
    expect(config.enableFuzz).toBe(true);
    expect(config.maximumInterval).toBe(180);

    // Even after many consecutive Easy reviews, scheduledDays must stay <= 180
    let rawCard: Record<string, unknown> | null = null;
    let now = new Date("2026-01-01T09:00:00Z");
    let maxScheduled = 0;
    for (let i = 0; i < 12; i += 1) {
      const res = await scheduleFsrsReview({
        existingRawCard: rawCard,
        grade: Rating.Easy,
        now,
      });
      maxScheduled = Math.max(maxScheduled, res.scheduledDays);
      expect(res.scheduledDays).toBeLessThanOrEqual(180);
      rawCard = res.rawCard;
      now = new Date(res.dueAt.getTime() + 60_000);
    }
    expect(maxScheduled).toBeGreaterThan(0);
  });

  it("uses FSRS-6 w20 = 0.1542 decay curve for estimateRetrievability", () => {
    expect(FSRS6_DECAY).toBeCloseTo(0.1542, 6);
    expect(FSRS6_FACTOR).toBeCloseTo(Math.pow(0.9, -1 / 0.1542) - 1, 6);

    const last = day(0);
    // At t = stability, retrievability MUST equal 0.90 exactly
    const rAtStability = estimateRetrievability({
      stability: 10,
      lastReviewAt: last,
      now: day(10),
    });
    expect(rAtStability).toBeCloseTo(0.9, 6);

    // At t = 2 * stability, FSRS-6 (w20=0.1542) decays slower than old FSRS-4.5 (-0.5)
    const rAt2x = estimateRetrievability({
      stability: 10,
      lastReviewAt: last,
      now: day(20),
    });
    const oldRAt2x = Math.pow(1 + (19 / 81) * 2, -0.5);
    expect(rAt2x).toBeGreaterThan(oldRAt2x);
    expect(rAt2x).toBeCloseTo(Math.pow(1 + FSRS6_FACTOR * 2, -0.1542), 6);
  });

  it("unifies legacy usedHint fallback to 2 and extracts sessionId / isRetry", () => {
    expect(extractHintLevelFromLog({ usedHint: true })).toBe(2);
    expect(extractHintLevelFromLog({ usedHint: false })).toBe(0);
    expect(extractHintLevelFromLog({ usedHint: true, hintLevelUsed: 1 })).toBe(1);
    expect(extractSessionIdFromLog({ sessionId: "abc-123" })).toBe("abc-123");
    expect(extractSessionIdFromLog({})).toBeNull();
    expect(isRetryLog({ isRetry: true })).toBe(true);
    expect(isRetryLog({ isRetry: false })).toBe(false);
    expect(isRetryLog(null)).toBe(false);
  });
});

describe("leech detection, track mastery & balanced review prioritization", () => {
  it("flags leeches by high lapses (>= 4) or recent misses (>= 3)", () => {
    expect(isLeechCard({ lapses: 4 })).toBe(true);
    expect(computeLeechStatus({ card: { lapses: 4 } }).reason).toBe("high_lapses");
    expect(isLeechCard({ lapses: 2 })).toBe(false);

    const recentLogs = [
      { wasCorrect: false },
      { wasCorrect: true },
      { wasCorrect: false },
      { wasCorrect: false },
      { wasCorrect: true },
    ];
    expect(isLeechCard({ lapses: 1 }, recentLogs)).toBe(true);
    expect(computeLeechStatus({ card: { lapses: 1 }, recentLogs }).reason).toBe("recent_misses");
  });

  it("supports allFourMastered and ltrMastered in getLexemeTrackStatus / isTrueMastered", () => {
    const now = day(10);
    const ltrCards: FsrsSnapshot[] = [
      { lexemeId: "de1", skill: "recognition", stability: 7, lapses: 0, reps: 3, lastReviewAt: now, harakatStage: 0, totalCorrect: 3, totalWrong: 0 },
      { lexemeId: "de1", skill: "production", stability: 6, lapses: 0, reps: 2, lastReviewAt: now, harakatStage: 0, totalCorrect: 2, totalWrong: 0 },
    ];
    const ltrStatus = getLexemeTrackStatus(ltrCards);
    expect(ltrStatus.ltrMastered).toBe(true);
    expect(ltrStatus.coreThreeMastered).toBe(false);
    expect(ltrStatus.allFourMastered).toBe(false);
    expect(isTrueMastered(ltrCards)).toBe(false);
    expect(isTrueMastered(ltrCards, { requireReadingPlain: false })).toBe(true);

    const allFourCards: FsrsSnapshot[] = [
      ...ltrCards,
      { lexemeId: "ar1", skill: "reading_plain", stability: 6, lapses: 0, reps: 2, lastReviewAt: now, harakatStage: 2, totalCorrect: 2, totalWrong: 0 },
      { lexemeId: "ar1", skill: "listening", stability: 6, lapses: 0, reps: 2, lastReviewAt: now, harakatStage: 2, totalCorrect: 2, totalWrong: 0 },
    ];
    const fullStatus = getLexemeTrackStatus(allFourCards);
    expect(fullStatus.coreThreeMastered).toBe(true);
    expect(fullStatus.allFourMastered).toBe(true);
    expect(isTrueMastered(allFourCards, { requireListening: true })).toBe(true);
  });

  it("prevents long-overdue solid words from permanently starving behind recent fragile words", () => {
    const fragile = computeLexemeReinforcement([
      { lexemeId: "w-fragile", wasCorrect: true, hintLevelUsed: 2, createdAt: day(18) },
      { lexemeId: "w-fragile", wasCorrect: false, hintLevelUsed: 3, createdAt: day(19) },
      { lexemeId: "w-fragile", wasCorrect: true, hintLevelUsed: 2, createdAt: day(20) },
    ]);
    const solid = computeLexemeReinforcement([
      { lexemeId: "w-solid-stale", wasCorrect: true, hintLevelUsed: 0, createdAt: day(0) },
      { lexemeId: "w-solid-stale", wasCorrect: true, hintLevelUsed: 0, createdAt: day(2) },
      { lexemeId: "w-solid-stale", wasCorrect: true, hintLevelUsed: 0, createdAt: day(5) },
    ]);

    const map = new Map<string, LexemeReinforcement>([
      ["w-fragile", fragile],
      ["w-solid-stale", solid],
    ]);

    // 14+ days overdue solid card bubbles ahead of a freshly due fragile card
    const ordered = prioritizeReviewCards(
      [
        { lexemeId: "w-fragile", dueAt: day(20) },
        { lexemeId: "w-solid-stale", dueAt: day(5) },
      ],
      map,
      { now: day(20) }
    );
    expect(ordered.map((c) => c.lexemeId)).toEqual(["w-solid-stale", "w-fragile"]);
  });
});

describe("diagnostics & grading integrity", () => {
  it("handles |-joined morpheme strings for morphology_snap / clitic_surgery", () => {
    const diag = classifyAnswerError({
      dialectId: "algerian",
      userAnswer: "ما|عند-|ي",
      expectedArabic: "مَا|عَنْد-|-ي|ش",
      expectedTranslit: "ma 3andish",
      scriptMode: "tiles",
    });
    expect(diag.tag).toBe("negation_sh_drop");
  });

  it("does NOT misclassify 1st vs 2nd person (-ي vs -ك) as gender_flip", () => {
    const diag = classifyAnswerError({
      dialectId: "shami",
      userAnswer: "بيتك",
      expectedArabic: "بيتي",
      expectedTranslit: "bayti",
      scriptMode: "arabic",
    });
    expect(diag.tag).not.toBe("gender_flip");
  });

  it("computes Damerau-Levenshtein distance and emits friendly typo title", () => {
    expect(damerauLevenshtein("marhaba", "marhbaa")).toBe(1);
    const diag = classifyAnswerError({
      dialectId: "shami",
      userAnswer: "marhaka",
      expectedArabic: "مَرْحَبَا",
      expectedTranslit: "marhaba",
      scriptMode: "latin",
    });
    expect(diag.title).toContain("Close — just 1 character off!");
  });

  it("preserves errorTagTarget for morphology_snap misses", () => {
    const res = gradeDeterministicAnswer({
      dialectId: "algerian",
      exerciseKind: "morphology_snap",
      userInput: "ما|نحب",
      expectedArabic: "مَا نْحِبّش",
      expectedTranslit: ["ma n7ebbsh"],
      expectedTileOrder: ["ما", "نحب", "ش"],
      errorTagTarget: "negation_sh_drop",
    });
    expect(res.wasCorrect).toBe(false);
    expect(res.diagnosis?.tag).toBe("negation_sh_drop");
  });
});

describe("evaluatePlacementSkillResults hint filtering", () => {
  it("ignores attempts with hintLevelUsed >= 2 during placement evaluation", () => {
    const result = evaluatePlacementSkillResults({
      unitSkills: [{ id: "s1", stageCount: 4 }],
      attempts: [
        { skillId: "s1", lexemeId: "l1", wasCorrect: true, hintLevelUsed: 0 },
        { skillId: "s1", lexemeId: "l2", wasCorrect: true, hintLevelUsed: 2 },
        { skillId: "s1", lexemeId: "l3", wasCorrect: true, hintLevelUsed: 3 },
      ],
      minItemsPerSkill: 2,
    });
    // Only 1 clean attempt remains, so skill is not passed (low_coverage)
    expect(result.overallPassed).toBe(false);
    expect(result.passedSkillIds).toEqual([]);
    expect(result.skillOutcomes[0]?.testedCount).toBe(1);
    expect(result.skillOutcomes[0]?.reason).toBe("low_coverage");
    expect(result.correctLexemeIds).toEqual(["l1"]);
  });
});
