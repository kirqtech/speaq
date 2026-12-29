import { describe, expect, it } from "vitest";
import {
  computeHarakatStage,
  createIntroducedCardSnapshot,
  estimateRetrievability,
  ratingFromOutcome,
  Rating,
  reviveDateFields,
  scheduleFsrsReview,
} from "@/lib/fsrs/scheduler";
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

  it("creates neutral unreviewed snapshot on teach_card without poisoning reps or difficulty", async () => {
    const intro = await createIntroducedCardSnapshot(new Date("2026-12-01T10:00:00Z"));
    expect(intro.state).toBe(0);
    expect(intro.reps).toBe(0);
    expect(intro.stability).toBe(0);
    expect(intro.difficulty).toBe(0);
    expect(intro.lastReviewAt).toBeNull();
  });

  it("caps fast multiple-choice recognition at Good instead of auto-Easy", () => {
    expect(ratingFromOutcome({ wasCorrect: true, usedHint: false, responseMs: 900, isRecognitionMc: true })).toBe(Rating.Good);
    expect(ratingFromOutcome({ wasCorrect: true, usedHint: false, responseMs: 900, isRecognitionMc: false })).toBe(Rating.Easy);
    expect(ratingFromOutcome({ wasCorrect: true, usedHint: true, responseMs: 900 })).toBe(Rating.Hard);
    expect(ratingFromOutcome({ wasCorrect: false, usedHint: false, responseMs: 900 })).toBe(Rating.Again);
  });

  it("estimates decaying retrievability", () => {
    const last = new Date("2026-12-01T00:00:00Z");
    const day1 = estimateRetrievability({ stability: 5, lastReviewAt: last, now: new Date("2026-12-02T00:00:00Z") });
    const day20 = estimateRetrievability({ stability: 5, lastReviewAt: last, now: new Date("2026-12-21T00:00:00Z") });
    expect(day1).toBeGreaterThan(day20);
    expect(day1).toBeLessThanOrEqual(1);
    expect(day20).toBeGreaterThan(0);
  });

  it("guards reviveDateFields against invalid persisted dates", () => {
    expect(reviveDateFields(null)).toBeNull();
    expect(reviveDateFields({ due: "not-a-date", reps: 2 })).toBeNull();
    expect(reviveDateFields({ dueAt: Number.NaN, reps: 1 })).toBeNull();
    expect(reviveDateFields({ due: new Date("invalid") })).toBeNull();

    const revived = reviveDateFields({
      due: "2026-12-10T00:00:00.000Z",
      last_review: "corrupt-date",
      reps: 3,
    }) as Record<string, unknown> | null;
    expect(revived).not.toBeNull();
    expect(revived?.due).toBeInstanceOf(Date);
    expect(revived?.last_review).toBeUndefined();
  });

  it("strictly enforces the 5 allowlisted Gemini models", () => {
    expect(() => assertAllowedModel(ALLOWED_GEMINI_MODELS.FLASH_LITE)).not.toThrow();
    expect(() => assertAllowedModel(ALLOWED_GEMINI_MODELS.LIVE)).not.toThrow();
    expect(() => assertAllowedModel(ALLOWED_GEMINI_MODELS.DECISION)).not.toThrow();
    expect(() => assertAllowedModel(ALLOWED_GEMINI_MODELS.TTS_LITE)).not.toThrow();
    expect(() => assertAllowedModel(ALLOWED_GEMINI_MODELS.TTS_FLASH)).not.toThrow();
    expect(() => assertAllowedModel("gemini-2.5-pro")).toThrow();
    expect(() => assertAllowedModel("gemini-4-argon")).toThrow();
  });
});
