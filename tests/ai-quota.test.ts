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

import {
  ALLOWED_GEMINI_MODELS,
  assertAllowedModel,
  checkQuotaAvailable,
  envInt,
  evaluateQuotaForModel,
  getQuotaLimits,
  reserveQuotaSlot,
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

  it("always reports configError when GEMINI_API_KEY is unset", async () => {
    for (const model of Object.values(ALLOWED_GEMINI_MODELS)) {
      const res = await checkQuotaAvailable(model);
      expect(res.allowed).toBe(false);
      expect(res.configError).toBe(true);
    }
  });

  it("never quota-blocks Gemini Live even when all other families are 0 or maxed out", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.AI_DAILY_FLASH_CALL_LIMIT = "0";
    process.env.AI_DAILY_FLASH_TOKEN_LIMIT = "0";
    process.env.AI_DAILY_DECISION_CALL_LIMIT = "0";
    process.env.AI_DAILY_TTS_LITE_LIMIT = "0";
    process.env.AI_DAILY_TTS_FLASH_LIMIT = "0";

    const liveRes = await checkQuotaAvailable(ALLOWED_GEMINI_MODELS.LIVE);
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

  it("strictly isolates Flash-Lite, Decision-2, TTS-Lite, and TTS-Flash budgets", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.AI_DAILY_FLASH_CALL_LIMIT = "10";
    process.env.AI_DAILY_FLASH_TOKEN_LIMIT = "1000";
    process.env.AI_DAILY_DECISION_CALL_LIMIT = "20";
    process.env.AI_DAILY_TTS_LITE_LIMIT = "30";
    process.env.AI_DAILY_TTS_FLASH_LIMIT = "5";

    // Exhaust Flash calls + tokens; other families must stay allowed.
    mockGetDb.mockReturnValue(
      makeSelectDb([
        { model: ALLOWED_GEMINI_MODELS.FLASH_LITE, calls: 10, cachedHits: 4, tokens: 1200 },
        { model: ALLOWED_GEMINI_MODELS.DECISION, calls: 1, cachedHits: 0, tokens: 50 },
        { model: ALLOWED_GEMINI_MODELS.TTS_LITE, calls: 2, cachedHits: 0, tokens: 9000 },
        { model: ALLOWED_GEMINI_MODELS.TTS_FLASH, calls: 0, cachedHits: 0, tokens: 0 },
      ])
    );
    expect((await checkQuotaAvailable(ALLOWED_GEMINI_MODELS.FLASH_LITE)).allowed).toBe(false);
    expect((await checkQuotaAvailable(ALLOWED_GEMINI_MODELS.DECISION)).allowed).toBe(true);
    expect((await checkQuotaAvailable(ALLOWED_GEMINI_MODELS.TTS_LITE)).allowed).toBe(true);
    expect((await checkQuotaAvailable(ALLOWED_GEMINI_MODELS.TTS_FLASH)).allowed).toBe(true);
    expect((await checkQuotaAvailable(ALLOWED_GEMINI_MODELS.LIVE)).allowed).toBe(true);

    // Exhaust TTS tokens hugely; Flash-Lite MUST NOT be blocked by TTS tokens.
    mockGetDb.mockReturnValue(
      makeSelectDb([
        { model: ALLOWED_GEMINI_MODELS.FLASH_LITE, calls: 1, cachedHits: 0, tokens: 100 },
        { model: ALLOWED_GEMINI_MODELS.TTS_LITE, calls: 30, cachedHits: 0, tokens: 500000 },
        { model: ALLOWED_GEMINI_MODELS.TTS_FLASH, calls: 0, cachedHits: 0, tokens: 0 },
        { model: ALLOWED_GEMINI_MODELS.DECISION, calls: 0, cachedHits: 0, tokens: 0 },
      ])
    );
    expect((await checkQuotaAvailable(ALLOWED_GEMINI_MODELS.TTS_LITE)).allowed).toBe(false);
    expect((await checkQuotaAvailable(ALLOWED_GEMINI_MODELS.TTS_FLASH)).allowed).toBe(true);
    expect((await checkQuotaAvailable(ALLOWED_GEMINI_MODELS.FLASH_LITE)).allowed).toBe(true);
    expect((await checkQuotaAvailable(ALLOWED_GEMINI_MODELS.DECISION)).allowed).toBe(true);

    // Exhaust Decision-2; others stay allowed.
    const baseLimits = {
      flashCalls: 10,
      flashTokens: 1000,
      decisionCalls: 20,
      ttsLiteCalls: 30,
      ttsFlashCalls: 5,
    };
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

  it("reserveQuotaSlot bypasses limits for Live, short-circuits on 0, and respects atomic execute results", async () => {
    process.env.GEMINI_API_KEY = "test-key";

    // Live still allows even if observability insert fails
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
    });
    expect(liveSlot).toEqual({ allowed: true, slotId: null });
    expect(errSpy).toHaveBeenCalled();
    errSpy.mockRestore();

    // Limit 0 disables capped model and logs quota_blocked without calling execute
    process.env.AI_DAILY_DECISION_CALL_LIMIT = "0";
    const insertValues = vi.fn(async () => undefined);
    const execute = vi.fn();
    mockGetDb.mockReturnValue({
      insert: () => ({ values: insertValues }),
      execute,
    });
    const zeroSlot = await reserveQuotaSlot({
      model: ALLOWED_GEMINI_MODELS.DECISION,
      task: "grade_answer",
    });
    expect(zeroSlot.allowed).toBe(false);
    expect(execute).not.toHaveBeenCalled();
    expect(insertValues).toHaveBeenCalledWith(
      expect.objectContaining({ status: "quota_blocked", model: ALLOWED_GEMINI_MODELS.DECISION })
    );

    // Atomic execute returns row -> reserved slotId returned
    process.env.AI_DAILY_DECISION_CALL_LIMIT = "5";
    execute.mockResolvedValueOnce({ rows: [{ id: "slot-uuid-1" }] });
    const okSlot = await reserveQuotaSlot({
      model: ALLOWED_GEMINI_MODELS.DECISION,
      task: "grade_answer",
    });
    expect(okSlot).toEqual({ allowed: true, slotId: "slot-uuid-1" });

    // Atomic execute returns empty rows -> blocked + quota_blocked log
    execute.mockResolvedValueOnce({ rows: [] });
    const blockedSlot = await reserveQuotaSlot({
      model: ALLOWED_GEMINI_MODELS.DECISION,
      task: "grade_answer",
    });
    expect(blockedSlot.allowed).toBe(false);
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
});
