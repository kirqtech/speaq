import { describe, expect, it } from "vitest";
import {
  buildTimePerDaySeries,
  formatMinutesCompact,
  formatResponseSpeed,
} from "../src/components/StatsView";

describe("formatMinutesCompact", () => {
  it("formats zero, sub-minute, minute, and hour durations cleanly", () => {
    expect(formatMinutesCompact(0)).toBe("0m");
    expect(formatMinutesCompact(-5)).toBe("0m");
    expect(formatMinutesCompact(Number.NaN)).toBe("0m");
    expect(formatMinutesCompact(0.4)).toBe("<1m");
    expect(formatMinutesCompact(12)).toBe("12m");
    expect(formatMinutesCompact(59.6)).toBe("1h");
    expect(formatMinutesCompact(60)).toBe("1h");
    expect(formatMinutesCompact(135)).toBe("2h 15m");
  });
});

describe("formatResponseSpeed", () => {
  it("formats response speed in ms below 1s and seconds otherwise", () => {
    expect(formatResponseSpeed(0)).toBe("—");
    expect(formatResponseSpeed(-100)).toBe("—");
    expect(formatResponseSpeed(740)).toBe("740ms");
    expect(formatResponseSpeed(1000)).toBe("1.0s");
    expect(formatResponseSpeed(2450)).toBe("2.5s");
  });
});

describe("buildTimePerDaySeries", () => {
  it("builds a contiguous 14-day series with 7-day, 14-day totals and daily average", () => {
    const now = new Date("2026-12-27T12:00:00.000Z");
    const result = buildTimePerDaySeries(
      [
        { date: "2026-12-27", minutes: 14, cards: 22 },
        { date: "2026-12-24", minutes: 21, cards: 35 },
        { date: "2026-12-14", minutes: 7, cards: 10 },
        { date: "2026-12-13", minutes: 99, cards: 120 }, // outside 14-day window
      ],
      14,
      now
    );

    expect(result.series).toHaveLength(14);
    expect(result.series[0]).toEqual({
      date: "2026-12-14",
      minutes: 7,
      cards: 10,
    });
    expect(result.series[13]).toEqual({
      date: "2026-12-27",
      minutes: 14,
      cards: 22,
    });
    expect(result.total7).toBe(35);
    expect(result.total14).toBe(42);
    expect(result.avgPerDay).toBe(3);
  });

  it("aggregates duplicate dates safely and handles empty input", () => {
    const now = new Date("2026-12-27T12:00:00.000Z");
    const dup = buildTimePerDaySeries(
      [
        { date: "2026-12-27", minutes: 5.2, cards: 8 },
        { date: "2026-12-27", minutes: 4.8, cards: 7 },
      ],
      14,
      now
    );
    expect(dup.series[13]).toEqual({
      date: "2026-12-27",
      minutes: 10,
      cards: 15,
    });

    const empty = buildTimePerDaySeries([], 14, now);
    expect(empty.total7).toBe(0);
    expect(empty.total14).toBe(0);
    expect(empty.avgPerDay).toBe(0);
  });
});
