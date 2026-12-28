import { describe, expect, it } from "vitest";
import {
  computeAdaptivePriority,
  computeLexemeReinforcement,
  isTrueMastered,
  prioritizeReviewCards,
  type FsrsSnapshot,
  type LexemeReinforcement,
  type ReviewLogSnapshot,
} from "@/lib/engine/adaptive-policy";
import {
  computeEffectiveFsrsRating,
  extractHintLevelFromLog,
  Rating,
} from "@/lib/fsrs/scheduler";

const day = (offsetDays: number) =>
  new Date(new Date("2026-12-01T10:00:00Z").getTime() + offsetDays * 86_400_000);

describe("hint-level extraction & FSRS rating downgrades", () => {
  it("extracts hintLevelUsed safely from fsrsLog JSONB", () => {
    expect(extractHintLevelFromLog(null)).toBe(0);
    expect(extractHintLevelFromLog({})).toBe(0);
    expect(extractHintLevelFromLog({ hintLevelUsed: 0 })).toBe(0);
    expect(extractHintLevelFromLog({ hintLevelUsed: 1 })).toBe(1);
    expect(extractHintLevelFromLog({ hintLevelUsed: 2 })).toBe(2);
    expect(extractHintLevelFromLog({ hintLevelUsed: 3 })).toBe(3);
    expect(extractHintLevelFromLog({ hintLevelUsed: 9 })).toBe(3);
    expect(extractHintLevelFromLog({ hintLevelUsed: -2 })).toBe(0);
    expect(extractHintLevelFromLog({ hintLevelUsed: "2" })).toBe(0);
  });

  it("downgrades ratings strictly based on hint level 0 vs 1 vs 2 vs 3", () => {
    // Clean fast recall with sufficient spaced exposure earns Easy
    expect(
      computeEffectiveFsrsRating({
        wasCorrect: true,
        hintLevel: 0,
        responseMs: 1200,
        isRecognitionMc: false,
        reps: 3,
        distinctDays: 2,
      })
    ).toBe(Rating.Easy);

    // Nudge (level 1) downgrades Easy -> Good when recent hint rate is low
    expect(
      computeEffectiveFsrsRating({
        wasCorrect: true,
        hintLevel: 1,
        responseMs: 1200,
        isRecognitionMc: false,
        recentHintRate: 0.1,
        reps: 3,
        distinctDays: 2,
      })
    ).toBe(Rating.Good);

    // Nudge (level 1) downgrades Good -> Hard when word has high recent hint rate
    expect(
      computeEffectiveFsrsRating({
        wasCorrect: true,
        hintLevel: 1,
        responseMs: 5000,
        isRecognitionMc: false,
        recentHintRate: 0.5,
        reps: 4,
        distinctDays: 3,
      })
    ).toBe(Rating.Hard);

    // Skeleton / heavy hint (level 2) caps correct answers at Hard
    expect(
      computeEffectiveFsrsRating({
        wasCorrect: true,
        hintLevel: 2,
        responseMs: 1000,
        isRecognitionMc: false,
        reps: 5,
        distinctDays: 4,
      })
    ).toBe(Rating.Hard);

    // Full reveal (level 3) grades as Again even if user then submits the answer
    expect(
      computeEffectiveFsrsRating({
        wasCorrect: true,
        hintLevel: 3,
        responseMs: 800,
        isRecognitionMc: false,
        reps: 5,
        distinctDays: 4,
      })
    ).toBe(Rating.Again);

    // Wrong answer is always Again
    expect(
      computeEffectiveFsrsRating({
        wasCorrect: false,
        hintLevel: 0,
        responseMs: 900,
      })
    ).toBe(Rating.Again);
  });

  it("blocks Easy on early same-day exposure even with zero hints", () => {
    // Only 1 prior rep
    expect(
      computeEffectiveFsrsRating({
        wasCorrect: true,
        hintLevel: 0,
        responseMs: 1000,
        isRecognitionMc: false,
        reps: 1,
        distinctDays: 2,
      })
    ).toBe(Rating.Good);

    // Multiple reps, but all on the same day
    expect(
      computeEffectiveFsrsRating({
        wasCorrect: true,
        hintLevel: 0,
        responseMs: 1000,
        isRecognitionMc: false,
        reps: 3,
        distinctDays: 1,
      })
    ).toBe(Rating.Good);

    // Recognition MC never jumps to Easy even after multi-day reps
    expect(
      computeEffectiveFsrsRating({
        wasCorrect: true,
        hintLevel: 0,
        responseMs: 700,
        isRecognitionMc: true,
        reps: 5,
        distinctDays: 4,
      })
    ).toBe(Rating.Good);
  });
});

