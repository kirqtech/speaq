import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ARABIC_SCRIPT_PACK,
  SCRIPT_TRAINER_PENDING_RESET_KEY,
  SCRIPT_TRAINER_STORAGE_KEY,
  clearPendingScriptReset,
  clearScriptTrainerStorage,
  createEmptyScriptProgress,
  generateScriptDrills,
  getPendingScriptResets,
  hasMeaningfulScriptProgress,
  markPendingScriptReset,
  mergeScriptProgress,
  mergeScriptTrainerStorage,
  scriptProgressEquals,
  scriptTrainerPutBodySchema,
  type ScriptProgressRecord,
} from "@/lib/script-trainer";
import { resetRateLimitsForTest } from "@/lib/rate-limit";

const mockGetSessionUser = vi.fn();
const mockGetDb = vi.fn();

vi.mock("@/lib/auth", () => ({
  getSessionUser: () => mockGetSessionUser(),
}));

vi.mock("@/db", async () => {
  const actual = await vi.importActual<typeof import("@/db/schema")>("@/db/schema");
  return {
    getDb: () => mockGetDb(),
    schema: actual,
  };
});

import {
  DELETE as deleteProgress,
  GET as getProgress,
  PUT as putProgress,
} from "@/app/api/script-trainer/progress/route";

function makeRecord(overrides: Partial<ScriptProgressRecord> = {}): ScriptProgressRecord {
  return {
    ...createEmptyScriptProgress(),
    ...overrides,
  };
}

describe("script trainer merge semantics", () => {
  it("unions seen, mastered, and decoded IDs without losing progress on stale writes", () => {
    const serverNewer = makeRecord({
      seenEntryIds: ["ar-alif", "ar-ba"],
      masteredEntryIds: ["ar-ba"],
      missedEntryIds: [],
      decodedWordIds: ["ar-dec-1"],
      drillAttempts: 5,
      drillCorrect: 4,
      lastStage: "decode",
      updatedAt: "2026-12-29T12:00:00.000Z",
    });

    const staleClient = makeRecord({
      seenEntryIds: ["ar-ba", "ar-ta"],
      masteredEntryIds: ["ar-ta"],
      missedEntryIds: ["ar-ba"], // was missed earlier, now mastered on serverNewer
      decodedWordIds: ["ar-dec-2"],
      drillAttempts: 2,
      drillCorrect: 1,
      lastStage: "learn",
      updatedAt: "2026-12-29T11:00:00.000Z",
    });

    const merged = mergeScriptProgress(serverNewer, staleClient);

    expect(merged.seenEntryIds).toEqual(["ar-alif", "ar-ba", "ar-ta"]);
    expect(merged.masteredEntryIds).toEqual(["ar-ba", "ar-ta"]);
    // Cleared miss from older write stays cleared because newer record mastered ar-ba
    expect(merged.missedEntryIds).toEqual([]);
    expect(merged.decodedWordIds).toEqual(["ar-dec-1", "ar-dec-2"]);
    expect(merged.drillAttempts).toBe(5);
    expect(merged.drillCorrect).toBe(4);
    expect(merged.lastStage).toBe("decode");
    expect(merged.updatedAt).toBe("2026-12-29T12:00:00.000Z");
  });

  it("keeps a miss from the newer record even if it was mastered earlier", () => {
    const older = makeRecord({
      masteredEntryIds: ["ar-ayn"],
      missedEntryIds: [],
      updatedAt: "2026-12-29T10:00:00.000Z",
    });
    const newer = makeRecord({
      masteredEntryIds: [],
      missedEntryIds: ["ar-ayn"],
      updatedAt: "2026-12-29T11:00:00.000Z",
    });

    const merged = mergeScriptProgress(older, newer);
    expect(merged.missedEntryIds).toEqual(["ar-ayn"]);
    expect(merged.masteredEntryIds).toEqual(["ar-ayn"]);
  });

  it("keeps an older unmastered miss from another device", () => {
    const existing = makeRecord({
      missedEntryIds: ["ar-qaf"],
      masteredEntryIds: [],
      updatedAt: "2026-12-29T10:00:00.000Z",
    });
    const incoming = makeRecord({
      seenEntryIds: ["ar-ba"],
      missedEntryIds: [],
      masteredEntryIds: ["ar-ba"],
      updatedAt: "2026-12-29T11:00:00.000Z",
    });

    const merged = mergeScriptProgress(existing, incoming);
    expect(merged.missedEntryIds).toEqual(["ar-qaf"]);
  });

  it("clamps drillCorrect to drillAttempts after taking max", () => {
    const a = makeRecord({ drillAttempts: 3, drillCorrect: 3 });
    const b = makeRecord({ drillAttempts: 5, drillCorrect: 2 });
    const merged = mergeScriptProgress(a, b);
    expect(merged.drillAttempts).toBe(5);
    expect(merged.drillCorrect).toBe(3);
  });

  it("merges multi-script storage maps and detects meaningful/equal records", () => {
    const local = {
      version: 1 as const,
      scripts: {
        arabic: makeRecord({ seenEntryIds: ["ar-ba"], updatedAt: "2026-12-29T10:00:00.000Z" }),
        cyrillic: makeRecord({ seenEntryIds: ["bg-a"], updatedAt: "2026-12-29T10:00:00.000Z" }),
      },
    };
    const remote = {
      version: 1 as const,
      scripts: {
        arabic: makeRecord({ seenEntryIds: ["ar-ta"], updatedAt: "2026-12-29T11:00:00.000Z" }),
      },
    };

    const merged = mergeScriptTrainerStorage(local, remote);
    expect(Object.keys(merged.scripts).sort()).toEqual(["arabic", "cyrillic"]);
    expect(merged.scripts.arabic?.seenEntryIds).toEqual(["ar-ta", "ar-ba"]);
    expect(merged.scripts.cyrillic?.seenEntryIds).toEqual(["bg-a"]);

    expect(hasMeaningfulScriptProgress(createEmptyScriptProgress())).toBe(false);
    expect(hasMeaningfulScriptProgress(local.scripts.arabic!)).toBe(true);
    expect(
      scriptProgressEquals(
        makeRecord({ seenEntryIds: ["a", "b"] }),
        makeRecord({ seenEntryIds: ["b", "a"] })
      )
    ).toBe(true);
  });
});

