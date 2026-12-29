import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetDb } = vi.hoisted(() => ({
  mockGetDb: vi.fn(),
}));

vi.mock("@/db", async () => {
  const schema = await import("../src/db/schema");
  return {
    getDb: mockGetDb,
    schema,
  };
});

import { PgDialect } from "drizzle-orm/pg-core";
import {
  ALLOWED_GEMINI_MODELS,
  assertAllowedModel,
  checkQuotaAvailable,
  envInt,
  evaluateQuotaForModel,
  getDailyTtsUsageCount,
  getQuotaLimits,
  reserveQuotaSlot,
  reserveTtsQuotaSlot,
} from "../src/lib/ai/models";

const ENV_KEYS = [
  "GEMINI_API_KEY",
  "AI_DAILY_FLASH_CALL_LIMIT",
  "AI_DAILY_FLASH_TOKEN_LIMIT",
  "AI_DAILY_TOKEN_LIMIT",
  "AI_DAILY_DECISION_CALL_LIMIT",
  "AI_DAILY_TTS_LITE_LIMIT",
  "AI_DAILY_TTS_LIMIT",
  "AI_DAILY_TTS_FLASH_LIMIT",
  "AI_DAILY_LIVE_SESSION_LIMIT",
  "AI_PER_USER_FLASH_CALL_LIMIT",
  "AI_PER_USER_DECISION_CALL_LIMIT",
  "AI_PER_USER_TTS_LITE_LIMIT",
  "AI_PER_USER_TTS_FLASH_LIMIT",
] as const;

function makeSelectDb(
  rows: Array<{ model: string; calls: number; cachedHits: number; tokens: number }>
) {
  return {
    select: () => ({
      from: () => ({
        where: () => ({
          groupBy: async () => rows,
        }),
      }),
    }),
  };
}

