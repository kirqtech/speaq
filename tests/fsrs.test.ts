import { describe, expect, it } from "vitest";
import { computeHarakatStage, estimateRetrievability, Rating, scheduleFsrsReview } from "@/lib/fsrs/scheduler";
import { ALLOWED_GEMINI_MODELS, assertAllowedModel } from "@/lib/ai/models";

describe("FSRS v6 scheduler & AI model guard", () => {
  it("schedules valid intervals and promotes harakat stage", async () => {
    const first = await scheduleFsrsReview({ grade: Rating.Good, now: new Date("2026-12-01T10:00:00Z") });
    expect(first.reps).toBe(1);
    expect(first.stability).toBeGreaterThan(0);

    const later = new Date(first.dueAt.getTime() + 1000 * 60 * 60 * 24);
    const second = await scheduleFsrsReview({
      existingRawCard: first.rawCard,
      previousHarakatStage: first.harakatStage,
      grade: Rating.Easy,
      now: later,
    });
    expect(second.reps).toBe(2);
    expect(second.stability).toBeGreaterThanOrEqual(first.stability);

    expect(computeHarakatStage({ stability: 8, reps: 4, wasCorrect: true, previousStage: 1 })).toBe(2);
    expect(computeHarakatStage({ stability: 8, reps: 4, wasCorrect: false, previousStage: 2 })).toBe(1);
  });

  it("estimates decaying retrievability", () => {
    const last = new Date("2026-12-01T00:00:00Z");
    const day1 = estimateRetrievability({ stability: 5, lastReviewAt: last, now: new Date("2026-12-02T00:00:00Z") });
    const day20 = estimateRetrievability({ stability: 5, lastReviewAt: last, now: new Date("2026-12-21T00:00:00Z") });
    expect(day1).toBeGreaterThan(day20);
    expect(day1).toBeLessThanOrEqual(1);
    expect(day20).toBeGreaterThan(0);
  });

  it("strictly enforces the 3 allowed Gemini models", () => {
    expect(() => assertAllowedModel(ALLOWED_GEMINI_MODELS.FLASH_LITE)).not.toThrow();
    expect(() => assertAllowedModel(ALLOWED_GEMINI_MODELS.LIVE)).not.toThrow();
    expect(() => assertAllowedModel(ALLOWED_GEMINI_MODELS.DECISION)).not.toThrow();
    expect(() => assertAllowedModel("gemini-2.5-pro")).toThrow();
    expect(() => assertAllowedModel("gemini-4-argon")).toThrow();
  });
});
