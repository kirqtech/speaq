import crypto from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";

/**
 * STRICT MODEL ALLOWLIST — user-approved AI Studio models only.
 */
export const ALLOWED_GEMINI_MODELS = {
  FLASH_LITE: "gemini-3.5-flash-lite",
  LIVE: "gemini-4-live",
  DECISION: "gemini-decision-2",
  TTS_LITE: "gemini-3.8-flash-lite-tts",
  TTS_FLASH: "gemini-3.8-flash-tts",
} as const;

export type AllowedGeminiModel =
  (typeof ALLOWED_GEMINI_MODELS)[keyof typeof ALLOWED_GEMINI_MODELS];

export function isTtsModel(model: AllowedGeminiModel): boolean {
  return model === ALLOWED_GEMINI_MODELS.TTS_LITE || model === ALLOWED_GEMINI_MODELS.TTS_FLASH;
}

export function assertAllowedModel(model: string): asserts model is AllowedGeminiModel {
  const valid = Object.values(ALLOWED_GEMINI_MODELS) as string[];
  if (!valid.includes(model)) {
    throw new Error(`Model "${model}" is not permitted. Allowed: ${valid.join(", ")}`);
  }
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getQuotaLimits() {
  return {
    flashCalls: Math.max(1, Number(process.env.AI_DAILY_FLASH_CALL_LIMIT ?? 40)),
    decisionCalls: Math.max(1, Number(process.env.AI_DAILY_DECISION_CALL_LIMIT ?? 80)),
    liveSessions: Math.max(1, Number(process.env.AI_DAILY_LIVE_SESSION_LIMIT ?? 4)),
    ttsCalls: Math.max(1, Number(process.env.AI_DAILY_TTS_LIMIT ?? 120)),
    totalTokens: Math.max(1000, Number(process.env.AI_DAILY_TOKEN_LIMIT ?? 60000)),
  };
}

export function makeCacheKey(
  model: AllowedGeminiModel,
  task: string,
  dialectId: string | null,
  payload: unknown
): string {
  const stable = JSON.stringify({ model, task, dialectId, payload });
  return crypto.createHash("sha256").update(stable).digest("hex");
}

export async function getQuotaStatus(date = todayIsoDate()) {
  const db = getDb();
  const limits = getQuotaLimits();
  const rows = await db
    .select({
      model: schema.aiUsageLog.model,
      calls: sql<number>`count(*) filter (where ${schema.aiUsageLog.cached} = false and ${schema.aiUsageLog.status} = 'ok')::int`,
      cachedHits: sql<number>`count(*) filter (where ${schema.aiUsageLog.cached} = true)::int`,
      tokens: sql<number>`coalesce(sum(${schema.aiUsageLog.inputTokens} + ${schema.aiUsageLog.outputTokens}), 0)::int`,
    })
    .from(schema.aiUsageLog)
    .where(eq(schema.aiUsageLog.date, date))
    .groupBy(schema.aiUsageLog.model);

  const byModel: Record<string, { calls: number; cachedHits: number; tokens: number }> = {};
  let totalTokens = 0;
  for (const r of rows) {
    byModel[r.model] = { calls: r.calls, cachedHits: r.cachedHits, tokens: r.tokens };
    totalTokens += r.tokens;
  }

  const ttsCalls =
    (byModel[ALLOWED_GEMINI_MODELS.TTS_LITE]?.calls ?? 0) +
    (byModel[ALLOWED_GEMINI_MODELS.TTS_FLASH]?.calls ?? 0);
  const ttsCached =
    (byModel[ALLOWED_GEMINI_MODELS.TTS_LITE]?.cachedHits ?? 0) +
    (byModel[ALLOWED_GEMINI_MODELS.TTS_FLASH]?.cachedHits ?? 0);
  const ttsFlashFallbacks = byModel[ALLOWED_GEMINI_MODELS.TTS_FLASH]?.calls ?? 0;

  return {
    date,
    limits,
    usage: {
      flashCalls: byModel[ALLOWED_GEMINI_MODELS.FLASH_LITE]?.calls ?? 0,
      flashCached: byModel[ALLOWED_GEMINI_MODELS.FLASH_LITE]?.cachedHits ?? 0,
      decisionCalls: byModel[ALLOWED_GEMINI_MODELS.DECISION]?.calls ?? 0,
      decisionCached: byModel[ALLOWED_GEMINI_MODELS.DECISION]?.cachedHits ?? 0,
      liveSessions: byModel[ALLOWED_GEMINI_MODELS.LIVE]?.calls ?? 0,
      ttsCalls,
      ttsCached,
      ttsFlashFallbacks,
      totalTokens,
    },
    configured: Boolean(process.env.GEMINI_API_KEY),
  };
}

export async function checkQuotaAvailable(model: AllowedGeminiModel): Promise<{
  allowed: boolean;
  reason?: string;
}> {
  assertAllowedModel(model);
  if (!process.env.GEMINI_API_KEY) {
    return { allowed: false, reason: "GEMINI_API_KEY is not configured." };
  }
  const status = await getQuotaStatus();
  if (status.usage.totalTokens >= status.limits.totalTokens) {
    return { allowed: false, reason: `Daily token budget (${status.limits.totalTokens}) reached.` };
  }
  if (model === ALLOWED_GEMINI_MODELS.FLASH_LITE && status.usage.flashCalls >= status.limits.flashCalls) {
    return { allowed: false, reason: `Daily Flash-Lite limit (${status.limits.flashCalls}) reached.` };
  }
  if (model === ALLOWED_GEMINI_MODELS.DECISION && status.usage.decisionCalls >= status.limits.decisionCalls) {
    return { allowed: false, reason: `Daily Decision-2 limit (${status.limits.decisionCalls}) reached.` };
  }
  if (model === ALLOWED_GEMINI_MODELS.LIVE && status.usage.liveSessions >= status.limits.liveSessions) {
    return { allowed: false, reason: `Daily Live Voice session limit (${status.limits.liveSessions}) reached.` };
  }
  if (isTtsModel(model) && status.usage.ttsCalls >= status.limits.ttsCalls) {
    return { allowed: false, reason: `Daily TTS limit (${status.limits.ttsCalls}) reached. Cached clips still play free.` };
  }
  return { allowed: true };
}

export async function readAiCache<T extends Record<string, unknown>>(cacheKey: string): Promise<T | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.aiCache)
    .where(eq(schema.aiCache.cacheKey, cacheKey))
    .limit(1);
  const hit = rows[0];
  if (!hit) return null;
  if (hit.expiresAt && hit.expiresAt.getTime() < Date.now()) {
    return null;
  }
  await db
    .update(schema.aiCache)
    .set({ hits: sql`${schema.aiCache.hits} + 1` })
    .where(eq(schema.aiCache.cacheKey, cacheKey));
  return hit.responseJson as T;
}

