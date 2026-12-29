import { describe, expect, it } from "vitest";
import {
  addIsoDays,
  computeCurrentStreak,
  computeForgivingStreak,
  localIsoDate,
  resolveLocalIsoDate,
} from "../src/lib/date";

describe("src/lib/date", () => {
  it("formats local ISO dates using explicit UTC offset minutes", () => {
    const utcLate = new Date("2026-12-29T23:30:00Z");
    expect(localIsoDate(utcLate, 0)).toBe("2026-12-29");
    expect(localIsoDate(utcLate, 120)).toBe("2026-12-30"); // UTC+2 crosses midnight forward

    const utcEarly = new Date("2026-12-29T01:30:00Z");
    expect(localIsoDate(utcEarly, -300)).toBe("2026-12-28"); // UTC-5 crosses midnight backward

    // Invalid or out-of-range offsets safely fall back to UTC.
    expect(localIsoDate(utcLate, Number.NaN)).toBe("2026-12-29");
    expect(localIsoDate(utcLate, 9999)).toBe("2026-12-29");
  });

  it("resolves IANA timezones across DST boundaries and numeric offsets", () => {
    // Europe/Berlin is UTC+2 in summer, UTC+1 in winter.
    expect(resolveLocalIsoDate(new Date("2026-07-15T22:30:00Z"), "Europe/Berlin")).toBe(
      "2026-07-16"
    );
    expect(resolveLocalIsoDate(new Date("2026-01-15T22:30:00Z"), "Europe/Berlin")).toBe(
      "2026-01-15"
    );
    expect(resolveLocalIsoDate(new Date("2026-12-29T23:30:00Z"), "120")).toBe("2026-12-30");
    expect(resolveLocalIsoDate(new Date("2026-12-29T23:30:00Z"), "Not/A_Zone")).toBe(
      "2026-12-29"
    );
    expect(resolveLocalIsoDate(new Date("2026-12-29T23:30:00Z"), null)).toBe("2026-12-29");
  });

  it("adds calendar days without DST drift", () => {
    // Across US spring-forward and fall-back dates
    expect(addIsoDays("2026-03-08", 1)).toBe("2026-03-09");
    expect(addIsoDays("2026-03-08", -1)).toBe("2026-03-07");
    expect(addIsoDays("2026-11-01", 1)).toBe("2026-11-02");
    expect(addIsoDays("2026-01-01", -1)).toBe("2025-12-31");
  });

  it("computes streaks well past the old 84-day cap", () => {
    const todayIso = "2026-12-29";
    const days = Array.from({ length: 150 }, (_, idx) => addIsoDays(todayIso, -idx));
    expect(computeCurrentStreak(days, todayIso)).toBe(150);

    // Works when today is not finished yet as long as yesterday is active.
    const withoutToday = days.slice(1);
    expect(computeCurrentStreak(withoutToday, todayIso)).toBe(149);
  });

  it("resets streak after a missed day and handles invalid/empty input", () => {
    const todayIso = "2026-12-29";
    // Missed yesterday and today -> 0
    expect(computeCurrentStreak(["2026-12-27", "2026-12-26"], todayIso)).toBe(0);

    // Gap 3 days ago stops count at 3
    expect(
      computeCurrentStreak(["2026-12-29", "2026-12-28", "2026-12-27", "2026-12-25"], todayIso)
    ).toBe(3);

    expect(computeCurrentStreak([], todayIso)).toBe(0);
    expect(computeCurrentStreak(["2026-12-29"], "bad-date")).toBe(0);
  });

  it("banks 1 grace pass per 5 active days (capped at 2) and bridges a single missed day (#91)", () => {
    const todayIso = "2026-12-29";
    // 15 consecutive days ending yesterday -> 15/5 = 3 earned, capped at 2 banked
    const fifteenEndingYesterday = Array.from({ length: 15 }, (_, idx) =>
      addIsoDays(todayIso, -(idx + 1))
    );
    const capped = computeForgivingStreak(fifteenEndingYesterday, todayIso);
    expect(capped.streak).toBe(15);
    expect(capped.gracePasses).toBe(2);
    expect(capped.maxGracePasses).toBe(2);
    expect(capped.missedYesterdayRepaired).toBe(false);
    expect(capped.freshStart).toBe(false);

    // 5 consecutive days ending 2 days ago (missed ONLY yesterday) -> auto-bridge with 1 pass
    const fiveEndingTwoDaysAgo = Array.from({ length: 5 }, (_, idx) =>
      addIsoDays(todayIso, -(idx + 2))
    );
    const bridged = computeForgivingStreak(fiveEndingTwoDaysAgo, todayIso);
    expect(bridged.streak).toBe(5);
    expect(bridged.gracePasses).toBe(0);
    expect(bridged.missedYesterdayRepaired).toBe(true);
    expect(bridged.freshStart).toBe(false);
    expect(bridged.recoveryMessage).toBe("Rest day covered — welcome back");

    // 2+ missed days -> calm fresh-start welcome, never punitive copy
    const threeDaysAgo = Array.from({ length: 6 }, (_, idx) =>
      addIsoDays(todayIso, -(idx + 3))
    );
    const reset = computeForgivingStreak(threeDaysAgo, todayIso);
    expect(reset.streak).toBe(0);
    expect(reset.freshStart).toBe(true);
    expect(reset.missedYesterdayRepaired).toBe(false);
    expect(reset.recoveryMessage).toBe("Pick up where you left off");
  });

  it("preserves missedYesterdayRepaired when learner completes today after a bridged gap (#91)", () => {
    const todayIso = "2026-12-29";
    // Active days -7..-3 (5 days -> earns 1 pass), missed -2 (yesterday = 2026-12-28), active today!
    const dates = [
      addIsoDays(todayIso, -6),
      addIsoDays(todayIso, -5),
      addIsoDays(todayIso, -4),
      addIsoDays(todayIso, -3),
      addIsoDays(todayIso, -2),
      todayIso,
    ];
    const res = computeForgivingStreak(dates, todayIso);
    expect(res.streak).toBe(6);
    expect(res.missedYesterdayRepaired).toBe(true);
    expect(res.gracePasses).toBe(0);
    expect(res.recoveryMessage).toBe("Rest day covered — welcome back");
  });
});
