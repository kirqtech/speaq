import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SCRIPT_BOOTCAMPS,
  getScriptBootcampForTrack,
} from "@/data/script-bootcamps";
import {
  DEFAULT_TRACK_ID,
  LANGUAGE_METAS,
  TRACK_IDS,
  TRACK_METAS,
  getLanguageMeta,
  getLanguageMetaForTrack,
  getSiblingTrackMeta,
  getTrackMeta as getClientTrackMeta,
  isValidTrackId,
  listLanguageMetas,
  listTrackMetas,
  parseTrackId,
  resolveTrackId,
  selectionFromTrackId,
  trackIdFromSelection,
} from "@/lib/languages/meta-registry";
import {
  LANGUAGE_PACKS,
  REGISTERED_TRACK_IDS,
  getPack,
  getPackForTrack,
  getSiblingTrack,
  getTrackMeta as getServerTrackMeta,
  listTracks,
} from "@/lib/languages/registry";
import {
  SCRIPT_BOOTCAMP_METAS,
  getScriptBootcampMeta,
  getScriptBootcampMetaForTrack,
} from "@/lib/script-trainer/meta";

const mockStatsState = vi.hoisted(() => ({
  tableCounts: {} as Record<string, number>,
  reviewLogSelectSql: [] as string[],
  errorEventSelectSql: [] as string[],
  errorEventRows: [] as Array<Record<string, unknown>>,
  reviewLogAggRow: {
    grammarTotal: 10,
    grammarCorrect: 8,
    morphologyCompleted: 6,
    spacedTotal: 20,
    spacedCleanCorrect: 15,
    recognitionTotal: 12,
    recognitionCorrect: 10,
    recognitionAvgResponseMs: 1400,
    productionTotal: 8,
    productionCorrect: 6,
    productionAvgResponseMs: 2100,
    readingPlainTotal: 4,
    readingPlainCorrect: 3,
    readingPlainAvgResponseMs: 1900,
    listeningTotal: 5,
    listeningCorrect: 4,
    listeningAvgResponseMs: 1600,
  },
}));

vi.mock("@/lib/auth", () => ({
  getSessionUser: vi.fn(async () => ({ id: "user-1", username: "tester" })),
  ensureUserPreferences: vi.fn(async () => ({ activeDialect: "algerian" })),
}));

vi.mock("@/lib/ai/byok", () => ({
  BYOK_REQUIRED_MESSAGE: "Add your key",
  resolveGeminiKey: vi.fn(async () => ({ key: null, source: "none" })),
}));

vi.mock("@/lib/ai/models", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai/models")>();
  return {
    ...actual,
    getQuotaStatus: vi.fn(async () => ({
      date: "2026-12-29",
      limits: {},
      usage: {
        flashCalls: 0,
        flashTokens: 0,
        flashCached: 0,
        decisionCalls: 0,
        decisionCached: 0,
        ttsLiteCalls: 0,
        ttsLiteCached: 0,
        ttsFlashCalls: 0,
        ttsFlashCached: 0,
        ttsFlashFallbacks: 0,
        liveSessions: 0,
        cachedHits: 0,
        totalTokens: 0,
        ttsCalls: 0,
        ttsCached: 0,
      },
      byokUsage: {},
      keySource: "none",
      serverConfigured: false,
      configured: false,
    })),
  };
});

function getTableName(table: unknown): string {
  if (!table || typeof table !== "object") return "unknown";
  const sym = Object.getOwnPropertySymbols(table).find(
    (s) => s.description === "drizzle:Name"
  );
  if (sym) {
    return String((table as Record<symbol, unknown>)[sym]);
  }
  return "unknown";
}