describe("script trainer API validation schema", () => {
  it("accepts single-script and batch payloads", () => {
    const single = scriptTrainerPutBodySchema.safeParse({
      scriptKey: "Arabic",
      progress: {
        seenEntryIds: ["ar-ba", "ar-ba"],
        drillAttempts: 2,
        drillCorrect: 1,
        lastStage: "drill",
        updatedAt: "2026-12-29T12:00:00.000Z",
      },
    });
    expect(single.success).toBe(true);
    if (single.success && "scriptKey" in single.data) {
      expect(single.data.scriptKey).toBe("arabic");
      expect(single.data.progress.seenEntryIds).toEqual(["ar-ba"]);
    }

    const batch = scriptTrainerPutBodySchema.safeParse({
      scripts: {
        arabic: { seenEntryIds: ["ar-ba"] },
        cyrillic: { seenEntryIds: ["bg-a"], lastStage: "forms" },
      },
    });
    expect(batch.success).toBe(true);
  });

  it("rejects invalid script keys, stages, or drillCorrect > drillAttempts", () => {
    expect(
      scriptTrainerPutBodySchema.safeParse({
        scriptKey: "bad key!",
        progress: {},
      }).success
    ).toBe(false);

    expect(
      scriptTrainerPutBodySchema.safeParse({
        scriptKey: "arabic",
        progress: { lastStage: "unknown" },
      }).success
    ).toBe(false);

    expect(
      scriptTrainerPutBodySchema.safeParse({
        scriptKey: "arabic",
        progress: { drillAttempts: 1, drillCorrect: 2 },
      }).success
    ).toBe(false);
  });
});