describe("per-lexeme reinforcement strength & prioritization", () => {
  it("does NOT mark same-day exposures as solidly learned", () => {
    const sameDayLogs: ReviewLogSnapshot[] = [
      { lexemeId: "w1", wasCorrect: true, hintLevelUsed: 0, createdAt: new Date("2026-12-01T08:00:00Z") },
      { lexemeId: "w1", wasCorrect: true, hintLevelUsed: 0, createdAt: new Date("2026-12-01T10:00:00Z") },
      { lexemeId: "w1", wasCorrect: true, hintLevelUsed: 0, createdAt: new Date("2026-12-01T14:00:00Z") },
    ];
    const r = computeLexemeReinforcement(sameDayLogs);
    expect(r.totalReviews).toBe(3);
    expect(r.cleanRecalls).toBe(3);
    expect(r.distinctDays).toBe(1);
    expect(r.hintRate).toBe(0);
    expect(r.isSolidlyLearned).toBe(false);
  });

  it("marks multi-day low-hint clean recalls as solidly learned", () => {
    const multiDayLogs: ReviewLogSnapshot[] = [
      { lexemeId: "w-solid", wasCorrect: true, hintLevelUsed: 0, createdAt: day(0) },
      { lexemeId: "w-solid", wasCorrect: true, hintLevelUsed: 0, createdAt: day(1) },
      { lexemeId: "w-solid", wasCorrect: true, hintLevelUsed: 0, createdAt: day(3) },
      { lexemeId: "w-solid", wasCorrect: true, hintLevelUsed: 0, createdAt: day(7) },
    ];
    const r = computeLexemeReinforcement(multiDayLogs);
    expect(r.totalReviews).toBe(4);
    expect(r.cleanRecalls).toBe(4);
    expect(r.distinctDays).toBe(4);
    expect(r.hintRate).toBe(0);
    expect(r.recentHintRate).toBe(0);
    expect(r.isSolidlyLearned).toBe(true);
    expect(r.reinforcementPriority).toBe(0);
  });

  it("ranks high-hint fragile words ahead of solidly learned low-hint multi-day words", () => {
    const fragileLogs: ReviewLogSnapshot[] = [
      { lexemeId: "w-fragile", wasCorrect: true, hintLevelUsed: 2, createdAt: day(0) },
      { lexemeId: "w-fragile", wasCorrect: false, hintLevelUsed: 3, createdAt: day(1) },
      { lexemeId: "w-fragile", wasCorrect: true, hintLevelUsed: 2, createdAt: day(2) },
      { lexemeId: "w-fragile", wasCorrect: true, hintLevelUsed: 1, createdAt: day(3) },
    ];
    const solidLogs: ReviewLogSnapshot[] = [
      { lexemeId: "w-solid", wasCorrect: true, hintLevelUsed: 0, createdAt: day(0) },
      { lexemeId: "w-solid", wasCorrect: true, hintLevelUsed: 0, createdAt: day(1) },
      { lexemeId: "w-solid", wasCorrect: true, hintLevelUsed: 0, createdAt: day(3) },
      { lexemeId: "w-solid", wasCorrect: true, hintLevelUsed: 0, createdAt: day(7) },
    ];

    const fragile = computeLexemeReinforcement(fragileLogs);
    const solid = computeLexemeReinforcement(solidLogs);

    expect(fragile.isSolidlyLearned).toBe(false);
    expect(fragile.hintRate).toBe(1);
    expect(fragile.reinforcementPriority).toBeGreaterThan(solid.reinforcementPriority + 4);

    const map = new Map<string, LexemeReinforcement>([
      ["w-solid", solid],
      ["w-fragile", fragile],
    ]);

    // Even though w-solid has an earlier dueAt, w-fragile must surface first
    const ordered = prioritizeReviewCards(
      [
        { lexemeId: "w-solid", dueAt: day(0) },
        { lexemeId: "w-fragile", dueAt: day(2) },
      ],
      map
    );
    expect(ordered.map((c) => c.lexemeId)).toEqual(["w-fragile", "w-solid"]);

    // computeAdaptivePriority also favors the hint-heavy word over the solid one
    const now = day(8);
    const baseCards = (id: string): FsrsSnapshot[] => [
      {
        lexemeId: id,
        skill: "recognition",
        stability: 6,
        lapses: 0,
        reps: 4,
        lastReviewAt: day(7),
        harakatStage: 1,
        totalCorrect: 4,
        totalWrong: 0,
      },
    ];
    const pFragile = computeAdaptivePriority({
      item: { id: "w-fragile", a1Tier: 1, frequencyRank: 50 },
      cards: baseCards("w-fragile"),
      activeErrorTags: new Set(),
      reinforcement: fragile,
      now,
    });
    const pSolid = computeAdaptivePriority({
      item: { id: "w-solid", a1Tier: 1, frequencyRank: 50 },
      cards: baseCards("w-solid"),
      activeErrorTags: new Set(),
      reinforcement: solid,
      now,
    });
    expect(pFragile).toBeGreaterThan(pSolid + 3);
  });

  it("supports optional reinforcement check in isTrueMastered without breaking legacy callers", () => {
    const now = day(8);
    const coreThree: FsrsSnapshot[] = [
      { lexemeId: "x", skill: "recognition", stability: 8, lapses: 0, reps: 3, lastReviewAt: now, harakatStage: 2, totalCorrect: 3, totalWrong: 0 },
      { lexemeId: "x", skill: "production", stability: 7, lapses: 0, reps: 3, lastReviewAt: now, harakatStage: 2, totalCorrect: 3, totalWrong: 0 },
      { lexemeId: "x", skill: "reading_plain", stability: 6, lapses: 0, reps: 2, lastReviewAt: now, harakatStage: 2, totalCorrect: 2, totalWrong: 0 },
    ];
    const sameDay = computeLexemeReinforcement([
      { lexemeId: "x", wasCorrect: true, hintLevelUsed: 0, createdAt: day(8) },
      { lexemeId: "x", wasCorrect: true, hintLevelUsed: 0, createdAt: day(8) },
      { lexemeId: "x", wasCorrect: true, hintLevelUsed: 0, createdAt: day(8) },
    ]);
    const multiDay = computeLexemeReinforcement([
      { lexemeId: "x", wasCorrect: true, hintLevelUsed: 0, createdAt: day(0) },
      { lexemeId: "x", wasCorrect: true, hintLevelUsed: 0, createdAt: day(3) },
      { lexemeId: "x", wasCorrect: true, hintLevelUsed: 0, createdAt: day(8) },
    ]);

    expect(isTrueMastered(coreThree)).toBe(true);
    expect(isTrueMastered(coreThree, { reinforcement: sameDay })).toBe(false);
    expect(isTrueMastered(coreThree, { reinforcement: multiDay })).toBe(true);
  });
});
