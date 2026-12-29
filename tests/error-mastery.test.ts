import { describe, expect, it } from "vitest";
import {
  computeNextErrorMastery,
  formatErrorMasteryStatus,
  isProductiveExerciseKind,
} from "@/lib/engine/error-mastery";
import { computeDailySessionBudget } from "@/lib/engine/adaptive-policy";
import {
  DESIRED_RETENTION_BY_SKILL,
  getDesiredRetentionForSkill,
  getFsrsScheduler,
} from "@/lib/fsrs/scheduler";
import { computeTakeDelta, formatElapsedSeconds } from "@/components/ScenarioPlayer";

describe("error mastery multi-day + productive curing (#92)", () => {
  it("does NOT cure an error tag from 3 same-session hits (even with productive items)", () => {
    let state = computeNextErrorMastery(null, {
      wasCorrect: true,
      effectiveHintLevel: 0,
      exerciseKind: "meaning_choice",
      todayIso: "2026-12-01",
    });
    state = computeNextErrorMastery(state, {
      wasCorrect: true,
      effectiveHintLevel: 0,
      exerciseKind: "tile_build",
      todayIso: "2026-12-01",
    });
    state = computeNextErrorMastery(state, {
      wasCorrect: true,
      effectiveHintLevel: 0,
      exerciseKind: "type_arabizi",
      todayIso: "2026-12-01",
    });

    expect(state.recoveryStreak).toBe(3);
    expect(state.distinctDaysCorrect).toBe(1);
    expect(state.productiveCorrectCount).toBe(2);
    expect(state.cured).toBe(false);
    expect(formatErrorMasteryStatus(state)).toBe("Practicing · 3/3 (needs 1 more day)");
  });

  it("does NOT cure from 3 hits across 2 days if all are MC recognition", () => {
    let state = computeNextErrorMastery(null, {
      wasCorrect: true,
      effectiveHintLevel: 0,
      exerciseKind: "meaning_choice",
      todayIso: "2026-12-01",
    });
    state = computeNextErrorMastery(state, {
      wasCorrect: true,
      effectiveHintLevel: 0,
      exerciseKind: "arabic_choice",
      todayIso: "2026-12-01",
    });
    state = computeNextErrorMastery(state, {
      wasCorrect: true,
      effectiveHintLevel: 0,
      exerciseKind: "cloze",
      todayIso: "2026-12-02",
    });

    expect(state.recoveryStreak).toBe(3);
    expect(state.distinctDaysCorrect).toBe(2);
    expect(state.productiveCorrectCount).toBe(0);
    expect(state.cured).toBe(false);
    expect(formatErrorMasteryStatus(state)).toBe("Practicing · 3/3 (needs 1 build item)");
  });

  it("cures after 3 unhinted hits across >=2 distinct days including >=1 productive item", () => {
    let state = computeNextErrorMastery(null, {
      wasCorrect: true,
      effectiveHintLevel: 0,
      exerciseKind: "meaning_choice",
      todayIso: "2026-12-01",
    });
    state = computeNextErrorMastery(state, {
      wasCorrect: true,
      effectiveHintLevel: 0,
      exerciseKind: "arabic_choice",
      todayIso: "2026-12-01",
    });
    state = computeNextErrorMastery(state, {
      wasCorrect: true,
      effectiveHintLevel: 0,
      exerciseKind: "morphology_snap",
      todayIso: "2026-12-02",
    });

    expect(state.cured).toBe(true);
    expect(formatErrorMasteryStatus(state)).toBe("Cleared");
  });

  it("resets all fields on a miss and ignores hinted hits / retries", () => {
    const partial = computeNextErrorMastery(null, {
      wasCorrect: true,
      effectiveHintLevel: 0,
      exerciseKind: "tile_build",
      todayIso: "2026-12-01",
    });
    const afterHint = computeNextErrorMastery(partial, {
      wasCorrect: true,
      effectiveHintLevel: 1,
      exerciseKind: "type_arabizi",
      todayIso: "2026-12-02",
    });
    expect(afterHint).toEqual(partial);

    const afterRetry = computeNextErrorMastery(partial, {
      wasCorrect: true,
      effectiveHintLevel: 0,
      exerciseKind: "type_arabizi",
      todayIso: "2026-12-02",
      isRetry: true,
    });
    expect(afterRetry).toEqual(partial);

    const afterMiss = computeNextErrorMastery(partial, {
      wasCorrect: false,
      effectiveHintLevel: 0,
      exerciseKind: "tile_build",
      todayIso: "2026-12-02",
    });
    expect(afterMiss).toEqual({
      recoveryStreak: 0,
      distinctDaysCorrect: 0,
      lastCorrectDate: null,
      productiveCorrectCount: 0,
      cured: false,
    });
    expect(isProductiveExerciseKind("morphology_snap")).toBe(true);
    expect(isProductiveExerciseKind("meaning_choice")).toBe(false);
  });
});