describe("AI quota env parsing & model allowlist", () => {
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      savedEnv[key] = process.env[key];
      delete process.env[key];
    }
    vi.clearAllMocks();
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      if (savedEnv[key] === undefined) delete process.env[key];
      else process.env[key] = savedEnv[key];
    }
  });

  it("envInt safely handles empty, NaN, non-finite, negative, zero, float, and valid ints", () => {
    expect(envInt("AI_DAILY_FLASH_CALL_LIMIT", 250)).toBe(250);

    process.env.AI_DAILY_FLASH_CALL_LIMIT = "";
    expect(envInt("AI_DAILY_FLASH_CALL_LIMIT", 250)).toBe(250);

    process.env.AI_DAILY_FLASH_CALL_LIMIT = "   ";
    expect(envInt("AI_DAILY_FLASH_CALL_LIMIT", 250)).toBe(250);

    process.env.AI_DAILY_FLASH_CALL_LIMIT = "abc";
    expect(envInt("AI_DAILY_FLASH_CALL_LIMIT", 250)).toBe(250);

    process.env.AI_DAILY_FLASH_CALL_LIMIT = "Infinity";
    expect(envInt("AI_DAILY_FLASH_CALL_LIMIT", 250)).toBe(250);

    process.env.AI_DAILY_FLASH_CALL_LIMIT = "-5";
    expect(envInt("AI_DAILY_FLASH_CALL_LIMIT", 250)).toBe(250);

    process.env.AI_DAILY_FLASH_CALL_LIMIT = "0";
    expect(envInt("AI_DAILY_FLASH_CALL_LIMIT", 250)).toBe(0);

    process.env.AI_DAILY_FLASH_CALL_LIMIT = " 12.9 ";
    expect(envInt("AI_DAILY_FLASH_CALL_LIMIT", 250)).toBe(12);
  });

  it("getQuotaLimits applies isolated defaults, legacy fallbacks, and disables Live cap", () => {
    const defaults = getQuotaLimits();
    expect(defaults).toMatchObject({
      flashCalls: 450,
      flashTokens: 250000,
      decisionCalls: 9000,
      ttsLiteCalls: 10,
      ttsFlashCalls: 10,
      liveSessions: null,
      liveGuardEnabled: false,
      totalTokens: 250000,
      ttsCalls: 10,
    });

    process.env.AI_DAILY_TOKEN_LIMIT = "15000";
    process.env.AI_DAILY_TTS_LIMIT = "55";
    process.env.AI_DAILY_LIVE_SESSION_LIMIT = "0";
    const legacy = getQuotaLimits();
    expect(legacy.flashTokens).toBe(15000);
    expect(legacy.ttsLiteCalls).toBe(55);
    expect(legacy.liveSessions).toBeNull();
    expect(legacy.liveGuardEnabled).toBe(false);

    process.env.AI_DAILY_FLASH_TOKEN_LIMIT = "22000";
    process.env.AI_DAILY_TTS_LITE_LIMIT = "77";
    const primary = getQuotaLimits();
    expect(primary.flashTokens).toBe(22000);
    expect(primary.ttsLiteCalls).toBe(77);
  });

  it("allowlists all 5 approved Gemini models and rejects anything else", () => {
    const models = Object.values(ALLOWED_GEMINI_MODELS);
    expect(models).toHaveLength(5);
    expect(models).toEqual(
      expect.arrayContaining([
        "gemini-3.5-flash-lite",
        "gemini-4-live",
        "gemini-decision-2",
        "gemini-3.8-flash-lite-tts",
        "gemini-3.8-flash-tts",
      ])
    );
    for (const model of models) {
      expect(() => assertAllowedModel(model)).not.toThrow();
    }
    expect(() => assertAllowedModel("gemini-2.5-pro")).toThrow(/not permitted/i);
    expect(() => assertAllowedModel("gpt-4o")).toThrow(/not permitted/i);
  });

  it("always reports configError when keySource is not byok (even if GEMINI_API_KEY is set)", async () => {
    for (const model of Object.values(ALLOWED_GEMINI_MODELS)) {
      const res = await checkQuotaAvailable(model);
      expect(res.allowed).toBe(false);
      expect(res.configError).toBe(true);
    }

    process.env.GEMINI_API_KEY = "test-server-key-should-be-ignored";
    for (const model of Object.values(ALLOWED_GEMINI_MODELS)) {
      const res = await checkQuotaAvailable(model, { keySource: "server" });
      expect(res.allowed).toBe(false);
      expect(res.configError).toBe(true);
    }
    const slot = await reserveQuotaSlot({
      model: ALLOWED_GEMINI_MODELS.FLASH_LITE,
      task: "roleplay",
      keySource: "none",
    });
    expect(slot.allowed).toBe(false);
    if (!slot.allowed) {
      expect(slot.configError).toBe(true);
    }
  });

  it("never quota-blocks Gemini Live even when all other families are 0 or maxed out", async () => {
    process.env.AI_DAILY_FLASH_CALL_LIMIT = "0";
    process.env.AI_DAILY_FLASH_TOKEN_LIMIT = "0";
    process.env.AI_DAILY_DECISION_CALL_LIMIT = "0";
    process.env.AI_DAILY_TTS_LITE_LIMIT = "0";
    process.env.AI_DAILY_TTS_FLASH_LIMIT = "0";

    const liveRes = await checkQuotaAvailable(ALLOWED_GEMINI_MODELS.LIVE, { keySource: "byok" });
    expect(liveRes).toEqual({ allowed: true });
    expect(mockGetDb).not.toHaveBeenCalled();

    const evalRes = evaluateQuotaForModel(
      ALLOWED_GEMINI_MODELS.LIVE,
      { flashCalls: 0, flashTokens: 0, decisionCalls: 0, ttsLiteCalls: 0, ttsFlashCalls: 0 },
      {
        flashCalls: 999,
        flashTokens: 999999,
        decisionCalls: 999,
        ttsLiteCalls: 999,
        ttsFlashCalls: 999,
      }
    );
    expect(evalRes).toEqual({ allowed: true });
  });

  it("strictly isolates Flash-Lite, Decision-2, TTS-Lite, and TTS-Flash budgets in evaluateQuotaForModel", async () => {
    const baseLimits = {
      flashCalls: 10,
      flashTokens: 1000,
      decisionCalls: 20,
      ttsLiteCalls: 30,
      ttsFlashCalls: 5,
    };

    // Exhaust Flash calls + tokens; other families stay allowed.
    const flashExhausted = {
      flashCalls: 10,
      flashTokens: 1200,
      decisionCalls: 1,
      ttsLiteCalls: 2,
      ttsFlashCalls: 0,
    };
    expect(evaluateQuotaForModel(ALLOWED_GEMINI_MODELS.FLASH_LITE, baseLimits, flashExhausted).allowed).toBe(false);
    expect(evaluateQuotaForModel(ALLOWED_GEMINI_MODELS.DECISION, baseLimits, flashExhausted).allowed).toBe(true);
    expect(evaluateQuotaForModel(ALLOWED_GEMINI_MODELS.TTS_LITE, baseLimits, flashExhausted).allowed).toBe(true);
    expect(evaluateQuotaForModel(ALLOWED_GEMINI_MODELS.TTS_FLASH, baseLimits, flashExhausted).allowed).toBe(true);
    expect(evaluateQuotaForModel(ALLOWED_GEMINI_MODELS.LIVE, baseLimits, flashExhausted).allowed).toBe(true);

    // Exhaust TTS tokens hugely; Flash-Lite MUST NOT be blocked by TTS tokens.
    const ttsExhausted = {
      flashCalls: 1,
      flashTokens: 100,
      decisionCalls: 0,
      ttsLiteCalls: 30,
      ttsFlashCalls: 0,
    };
    expect(evaluateQuotaForModel(ALLOWED_GEMINI_MODELS.TTS_LITE, baseLimits, ttsExhausted).allowed).toBe(false);
    expect(evaluateQuotaForModel(ALLOWED_GEMINI_MODELS.TTS_FLASH, baseLimits, ttsExhausted).allowed).toBe(true);
    expect(evaluateQuotaForModel(ALLOWED_GEMINI_MODELS.FLASH_LITE, baseLimits, ttsExhausted).allowed).toBe(true);
    expect(evaluateQuotaForModel(ALLOWED_GEMINI_MODELS.DECISION, baseLimits, ttsExhausted).allowed).toBe(true);

    // Exhaust Decision-2; others stay allowed.
    const decisionExhausted = {
      flashCalls: 0,
      flashTokens: 0,
      decisionCalls: 20,
      ttsLiteCalls: 0,
      ttsFlashCalls: 0,
    };
    expect(evaluateQuotaForModel(ALLOWED_GEMINI_MODELS.DECISION, baseLimits, decisionExhausted).allowed).toBe(false);
    expect(evaluateQuotaForModel(ALLOWED_GEMINI_MODELS.FLASH_LITE, baseLimits, decisionExhausted).allowed).toBe(true);
    expect(evaluateQuotaForModel(ALLOWED_GEMINI_MODELS.TTS_LITE, baseLimits, decisionExhausted).allowed).toBe(true);
    expect(evaluateQuotaForModel(ALLOWED_GEMINI_MODELS.TTS_FLASH, baseLimits, decisionExhausted).allowed).toBe(true);

    // Exhaust TTS-Flash fallback; TTS-Lite stays allowed.
    const ttsFlashExhausted = {
      flashCalls: 0,
      flashTokens: 0,
      decisionCalls: 0,
      ttsLiteCalls: 5,
      ttsFlashCalls: 5,
    };
    expect(evaluateQuotaForModel(ALLOWED_GEMINI_MODELS.TTS_FLASH, baseLimits, ttsFlashExhausted).allowed).toBe(false);
    expect(evaluateQuotaForModel(ALLOWED_GEMINI_MODELS.TTS_LITE, baseLimits, ttsFlashExhausted).allowed).toBe(true);
  });

  it("reserveQuotaSlot allows Live BYOK even if observability insert fails", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockGetDb.mockReturnValue({
      insert: () => ({
        values: () => ({
          returning: async () => {
            throw new Error("db down");
          },
        }),
      }),
    });
    const liveSlot = await reserveQuotaSlot({
      model: ALLOWED_GEMINI_MODELS.LIVE,
      task: "live_token",
      keySource: "byok",
    });
    expect(liveSlot).toEqual({ allowed: true, slotId: null });
    expect(errSpy).toHaveBeenCalled();
    errSpy.mockRestore();
  });

  it("never blocks BYOK users by missing GEMINI_API_KEY or server pool caps", async () => {
    delete process.env.GEMINI_API_KEY;
    process.env.AI_DAILY_TTS_LITE_LIMIT = "0";
    process.env.AI_DAILY_FLASH_CALL_LIMIT = "0";
    process.env.AI_PER_USER_TTS_LITE_LIMIT = "0";

    expect(
      await checkQuotaAvailable(ALLOWED_GEMINI_MODELS.TTS_LITE, { keySource: "byok" })
    ).toEqual({ allowed: true });
    expect(
      await checkQuotaAvailable(ALLOWED_GEMINI_MODELS.FLASH_LITE, { keySource: "byok" })
    ).toEqual({ allowed: true });

    const insertValues = vi.fn(() => ({
      returning: async () => [{ id: "byok-slot-1" }],
    }));
    const execute = vi.fn();
    mockGetDb.mockReturnValue({
      insert: () => ({ values: insertValues }),
      execute,
    });

    const byokSlot = await reserveQuotaSlot({
      model: ALLOWED_GEMINI_MODELS.TTS_LITE,
      task: "tts",
      userId: "user-byok-1",
      keySource: "byok",
    });
    expect(byokSlot).toEqual({ allowed: true, slotId: "byok-slot-1" });
    expect(execute).not.toHaveBeenCalled();
    expect(insertValues).toHaveBeenCalledWith(
      expect.objectContaining({
        keySource: "byok",
        userId: "user-byok-1",
        model: ALLOWED_GEMINI_MODELS.TTS_LITE,
      })
    );
  });

  it("scopes getDailyTtsUsageCount and reserveTtsQuotaSlot to user_id IS NULL when userId === null", async () => {
    const dialect = new PgDialect();
    const capturedWhere: unknown[] = [];
    const capturedExecute: unknown[] = [];

    mockGetDb.mockReturnValue({
      select: () => ({
        from: () => ({
          where: async (cond: unknown) => {
            capturedWhere.push(cond);
            return [{ count: 3 }];
          },
        }),
      }),
      execute: async (query: unknown) => {
        capturedExecute.push(query);
        return { rows: [{ id: "cli-slot-1" }] };
      },
    });

    const cliCount = await getDailyTtsUsageCount({
      model: ALLOWED_GEMINI_MODELS.TTS_LITE,
      userId: null,
      date: "2026-12-29",
    });
    expect(cliCount).toBe(3);
    const cliSql = dialect.sqlToQuery(capturedWhere[0] as never);
    expect(cliSql.sql).toMatch(/"user_id"\s+is\s+null/i);

    const cliSlot = await reserveTtsQuotaSlot({
      model: ALLOWED_GEMINI_MODELS.TTS_LITE,
      task: "tts",
      userId: null,
      keySource: "byok",
      cap: 10,
    });
    expect(cliSlot).toEqual({ allowed: true, slotId: "cli-slot-1" });
    const execSql = dialect.sqlToQuery(capturedExecute[0] as never);
    expect(execSql.sql).toMatch(/pg_advisory_xact_lock/i);
    expect(execSql.sql).toMatch(/user_id\s+IS\s+NULL/i);
    expect(execSql.params).toContain("2026-12-29:gemini-3.8-flash-lite-tts:cli".replace("2026-12-29", new Date().toISOString().slice(0, 10)));
  });
});