describe("/api/script-trainer/progress handlers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitsForTest();
  });

  it("returns 401 when unauthenticated for GET, PUT, and DELETE", async () => {
    mockGetSessionUser.mockResolvedValue(null);

    const getRes = await getProgress();
    expect(getRes.status).toBe(401);

    const putRes = await putProgress(
      new Request("http://localhost/api/script-trainer/progress", {
        method: "PUT",
        body: JSON.stringify({ scriptKey: "arabic", progress: {} }),
      })
    );
    expect(putRes.status).toBe(401);

    const delRes = await deleteProgress(
      new Request("http://localhost/api/script-trainer/progress?scriptKey=arabic", {
        method: "DELETE",
      })
    );
    expect(delRes.status).toBe(401);
  });

  it("returns all script progress rows on GET", async () => {
    mockGetSessionUser.mockResolvedValue({
      id: "user-1",
      username: "amine",
      displayName: "Amine",
    });

    const rows = [
      {
        userId: "user-1",
        scriptKey: "arabic",
        seenEntryIds: ["ar-alif", "ar-ba"],
        masteredEntryIds: ["ar-ba"],
        missedEntryIds: [],
        decodedWordIds: ["ar-dec-1"],
        drillAttempts: 3,
        drillCorrect: 2,
        lastStage: "drill",
        updatedAt: new Date("2026-12-29T12:00:00.000Z"),
      },
    ];

    mockGetDb.mockReturnValue({
      select: () => ({
        from: () => ({
          where: async () => rows,
        }),
      }),
    });

    const res = await getProgress();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.version).toBe(1);
    expect(json.scripts.arabic).toEqual({
      seenEntryIds: ["ar-alif", "ar-ba"],
      masteredEntryIds: ["ar-ba"],
      missedEntryIds: [],
      decodedWordIds: ["ar-dec-1"],
      drillAttempts: 3,
      drillCorrect: 2,
      lastStage: "drill",
      updatedAt: "2026-12-29T12:00:00.000Z",
    });
  });

  it("returns 400 on malformed JSON or invalid PUT payload", async () => {
    mockGetSessionUser.mockResolvedValue({
      id: "user-1",
      username: "amine",
      displayName: "Amine",
    });

    const malformedRes = await putProgress(
      new Request("http://localhost/api/script-trainer/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: "{not-json",
      })
    );
    expect(malformedRes.status).toBe(400);

    const res = await putProgress(
      new Request("http://localhost/api/script-trainer/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scriptKey: "arabic",
          progress: { drillAttempts: 2, drillCorrect: 5 },
        }),
      })
    );
    expect(res.status).toBe(400);
  });

  it("executes atomic pg_advisory_xact_lock JSONB merge on PUT and returns merged row", async () => {
    mockGetSessionUser.mockResolvedValue({
      id: "user-1",
      username: "amine",
      displayName: "Amine",
    });

    const executeSpy = vi.fn().mockResolvedValue({
      rows: [
        {
          seen_entry_ids: ["ar-alif", "ar-ba"],
          mastered_entry_ids: ["ar-alif"],
          missed_entry_ids: [],
          decoded_word_ids: ["ar-dec-1"],
          drill_attempts: 4,
          drill_correct: 3,
          last_stage: "decode",
          updated_at: new Date("2026-12-29T12:00:00.000Z"),
        },
      ],
    });
    mockGetDb.mockReturnValue({ execute: executeSpy });

    const res = await putProgress(
      new Request("http://localhost/api/script-trainer/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scriptKey: "arabic",
          progress: {
            seenEntryIds: ["ar-ba"],
            masteredEntryIds: [],
            missedEntryIds: ["ar-alif"],
            decodedWordIds: ["ar-dec-1"],
            drillAttempts: 1,
            drillCorrect: 0,
            lastStage: "learn",
            updatedAt: "2026-12-29T11:00:00.000Z",
          },
        }),
      })
    );

    expect(res.status).toBe(200);
    expect(executeSpy).toHaveBeenCalledTimes(1);
    const json = await res.json();
    expect(json.scripts.arabic).toEqual({
      seenEntryIds: ["ar-alif", "ar-ba"],
      masteredEntryIds: ["ar-alif"],
      missedEntryIds: [],
      decodedWordIds: ["ar-dec-1"],
      drillAttempts: 4,
      drillCorrect: 3,
      lastStage: "decode",
      updatedAt: "2026-12-29T12:00:00.000Z",
    });
  });

  it("enforces rate limit on PUT requests", async () => {
    mockGetSessionUser.mockResolvedValue({
      id: "user-rl",
      username: "amine",
      displayName: "Amine",
    });
    mockGetDb.mockReturnValue({
      execute: vi.fn().mockResolvedValue({
        rows: [
          {
            seen_entry_ids: [],
            mastered_entry_ids: [],
            missed_entry_ids: [],
            decoded_word_ids: [],
            drill_attempts: 0,
            drill_correct: 0,
            last_stage: "learn",
            updated_at: new Date("2026-12-29T12:00:00.000Z"),
          },
        ],
      }),
    });

    let lastStatus = 200;
    for (let i = 0; i < 61; i += 1) {
      const r = await putProgress(
        new Request("http://localhost/api/script-trainer/progress", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ scriptKey: "arabic", progress: {} }),
        })
      );
      lastStatus = r.status;
    }
    expect(lastStatus).toBe(429);
  });

  it("manages pending offline reset markers and clears all localStorage safely", () => {
    const store = new Map<string, string>();
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window: unknown }).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
      },
    };
    try {
      store.set(SCRIPT_TRAINER_STORAGE_KEY, JSON.stringify({ version: 1, scripts: {} }));
      markPendingScriptReset("arabic", 123456);
      expect(getPendingScriptResets()).toEqual({ arabic: 123456 });
      expect(store.has(SCRIPT_TRAINER_PENDING_RESET_KEY)).toBe(true);

      clearPendingScriptReset("arabic");
      expect(getPendingScriptResets()).toEqual({});
      expect(store.has(SCRIPT_TRAINER_PENDING_RESET_KEY)).toBe(false);

      markPendingScriptReset("cyrillic", 999);
      clearScriptTrainerStorage();
      expect(store.has(SCRIPT_TRAINER_STORAGE_KEY)).toBe(false);
      expect(store.has(SCRIPT_TRAINER_PENDING_RESET_KEY)).toBe(false);
    } finally {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  });

  it("produces fresh non-identical drill rounds when seeded from drillAttempts + 1", () => {
    const round1 = generateScriptDrills(ARABIC_SCRIPT_PACK, { count: 6, seed: 1 });
    const round2 = generateScriptDrills(ARABIC_SCRIPT_PACK, { count: 6, seed: 7 });
    const ids1 = round1.map((q) => q.entryId);
    const ids2 = round2.map((q) => q.entryId);
    expect(ids1).toHaveLength(6);
    expect(ids2).toHaveLength(6);
    expect(ids1).not.toEqual(ids2);
  });

  it("validates scriptKey on DELETE and deletes matching row", async () => {
    mockGetSessionUser.mockResolvedValue({
      id: "user-1",
      username: "amine",
      displayName: "Amine",
    });

    const badRes = await deleteProgress(
      new Request("http://localhost/api/script-trainer/progress?scriptKey=bad!", {
        method: "DELETE",
      })
    );
    expect(badRes.status).toBe(400);

    const deleteSpy = vi.fn().mockResolvedValue(undefined);
    mockGetDb.mockReturnValue({
      delete: () => ({
        where: deleteSpy,
      }),
    });

    const okRes = await deleteProgress(
      new Request("http://localhost/api/script-trainer/progress?scriptKey=arabic", {
        method: "DELETE",
      })
    );
    expect(okRes.status).toBe(200);
    expect(deleteSpy).toHaveBeenCalledTimes(1);
  });
});
