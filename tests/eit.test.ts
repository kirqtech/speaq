import { beforeEach, describe, expect, it, vi } from "vitest";
import { ALGERIAN_UNITS } from "@/data/algerian/structure";
import { SHAMI_UNITS } from "@/data/shami/structure";
import {
  EIT_CHECKPOINTS,
  getEitCheckpointById,
  getEitCheckpointForUnit,
  getEitCheckpointsForTrack,
  hasEitCheckpoints,
} from "@/lib/eit/checkpoints";
import {
  extractEitTrendPoints,
  scoreEitCheckpoint,
  selectPlacementCheckpoint,
} from "@/lib/eit/scoring";
import {
  EIT_MAX_SYLLABLES,
  EIT_TARGET_MIN_SYLLABLES,
  estimateSyllables,
} from "@/lib/eit/syllables";

// Mocks for /api/eit/evaluate route contract tests
const mockGetSessionUser = vi.fn();
const mockResolveGeminiKey = vi.fn();

vi.mock("@/lib/auth", () => ({
  getSessionUser: () => mockGetSessionUser(),
}));

vi.mock("@/lib/ai/byok", async () => {
  const actual = await vi.importActual<typeof import("@/lib/ai/byok")>("@/lib/ai/byok");
  return {
    ...actual,
    resolveGeminiKey: (...args: unknown[]) => mockResolveGeminiKey(...args),
  };
});

describe("EIT curated checkpoints", () => {
  const unitIdsByTrack = {
    algerian: new Set(ALGERIAN_UNITS.map((u) => u.id)),
    shami: new Set(SHAMI_UNITS.map((u) => u.id)),
  };

  it("covers all 6 milestone units (04, 08, 12, 16, 20, 24) for algerian and shami", () => {
    for (const trackId of ["algerian", "shami"] as const) {
      const cps = getEitCheckpointsForTrack(trackId);
      expect(hasEitCheckpoints(trackId)).toBe(true);
      expect(cps.map((c) => c.milestoneNumber)).toEqual([4, 8, 12, 16, 20, 24]);
      expect(cps.map((c) => c.unitNumber)).toEqual([3, 7, 11, 15, 19, 23]);
    }
  });

  it("returns empty list cleanly for 1-unit starter tracks", () => {
    for (const trackId of ["german", "bulgarian", "lithuanian"] as const) {
      expect(hasEitCheckpoints(trackId)).toBe(false);
      expect(getEitCheckpointsForTrack(trackId)).toEqual([]);
    }
  });

  it("has 5–6 unique, valid, curriculum-grounded items per checkpoint, strictly 6–14 syllables", () => {
    const checkpointIds = new Set<string>();
    const itemIds = new Set<string>();

    for (const cp of EIT_CHECKPOINTS) {
      expect(cp.id.trim().length).toBeGreaterThan(0);
      expect(checkpointIds.has(cp.id)).toBe(false);
      checkpointIds.add(cp.id);

      expect(cp.items.length).toBeGreaterThanOrEqual(5);
      expect(cp.items.length).toBeLessThanOrEqual(6);

      const validUnits = unitIdsByTrack[cp.trackId as "algerian" | "shami"];
      expect(validUnits.has(cp.unitId)).toBe(true);
      expect(getEitCheckpointForUnit(cp.trackId, cp.unitId)?.id).toBe(cp.id);
      expect(getEitCheckpointById(cp.id)?.id).toBe(cp.id);

      for (const item of cp.items) {
        expect(item.id.trim().length).toBeGreaterThan(0);
        expect(itemIds.has(item.id)).toBe(false);
        itemIds.add(item.id);

        expect(item.trackId).toBe(cp.trackId);
        expect(item.unitId).toBe(cp.unitId);
        expect(validUnits.has(item.sourceUnitId)).toBe(true);
        expect(item.targetText.trim().length).toBeGreaterThan(0);
        expect(item.plainText.trim().length).toBeGreaterThan(0);
        expect(item.translit.trim().length).toBeGreaterThan(0);
        expect(item.meaningEn.trim().length).toBeGreaterThan(0);
        expect(item.keyWords.length).toBeGreaterThanOrEqual(1);

        const recomputed = estimateSyllables(item.translit, cp.trackId, {
          isTranslit: true,
        });
        expect(item.syllables).toBe(recomputed);
        expect(item.syllables).toBeLessThanOrEqual(EIT_MAX_SYLLABLES);
        expect(item.syllables).toBeGreaterThanOrEqual(EIT_TARGET_MIN_SYLLABLES);
      }
    }
  });
});