export async function writeAiCache(params: {
  cacheKey: string;
  model: AllowedGeminiModel;
  task: string;
  dialectId: string | null;
  responseJson: Record<string, unknown>;
  tokensUsed: number;
  ttlDays?: number;
}): Promise<void> {
  const db = getDb();
  const expiresAt = params.ttlDays
    ? new Date(Date.now() + params.ttlDays * 24 * 60 * 60 * 1000)
    : null;
  await db
    .insert(schema.aiCache)
    .values({
      cacheKey: params.cacheKey,
      model: params.model,
      task: params.task,
      dialectId: params.dialectId,
      responseJson: params.responseJson,
      tokensUsed: params.tokensUsed,
      expiresAt,
    })
    .onConflictDoUpdate({
      target: schema.aiCache.cacheKey,
      set: {
        responseJson: params.responseJson,
        tokensUsed: params.tokensUsed,
        expiresAt,
      },
    });
}

export async function logAiUsage(params: {
  userId?: string | null;
  model: AllowedGeminiModel;
  task: string;
  inputTokens?: number;
  outputTokens?: number;
  cached?: boolean;
  latencyMs?: number;
  status?: "ok" | "quota_blocked" | "error";
}): Promise<void> {
  try {
    const db = getDb();
    await db.insert(schema.aiUsageLog).values({
      userId: params.userId ?? null,
      date: todayIsoDate(),
      model: params.model,
      task: params.task,
      inputTokens: params.inputTokens ?? 0,
      outputTokens: params.outputTokens ?? 0,
      cached: params.cached ?? false,
      latencyMs: params.latencyMs ?? 0,
      status: params.status ?? "ok",
    });
  } catch {
    // Logging should never break user learning flow.
  }
}

export async function pruneExpiredCache(): Promise<number> {
  const db = getDb();
  const deleted = await db
    .delete(schema.aiCache)
    .where(and(sql`${schema.aiCache.expiresAt} is not null`, sql`${schema.aiCache.expiresAt} < now()`))
    .returning({ key: schema.aiCache.cacheKey });
  return deleted.length;
}
