import { describe, expect, it } from "vitest";
import {
  buildTtsCacheKey,
  defaultVoiceForDialect,
  normalizeTtsText,
} from "../src/lib/ai/tts";
import {
  collectPrewarmCandidates,
  estimateClipBytes,
  formatBytes,
  parsePrewarmArgs,
  parseUnitNumbers,
  summarizePrewarmCandidates,
} from "../src/lib/audio/prewarm";

describe("prewarm-tts helpers", () => {
  it("parses comma-separated units, ranges, and single numbers", () => {
    expect(parseUnitNumbers("0,1")).toEqual([0, 1]);
    expect(parseUnitNumbers("1, 0, 1")).toEqual([0, 1]);
    expect(parseUnitNumbers("0..2")).toEqual([0, 1, 2]);
    expect(parseUnitNumbers("2-0")).toEqual([0, 1, 2]);
    expect(parseUnitNumbers("0,3..4")).toEqual([0, 3, 4]);
    expect(parseUnitNumbers("5")).toEqual([5]);
    expect(() => parseUnitNumbers("")).toThrow();
    expect(() => parseUnitNumbers("abc")).toThrow();
  });

  it("parses both --flag value and --flag=value forms and defaults to dry-run", () => {
    const defaults = parsePrewarmArgs([]);
    expect(defaults.dialect).toBe("algerian");
    expect(defaults.dryRun).toBe(true);
    expect(defaults.units).toBeNull();
    expect(defaults.limit).toBe(20);
    expect(defaults.delayMs).toBe(21000);

    const parsed = parsePrewarmArgs([
      "--dialect",
      "bulgarian",
      "--units",
      "0,1",
      "--delay-ms",
      "500",
      "--limit=10",
      "--include-examples",
      "--include-scenarios",
    ]);
    expect(parsed.dialect).toBe("bulgarian");
    expect(parsed.units).toEqual([0, 1]);
    expect(parsed.delayMs).toBe(500);
    expect(parsed.limit).toBe(10);
    expect(parsed.includeExamples).toBe(true);
    expect(parsed.includeScenarios).toBe(true);
    expect(parsed.dryRun).toBe(true);

    // Explicit --dry-run overrides --run for safety.
    expect(parsePrewarmArgs(["--run", "--dry-run"]).dryRun).toBe(true);
    expect(parsePrewarmArgs(["--run"]).dryRun).toBe(false);
    expect(() => parsePrewarmArgs(["--dialect", "klingon"])).toThrow();
  });

  it("collects unique candidates for any registered track using canonical cache keys", async () => {
    for (const trackId of ["algerian", "shami", "german", "bulgarian", "lithuanian"] as const) {
      const candidates = await collectPrewarmCandidates({
        dialect: trackId,
        tier: null,
        units: [0, 1],
        includeExamples: false,
        includeScenarios: false,
        includeMinimalPairs: false,
      });

      expect(candidates.length).toBeGreaterThan(0);

      const seenKeys = new Set<string>();
      const expectedVoice = defaultVoiceForDialect(trackId);
      for (const clip of candidates) {
        expect(clip.dialectId).toBe(trackId);
        expect(clip.voiceName).toBe(expectedVoice);
        expect(clip.cacheKey).toBe(
          buildTtsCacheKey(trackId, expectedVoice, normalizeTtsText(clip.textArabic))
        );
        expect(clip.estimatedBytes).toBeGreaterThan(44);
        expect(seenKeys.has(clip.cacheKey)).toBe(false);
        seenKeys.add(clip.cacheKey);
      }
    }
  });

  it("summarizes cache hits, misses, and estimated byte sizes accurately", async () => {
    const candidates = await collectPrewarmCandidates({
      dialect: "algerian",
      tier: null,
      units: [0],
      includeExamples: false,
      includeScenarios: false,
      includeMinimalPairs: false,
    });
    expect(candidates.length).toBeGreaterThan(1);

    const existing = new Set([candidates[0]!.cacheKey]);
    const summary = summarizePrewarmCandidates(candidates, existing);

    expect(summary.total).toBe(candidates.length);
    expect(summary.cached).toBe(1);
    expect(summary.missing).toBe(candidates.length - 1);
    expect(summary.estimatedTotalBytes).toBeGreaterThan(summary.estimatedMissingBytes);
    expect(summary.freeTierDays).toBe(Math.ceil((candidates.length - 1) / 20));
    expect(estimateClipBytes("مَرْحَبًا")).toBeGreaterThan(44);
    expect(formatBytes(1536)).toBe("1.5 KB");
  });
});