describe("estimateSyllables", () => {
  it("counts syllables across supported scripts", () => {
    expect(estimateSyllables("rani bkhir l7amdoullah", "algerian", { isTranslit: true })).toBeGreaterThanOrEqual(6);
    expect(estimateSyllables("رَانِي بْخِير", "algerian")).toBeGreaterThanOrEqual(3);
    expect(estimateSyllables("Искам едно кафе, моля", "bulgarian")).toBe(8);
    expect(estimateSyllables("Norėčiau kavos, prašau", "lithuanian")).toBe(7);
    expect(estimateSyllables("Ich möchte einen Kaffee, bitte", "german")).toBeGreaterThanOrEqual(8);
    expect(estimateSyllables("   ", "algerian")).toBe(0);
  });
});

describe("EIT scoring and placement helpers", () => {
  it("computes weighted scorePct and placement recommendation accurately", () => {
    const cp = getEitCheckpointById("dz-eit-04")!;
    const scores = {
      [cp.items[0]!.id]: "clean" as const,
      [cp.items[1]!.id]: "clean" as const,
      [cp.items[2]!.id]: "partial" as const,
      [cp.items[3]!.id]: "clean" as const,
      [cp.items[4]!.id]: "skipped" as const,
      [cp.items[5]!.id]: "missed" as const,
    };

    const result = scoreEitCheckpoint(cp.items, scores, {
      milestoneNumber: cp.milestoneNumber,
      cefrBand: cp.cefrBand,
    });
    expect(result.cleanCount).toBe(3);
    expect(result.partialCount).toBe(1);
    expect(result.missedCount).toBe(1);
    expect(result.skippedCount).toBe(1);
    expect(result.scoredCount).toBe(5);
    // (3*2 + 1*1 + 0) / (5*2) = 7/10 = 70%
    expect(result.scorePct).toBe(70);
    expect(result.placementRecommendation.action).toBe("review_band");
  });

  it("handles empty scores without dividing by zero", () => {
    const cp = getEitCheckpointById("sh-eit-04")!;
    const result = scoreEitCheckpoint(cp.items, {});
    expect(result.hasScores).toBe(false);
    expect(result.scorePct).toBe(0);
    expect(result.scoredCount).toBe(0);
    expect(result.skippedCount).toBe(cp.items.length);
  });

  it("selects the nearest upcoming checkpoint for optional placement shortcut", () => {
    const cps = getEitCheckpointsForTrack("algerian");
    expect(selectPlacementCheckpoint(cps, [])?.id).toBe("dz-eit-04");
    expect(selectPlacementCheckpoint(cps, [0, 1, 2, 3, 4])?.id).toBe("dz-eit-08");
    expect(selectPlacementCheckpoint(cps, [23])?.id).toBe("dz-eit-24");
    expect(selectPlacementCheckpoint([], [])).toBeNull();
  });

  it("extracts sorted trend points strictly from eit_checkpoint sessions", () => {
    const points = extractEitTrendPoints([
      {
        id: "s-lesson",
        mode: "lesson",
        accuracyPct: 92,
        startedAt: "2026-01-01T10:00:00.000Z",
        completedAt: "2026-01-01T10:05:00.000Z",
        summary: null,
      },
      {
        id: "s-eit-2",
        mode: "eit_checkpoint",
        accuracyPct: 83,
        startedAt: "2026-01-05T10:00:00.000Z",
        completedAt: "2026-01-05T10:04:00.000Z",
        summary: {
          checkpointId: "dz-eit-08",
          unitId: "algerian-u06",
          milestoneNumber: 8,
          cefrBand: "A1.1",
          cleanCount: 4,
          partialCount: 2,
          missedCount: 0,
          skippedCount: 0,
          scoredCount: 6,
          aiReviewedCount: 1,
          isPlacementShortcut: false,
        },
      },
      {
        id: "s-eit-1",
        mode: "eit_checkpoint",
        accuracyPct: 67,
        startedAt: "2026-01-02T10:00:00.000Z",
        completedAt: "2026-01-02T10:03:00.000Z",
        summary: {
          checkpointId: "dz-eit-04",
          unitId: "algerian-u03",
          milestoneNumber: 4,
          cefrBand: "A0+",
          cleanCount: 3,
          partialCount: 2,
          missedCount: 1,
          skippedCount: 0,
          scoredCount: 6,
          aiReviewedCount: 0,
          isPlacementShortcut: true,
        },
      },
    ]);

    expect(points).toHaveLength(2);
    expect(points[0]?.sessionId).toBe("s-eit-1");
    expect(points[0]?.milestoneNumber).toBe(4);
    expect(points[0]?.isPlacementShortcut).toBe(true);
    expect(points[1]?.sessionId).toBe("s-eit-2");
    expect(points[1]?.aiReviewedCount).toBe(1);
    expect(points[1]?.scorePct).toBe(83);
  });
});