describe("FSRS per-track desired retention & overdue backlog guard (#90)", () => {
  it("selects 0.85 for recognition/reading_plain and 0.90 for production/listening", async () => {
    expect(DESIRED_RETENTION_BY_SKILL.recognition).toBe(0.85);
    expect(DESIRED_RETENTION_BY_SKILL.reading_plain).toBe(0.85);
    expect(DESIRED_RETENTION_BY_SKILL.production).toBe(0.9);
    expect(DESIRED_RETENTION_BY_SKILL.listening).toBe(0.9);
    expect(getDesiredRetentionForSkill("recognition")).toBe(0.85);
    expect(getDesiredRetentionForSkill("production")).toBe(0.9);
    expect(getDesiredRetentionForSkill(undefined)).toBe(0.9);

    // Cached scheduler instances share the same reference per retention bucket.
    const rec = await getFsrsScheduler("recognition");
    const plain = await getFsrsScheduler("reading_plain");
    const prod = await getFsrsScheduler("production");
    const listen = await getFsrsScheduler("listening");
    expect(rec).toBe(plain);
    expect(prod).toBe(listen);
    expect(rec).not.toBe(prod);
  });

  it("pauses new cards when dueReviewCount > 2 * dailyGoalCards", () => {
    const atThreshold = computeDailySessionBudget({
      dailyGoalCards: 20,
      todayReviewsCount: 0,
      todayNewCount: 0,
      dueReviewCount: 40,
    });
    expect(atThreshold.backlogThreshold).toBe(40);
    expect(atThreshold.backlogPaused).toBe(false);
    expect(atThreshold.newCapReached).toBe(false);
    expect(atThreshold.remainingNewBudget).toBeGreaterThan(0);

    const overThreshold = computeDailySessionBudget({
      dailyGoalCards: 20,
      todayReviewsCount: 0,
      todayNewCount: 0,
      dueReviewCount: 41,
    });
    expect(overThreshold.backlogPaused).toBe(true);
    expect(overThreshold.newCapReached).toBe(true);
    expect(overThreshold.remainingNewBudget).toBe(0);
    expect(overThreshold.recommendReviewFirst).toBe(true);
    expect(overThreshold.reviewFirstRatio).toBe(1);
  });
});

describe("ScenarioPlayer Second Take helpers (#89)", () => {
  it("formats elapsed duration and computes Take 1 vs Take 2 deltas", () => {
    expect(formatElapsedSeconds(0)).toBe("0s");
    expect(formatElapsedSeconds(42_400)).toBe("42s");
    expect(formatElapsedSeconds(75_000)).toBe("1:15");

    const delta = computeTakeDelta(
      { take: 1, durationMs: 48_000, hintCount: 3, cleanTurns: 2, totalTurns: 4 },
      { take: 2, durationMs: 31_000, hintCount: 0, cleanTurns: 4, totalTurns: 4 }
    );
    expect(delta).toEqual({
      durationDeltaMs: -17_000,
      hintDelta: -3,
      cleanTurnsDelta: 2,
    });
  });
});