function makeQueryChain(tableName: string, selection: Record<string, unknown> | undefined) {
  const resolveRows = () => {
    if (tableName === "error_events") {
      return mockStatsState.errorEventRows;
    }
    if (tableName === "review_logs") {
      if (selection && "morphologyCompleted" in selection) {
        return [mockStatsState.reviewLogAggRow];
      }
      return [];
    }
    if (tableName === "lexemes" && selection && "tier1" in selection) {
      return [{ tier1: 100, total: 120 }];
    }
    if (tableName === "reading_passages") return [{ total: 3 }];
    if (tableName === "morphology_drills") return [{ total: 10 }];
    if (tableName === "user_passage_progress") return [{ completedPlain: 1, totalReads: 2 }];
    if (tableName === "voice_sessions" && selection && "count" in selection) {
      return [
        {
          count: 0,
          totalDurationSec: 0,
          avgFluencyScore: null,
          avgPurityScore: null,
          avgVocabReuseScore: null,
        },
      ];
    }
    return [];
  };

  const chain = {
    from: (table: unknown) => {
      const name = getTableName(table);
      mockStatsState.tableCounts[name] = (mockStatsState.tableCounts[name] ?? 0) + 1;
      if (name === "review_logs") {
        mockStatsState.reviewLogSelectSql.push(Object.keys(selection ?? {}).join(","));
      }
      if (name === "error_events") {
        mockStatsState.errorEventSelectSql.push(Object.keys(selection ?? {}).join(","));
      }
      return makeQueryChain(name, selection);
    },
    where: () => chain,
    groupBy: () => chain,
    orderBy: () => chain,
    limit: () => chain,
    then: (onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) =>
      Promise.resolve(resolveRows()).then(onFulfilled, onRejected),
  };
  return chain;
}