describe("POST /api/eit/evaluate contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockGetSessionUser.mockResolvedValueOnce(null);
    const { POST } = await import("@/app/api/eit/evaluate/route");
    const req = new Request("http://localhost/api/eit/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 400 when neither typed response nor audio is provided", async () => {
    mockGetSessionUser.mockResolvedValueOnce({ id: "user-1" });
    const { POST } = await import("@/app/api/eit/evaluate/route");
    const req = new Request("http://localhost/api/eit/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dialectId: "algerian",
        targetText: "رَانِي بْخِير الْحَمْدُ لِلَّه.",
        meaningEn: "I'm doing well, thank God.",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 for unsupported audio MIME type", async () => {
    mockGetSessionUser.mockResolvedValueOnce({ id: "user-2" });
    const { POST } = await import("@/app/api/eit/evaluate/route");
    const req = new Request("http://localhost/api/eit/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dialectId: "shami",
        targetText: "بُكْرَا رَح نِحْكِي أَكْتَر.",
        meaningEn: "Tomorrow we'll talk more.",
        audioBase64: "AAAA",
        audioMimeType: "application/octet-stream",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 for malformed audioBase64 payload", async () => {
    mockGetSessionUser.mockResolvedValueOnce({ id: "user-2b" });
    const { POST } = await import("@/app/api/eit/evaluate/route");
    const req = new Request("http://localhost/api/eit/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dialectId: "shami",
        targetText: "بُكْرَا رَح نِحْكِي أَكْتَر.",
        meaningEn: "Tomorrow we'll talk more.",
        audioBase64: "not-valid-base64!@#$%",
        audioMimeType: "audio/webm",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 403 BYOK_REQUIRED when no BYOK Gemini key is provided", async () => {
    mockGetSessionUser.mockResolvedValueOnce({ id: "user-3" });
    mockResolveGeminiKey.mockResolvedValueOnce({
      apiKey: null,
      source: "none",
      origin: "none",
      keyLast4: null,
    });
    const { POST } = await import("@/app/api/eit/evaluate/route");
    const req = new Request("http://localhost/api/eit/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dialectId: "algerian",
        targetText: "رَانِي بْخِير الْحَمْدُ لِلَّه.",
        meaningEn: "I'm doing well, thank God.",
        typedResponse: "rani bkhir",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
    const data = (await res.json()) as { code?: string };
    expect(data.code).toBe("BYOK_REQUIRED");
  });

  it("prefers weighted summary.scorePct and preserves scoredCount=0 in extractEitTrendPoints", async () => {
    const { extractEitTrendPoints } = await import("@/lib/eit/scoring");
    const points = extractEitTrendPoints([
      {
        id: "s-weighted",
        mode: "eit_checkpoint",
        accuracyPct: 50,
        completedAt: "2026-12-30T10:00:00.000Z",
        startedAt: "2026-12-30T09:58:00.000Z",
        summary: {
          checkpointId: "dz-eit-04",
          unitId: "algerian-u03",
          milestoneNumber: 4,
          cefrBand: "A0+",
          scorePct: 75,
          cleanCount: 3,
          partialCount: 3,
          missedCount: 0,
          skippedCount: 0,
          scoredCount: 6,
          aiReviewedCount: 0,
        },
      },
      {
        id: "s-skipped",
        mode: "eit_checkpoint",
        accuracyPct: 0,
        completedAt: "2026-12-30T11:00:00.000Z",
        startedAt: "2026-12-30T10:59:00.000Z",
        summary: {
          checkpointId: "dz-eit-08",
          unitId: "algerian-u06",
          milestoneNumber: 8,
          cefrBand: "A1.1",
          scorePct: 0,
          cleanCount: 0,
          partialCount: 0,
          missedCount: 0,
          skippedCount: 6,
          scoredCount: 0,
          aiReviewedCount: 0,
        },
      },
    ]);
    expect(points).toHaveLength(2);
    expect(points[0]?.scorePct).toBe(75);
    expect(points[0]?.scoredCount).toBe(6);
    expect(points[1]?.scoredCount).toBe(0);
  });
});
