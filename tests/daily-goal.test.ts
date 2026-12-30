import { describe, expect, it } from "vitest";
import { computeDailySessionBudget } from "@/lib/engine/adaptive-policy";
import {
  DAILY_GOAL_DEFAULT_CARDS,
  DAILY_GOAL_PRESETS,
  DEFAULT_PREFS,
  estimateDailyGoalMinutes,
} from "@/lib/types-client";

describe("daily goal defaults and presets (#93)", () => {
  it("defaults new users to 20 cards (~7 min)", () => {
    expect(DAILY_GOAL_DEFAULT_CARDS).toBe(20);
    expect(DEFAULT_PREFS.dailyGoalCards).toBe(20);
    expect(estimateDailyGoalMinutes(DAILY_GOAL_DEFAULT_CARDS)).toBe(7);
  });

  it("exposes Light / Steady / Deep presets with honest minute estimates", () => {
    expect(DAILY_GOAL_PRESETS.map((p) => [p.label, p.cards])).toEqual([
      ["Light", 10],
      ["Steady", 20],
      ["Deep", 40],
    ]);
    expect(estimateDailyGoalMinutes(10)).toBe(4);
    expect(estimateDailyGoalMinutes(20)).toBe(7);
    expect(estimateDailyGoalMinutes(40)).toBe(15);
    expect(estimateDailyGoalMinutes(0)).toBe(7);
    expect(estimateDailyGoalMinutes(Number.NaN)).toBe(7);
  });

  it("falls back to 20 cards in computeDailySessionBudget when goal is missing/zero", () => {
    const budget = computeDailySessionBudget({
      dailyGoalCards: 0,
      todayReviewsCount: 0,
      todayNewCount: 0,
      dueReviewCount: 0,
    });
    expect(budget.dailyGoalCards).toBe(20);
    expect(budget.maxNewPerDay).toBe(8);
    expect(budget.backlogThreshold).toBe(40);
    expect(budget.backlogPaused).toBe(false);
    expect(budget.remainingGoalBudget).toBe(20);
  });
});