const mockDb = vi.hoisted(() => ({
  select: vi.fn((selection?: Record<string, unknown>) => makeQueryChain("pending", selection)),
  insert: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("@/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/db")>();
  return {
    ...actual,
    getDb: () => mockDb,
  };
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("meta-registry parity with full server registry", () => {
  it("contains zero zod, server prompt, or curriculum loader imports", () => {
    const src = fs
      .readFileSync(path.join(process.cwd(), "src/lib/languages/meta-registry.ts"), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    expect(src).not.toMatch(/from\s+["']zod["']/);
    expect(src).not.toContain("loadCurriculum");
    expect(src).not.toContain("personaSystemPrompt");
    expect(src).not.toContain("@/data/");
    expect(src).not.toContain("@/lib/arabic/");
  });

  it("matches every track field in LANGUAGE_PACKS without drift", () => {
    expect(TRACK_IDS).toEqual(REGISTERED_TRACK_IDS);
    expect(listTrackMetas().map((t) => t.id)).toEqual(listTracks().map((t) => t.id));
    expect(LANGUAGE_METAS.map((l) => l.id)).toEqual(LANGUAGE_PACKS.map((p) => p.id));
    expect(listLanguageMetas()).toHaveLength(LANGUAGE_PACKS.length);

    for (const track of listTracks()) {
      const pack = getPackForTrack(track.id);
      const clientMeta = getClientTrackMeta(track.id);
      const serverMeta = getServerTrackMeta(track.id);

      expect(clientMeta.id).toBe(serverMeta.id);
      expect(clientMeta.languageId).toBe(serverMeta.languageId);
      expect(clientMeta.dialectId).toBe(serverMeta.dialectId);
      expect(clientMeta.name).toBe(serverMeta.name);
      expect(clientMeta.shortName).toBe(serverMeta.shortName);
      expect(clientMeta.nativeName).toBe(serverMeta.nativeName);
      expect(clientMeta.region).toBe(serverMeta.region);
      expect(clientMeta.regionDefault).toBe(serverMeta.regionDefault);
      expect(clientMeta.description).toBe(serverMeta.description);
      expect(clientMeta.accent).toBe(serverMeta.accent);
      expect(clientMeta.dir).toBe(pack.dir);
      expect(clientMeta.script).toBe(pack.script);
      expect(clientMeta.theme).toEqual(serverMeta.theme);
      expect(clientMeta.tts).toEqual(serverMeta.tts);
      expect(clientMeta.features).toEqual(pack.features);
      expect(clientMeta.sortOrder).toBe(serverMeta.sortOrder);
      expect(clientMeta.idPrefix).toBe(serverMeta.idPrefix);
      expect("prompts" in clientMeta).toBe(false);

      const langMeta = getLanguageMeta(track.languageId);
      const fullPack = getPack(track.languageId);
      expect(langMeta.dir).toBe(fullPack.dir);
      expect(langMeta.script).toBe(fullPack.script);
      expect(langMeta.features).toEqual(fullPack.features);
      expect(getLanguageMetaForTrack(track.id)).toEqual(langMeta);

      expect(getSiblingTrackMeta(track.id)?.id ?? null).toBe(
        getSiblingTrack(track.id)?.id ?? null
      );
      expect(trackIdFromSelection(selectionFromTrackId(track.id))).toBe(track.id);
    }

    expect(TRACK_METAS).toHaveLength(5);
    expect(isValidTrackId("algerian")).toBe(true);
    expect(isValidTrackId("invalid")).toBe(false);
    expect(parseTrackId("shami")).toBe("shami");
    expect(parseTrackId("nope")).toBeNull();
    expect(resolveTrackId("invalid", "german")).toBe("german");
    expect(resolveTrackId(null, null)).toBe(DEFAULT_TRACK_ID);
  });
});

describe("script-trainer/meta parity with script-bootcamps", () => {
  it("contains zero zod or full pack imports", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "src/lib/script-trainer/meta.ts"),
      "utf8"
    );
    expect(src).not.toMatch(/from\s+["']zod["']/);
    expect(src).not.toContain("@/data/script-bootcamps");
    expect(src).not.toContain("./packs/");
  });

  it("matches metadata fields of all SCRIPT_BOOTCAMPS", () => {
    expect(Object.keys(SCRIPT_BOOTCAMP_METAS).sort()).toEqual(
      Object.keys(SCRIPT_BOOTCAMPS).sort()
    );

    for (const [key, full] of Object.entries(SCRIPT_BOOTCAMPS)) {
      const meta = getScriptBootcampMeta(key);
      expect(meta).toEqual({
        key: full.key,
        title: full.title,
        subtitle: full.subtitle,
        nativeName: full.nativeName,
        dir: full.dir,
        htmlLang: full.htmlLang,
        defaultTrackId: full.defaultTrackId,
        estimatedMinutes: full.estimatedMinutes,
        translitLabel: full.translitLabel,
      });
    }

    for (const trackId of TRACK_IDS) {
      const full = getScriptBootcampForTrack(trackId);
      const meta = getScriptBootcampMetaForTrack(trackId);
      expect(meta?.key ?? null).toBe(full?.key ?? null);
      expect(meta?.title ?? null).toBe(full?.title ?? null);
      expect(meta?.estimatedMinutes ?? null).toBe(full?.estimatedMinutes ?? null);
    }

    expect(getScriptBootcampMetaForTrack("german", "latin")).toBeNull();
    expect(getScriptBootcampMetaForTrack("unknown", "cyrillic")?.key).toBe("cyrillic");
  });
});

describe("/api/stats consolidated queries", () => {
  it("scans review_logs at most twice and error_events once while preserving response shape", async () => {
    mockStatsState.tableCounts = {};
    mockStatsState.reviewLogSelectSql = [];
    mockStatsState.errorEventSelectSql = [];
    mockStatsState.errorEventRows = [
      {
        errorTag: "negation_sh_drop",
        count: 9,
        sampleExplanation: "Close negated verb with -sh.",
        lastSeenAt: new Date("2026-12-28T10:00:00.000Z"),
        recentCount30d: 4,
        recentSampleExplanation30d: "Recent miss: missing -sh.",
      },
      {
        errorTag: "vowel_length",
        count: 5,
        sampleExplanation: "Hold long vowels.",
        lastSeenAt: new Date("2026-10-01T10:00:00.000Z"),
        recentCount30d: 0,
        recentSampleExplanation30d: null,
      },
      {
        errorTag: "gender_flip",
        count: 7,
        sampleExplanation: "Match feminine ending.",
        lastSeenAt: new Date("2026-12-27T10:00:00.000Z"),
        recentCount30d: 6,
        recentSampleExplanation30d: "Recent miss: feminine agreement.",
      },
    ];

    const { GET } = await import("@/app/api/stats/route");
    const res = await GET(new Request("http://localhost/api/stats?dialect=algerian"));
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(mockStatsState.tableCounts.review_logs).toBe(2);
    expect(mockStatsState.tableCounts.error_events).toBe(1);

    expect(body.spacedRetentionTotal).toBe(20);
    expect(body.spacedRetentionPct).toBe(75);
    expect(body.axisReadiness.grammar).toBe(58);
    expect(body.skillBreakdown).toEqual([
      { skill: "recognition", total: 12, correct: 10, accuracyPct: 83, avgResponseMs: 1400 },
      { skill: "production", total: 8, correct: 6, accuracyPct: 75, avgResponseMs: 2100 },
      { skill: "reading_plain", total: 4, correct: 3, accuracyPct: 75, avgResponseMs: 1900 },
      { skill: "listening", total: 5, correct: 4, accuracyPct: 80, avgResponseMs: 1600 },
    ]);
    expect(body.errorBreakdown).toEqual([
      {
        errorTag: "gender_flip",
        count: 6,
        sampleExplanation: "Recent miss: feminine agreement.",
      },
      {
        errorTag: "negation_sh_drop",
        count: 4,
        sampleExplanation: "Recent miss: missing -sh.",
      },
    ]);
    expect(body.ruleMatrix.map((r: { errorTag: string }) => r.errorTag)).toEqual([
      "negation_sh_drop",
      "gender_flip",
      "vowel_length",
    ]);
  });
});

describe("opportunistic cache pruning in models.ts", () => {
  it("triggers pruneExpiredCache probabilistically without blocking writeAiCache", async () => {
    const { writeAiCache } = await import("@/lib/ai/models");
    mockDb.insert.mockReturnValue({
      values: () => ({
        onConflictDoUpdate: async () => undefined,
      }),
    });
    const returning = vi.fn(async () => [{ key: "expired-1" }]);
    mockDb.delete.mockReturnValue({
      where: () => ({ returning }),
    });

    vi.spyOn(Math, "random").mockReturnValue(0.5);
    await writeAiCache({
      cacheKey: "k-skip",
      model: "gemini-3.5-flash-lite",
      task: "test",
      dialectId: "algerian",
      responseJson: { ok: true },
      tokensUsed: 1,
    });
    expect(mockDb.delete).not.toHaveBeenCalled();

    vi.spyOn(Math, "random").mockReturnValue(0.001);
    await writeAiCache({
      cacheKey: "k-prune",
      model: "gemini-3.5-flash-lite",
      task: "test",
      dialectId: "algerian",
      responseJson: { ok: true },
      tokensUsed: 1,
    });
    expect(mockDb.delete).toHaveBeenCalledTimes(1);
    expect(returning).toHaveBeenCalledTimes(1);
  });
});

describe("TodayView & PathView decoupling", () => {
  it("uses meta-registry, script-trainer/meta, and dynamic ScriptBootcampModal", () => {
    const root = process.cwd();
    for (const rel of ["src/components/TodayView.tsx", "src/components/PathView.tsx"]) {
      const content = fs.readFileSync(path.join(root, rel), "utf8");
      expect(content).toContain("@/lib/languages/meta-registry");
      expect(content).not.toContain("@/lib/languages/registry");
      expect(content).toContain("@/lib/script-trainer/meta");
      expect(content).not.toContain("@/data/script-bootcamps");
      expect(content).toContain('next/dynamic');
      expect(content).toContain('ssr: false');
    }
  });
});
