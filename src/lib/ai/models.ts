import crypto from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { BYOK_REQUIRED_MESSAGE } from "./byok";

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

export type AiUsageStatus =
  | "ok"
  | "quota_blocked"
  | "error"
  | "reserved"
  | "config_error";

export type AiUsageKeySource = "server" | "byok";

export const DEFAULT_TTS_RPD_CAP = 10;

export function getTtsDailyCap(model: AllowedGeminiModel): number {
  const globalCap = envOptionalInt("GEMINI_TTS_DAILY_CAP");
  if (globalCap !== null) return globalCap;
  const limits = getQuotaLimits();
  if (model === ALLOWED_GEMINI_MODELS.TTS_LITE) return limits.ttsLiteCalls;
  if (model === ALLOWED_GEMINI_MODELS.TTS_FLASH) return limits.ttsFlashCalls;
  return DEFAULT_TTS_RPD_CAP;
}

/**
 * Counts today's (UTC) uncached Gemini TTS calls for a specific model and user,
 * across BOTH BYOK and server calls, so we never burn quota past the 10 RPD cap.
 */
export async function getDailyTtsUsageCount(params: {
  model: AllowedGeminiModel;
  userId?: string | null;
  date?: string;
}): Promise<number> {
  const db = getDb();
  const date = params.date ?? todayIsoDate();
  const conditions = [
    eq(schema.aiUsageLog.date, date),
    eq(schema.aiUsageLog.model, params.model),
    eq(schema.aiUsageLog.cached, false),
    sql`(${schema.aiUsageLog.status} in ('ok', 'error') or (${schema.aiUsageLog.status} = 'reserved' and ${schema.aiUsageLog.createdAt} >= now() - interval '5 minutes'))`,
  ];
  if (params.userId) {
    conditions.push(eq(schema.aiUsageLog.userId, params.userId));
  } else {
    conditions.push(isNull(schema.aiUsageLog.userId));
  }
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.aiUsageLog)
    .where(and(...conditions));
  return Number(rows[0]?.count ?? 0);
}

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

/**
 * Safely parses a non-negative integer env var.
 * Empty/unset, non-finite, or negative values fall back to `fallback`.
 * `0` is preserved so operators can explicitly disable a capped model.
 */
export function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw == null) return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  return Math.floor(parsed);
}

/**
 * Legacy optional per-user caps (retained for quota-status shape compatibility).
 * Runtime AI calls require BYOK keys and are never gated by a shared server key.
 */
export function envOptionalInt(name: string): number | null {
  const raw = process.env[name];
  if (raw == null) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.floor(parsed);
}

export interface PerUserServerLimits {
  flashCalls: number | null;
  decisionCalls: number | null;
  ttsLiteCalls: number | null;
  ttsFlashCalls: number | null;
}

export function getPerUserServerLimits(): PerUserServerLimits {
  return {
    flashCalls: envOptionalInt("AI_PER_USER_FLASH_CALL_LIMIT"),
    decisionCalls: envOptionalInt("AI_PER_USER_DECISION_CALL_LIMIT"),
    ttsLiteCalls: envOptionalInt("AI_PER_USER_TTS_LITE_LIMIT"),
    ttsFlashCalls: envOptionalInt("AI_PER_USER_TTS_FLASH_LIMIT"),
  };
}

export interface QuotaLimits {
  flashCalls: number;
  flashTokens: number;
  decisionCalls: number;
  ttsLiteCalls: number;
  ttsFlashCalls: number;
  liveSessions: null;
  liveGuardEnabled: false;
  perUser?: PerUserServerLimits;
  // Backwards-compatible aliases
  totalTokens: number;
  ttsCalls: number;
}

export interface QuotaUsage {
  flashCalls: number;
  flashTokens: number;
  flashCached: number;
  decisionCalls: number;
  decisionCached: number;
  ttsLiteCalls: number;
  ttsLiteCached: number;
  ttsFlashCalls: number;
  ttsFlashCached: number;
  ttsFlashFallbacks: number;
  liveSessions: number;
  cachedHits: number;
  // Backwards-compatible aliases
  totalTokens: number;
  ttsCalls: number;
  ttsCached: number;
}

export function getQuotaLimits(): QuotaLimits {
  // Grounded in Google AI Studio free-tier limits (with safety headroom on high-RPD models):
  // - gemini-3.5-flash-lite:     15 RPM / 250K TPM / 500 RPD      → default 450 calls / 250K tokens
  // - gemini-decision-2:        200 RPM /  50K TPM / 10,000 RPD   → default 9000 calls
  // - gemini-3.8-flash-lite-tts:  3 RPM /  10K TPM / 10 RPD       → default 10 calls
  // - gemini-3.8-flash-tts:       3 RPM /  10K TPM / 10 RPD       → default 10 calls
  // - gemini-4-live:          No RPD cap enforced here (BYOK; short sessions keep free-tier keys usable)
  const flashCalls = envInt("AI_DAILY_FLASH_CALL_LIMIT", 450);
  const flashTokens = envInt(
    "AI_DAILY_FLASH_TOKEN_LIMIT",
    envInt("AI_DAILY_TOKEN_LIMIT", 250000)
  );
  const decisionCalls = envInt("AI_DAILY_DECISION_CALL_LIMIT", 9000);
  const ttsLiteCalls = envInt(
    "AI_DAILY_TTS_LITE_LIMIT",
    envInt("AI_DAILY_TTS_LIMIT", 10)
  );
  const ttsFlashCalls = envInt("AI_DAILY_TTS_FLASH_LIMIT", 10);

  return {
    flashCalls,
    flashTokens,
    decisionCalls,
    ttsLiteCalls,
    ttsFlashCalls,
    liveSessions: null,
    liveGuardEnabled: false,
    totalTokens: flashTokens,
    ttsCalls: ttsLiteCalls,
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

function emptyQuotaUsage(): QuotaUsage {
  return {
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
  };
}

function usageFromGroupedRows(
  rows: Array<{ model: string; calls: number; cachedHits: number; tokens: number }>
): QuotaUsage {
  const byModel: Record<string, { calls: number; cachedHits: number; tokens: number }> = {};
  for (const r of rows) {
    byModel[r.model] = { calls: r.calls, cachedHits: r.cachedHits, tokens: r.tokens };
  }

  const flash = byModel[ALLOWED_GEMINI_MODELS.FLASH_LITE] ?? { calls: 0, cachedHits: 0, tokens: 0 };
  const decision = byModel[ALLOWED_GEMINI_MODELS.DECISION] ?? { calls: 0, cachedHits: 0, tokens: 0 };
  const ttsLite = byModel[ALLOWED_GEMINI_MODELS.TTS_LITE] ?? { calls: 0, cachedHits: 0, tokens: 0 };
  const ttsFlash = byModel[ALLOWED_GEMINI_MODELS.TTS_FLASH] ?? { calls: 0, cachedHits: 0, tokens: 0 };
  const live = byModel[ALLOWED_GEMINI_MODELS.LIVE] ?? { calls: 0, cachedHits: 0, tokens: 0 };

  const cachedHits =
    flash.cachedHits + decision.cachedHits + ttsLite.cachedHits + ttsFlash.cachedHits;

  return {
    flashCalls: flash.calls,
    flashTokens: flash.tokens,
    flashCached: flash.cachedHits,
    decisionCalls: decision.calls,
    decisionCached: decision.cachedHits,
    ttsLiteCalls: ttsLite.calls,
    ttsLiteCached: ttsLite.cachedHits,
    ttsFlashCalls: ttsFlash.calls,
    ttsFlashCached: ttsFlash.cachedHits,
    ttsFlashFallbacks: ttsFlash.calls,
    liveSessions: live.calls,
    cachedHits,
    // Flash-Lite token budget is strictly isolated from TTS/Decision/Live tokens.
    totalTokens: flash.tokens,
    ttsCalls: ttsLite.calls + ttsFlash.calls,
    ttsCached: ttsLite.cachedHits + ttsFlash.cachedHits,
  };
}

export async function getQuotaStatus(
  date = todayIsoDate(),
  options?: { userId?: string | null; keySource?: AiUsageKeySource | "none" }
) {
  const db = getDb();
  const limits = getQuotaLimits();
  const serverRows = await db
    .select({
      model: schema.aiUsageLog.model,
      calls: sql<number>`count(*) filter (where ${schema.aiUsageLog.cached} = false and (${schema.aiUsageLog.status} in ('ok', 'error') or (${schema.aiUsageLog.status} = 'reserved' and ${schema.aiUsageLog.createdAt} >= now() - interval '5 minutes')))::int`,
      cachedHits: sql<number>`count(*) filter (where ${schema.aiUsageLog.cached} = true)::int`,
      tokens: sql<number>`coalesce(sum(${schema.aiUsageLog.inputTokens} + ${schema.aiUsageLog.outputTokens}) filter (where ${schema.aiUsageLog.cached} = false and ${schema.aiUsageLog.status} in ('ok', 'error')), 0)::int`,
    })
    .from(schema.aiUsageLog)
    .where(and(eq(schema.aiUsageLog.date, date), eq(schema.aiUsageLog.keySource, "server")))
    .groupBy(schema.aiUsageLog.model);

  const usage = usageFromGroupedRows(serverRows);

  let byokUsage = emptyQuotaUsage();
  if (options?.userId) {
    const byokRows = await db
      .select({
        model: schema.aiUsageLog.model,
        calls: sql<number>`count(*) filter (where ${schema.aiUsageLog.cached} = false and (${schema.aiUsageLog.status} in ('ok', 'error') or (${schema.aiUsageLog.status} = 'reserved' and ${schema.aiUsageLog.createdAt} >= now() - interval '5 minutes')))::int`,
        cachedHits: sql<number>`count(*) filter (where ${schema.aiUsageLog.cached} = true)::int`,
        tokens: sql<number>`coalesce(sum(${schema.aiUsageLog.inputTokens} + ${schema.aiUsageLog.outputTokens}) filter (where ${schema.aiUsageLog.cached} = false and ${schema.aiUsageLog.status} in ('ok', 'error')), 0)::int`,
      })
      .from(schema.aiUsageLog)
      .where(
        and(
          eq(schema.aiUsageLog.date, date),
          eq(schema.aiUsageLog.keySource, "byok"),
          eq(schema.aiUsageLog.userId, options.userId)
        )
      )
      .groupBy(schema.aiUsageLog.model);
    byokUsage = usageFromGroupedRows(byokRows);
  }

  const keySource = options?.keySource === "byok" ? "byok" : "none";

  return {
    date,
    limits: { ...limits, perUser: getPerUserServerLimits() },
    usage,
    byokUsage,
    keySource,
    serverConfigured: false,
    configured: keySource === "byok",
  };
}

export function evaluateQuotaForModel(
  model: AllowedGeminiModel,
  limits: Pick<
    QuotaLimits,
    "flashCalls" | "flashTokens" | "decisionCalls" | "ttsLiteCalls" | "ttsFlashCalls"
  >,
  usage: Pick<
    QuotaUsage,
    "flashCalls" | "flashTokens" | "decisionCalls" | "ttsLiteCalls" | "ttsFlashCalls"
  >
): { allowed: boolean; reason?: string } {
  if (model === ALLOWED_GEMINI_MODELS.LIVE) {
    return { allowed: true };
  }
  if (model === ALLOWED_GEMINI_MODELS.FLASH_LITE) {
    if (usage.flashCalls >= limits.flashCalls) {
      return {
        allowed: false,
        reason:
          limits.flashCalls === 0
            ? "Flash-Lite is disabled (daily limit set to 0)."
            : `Daily Flash-Lite call limit (${limits.flashCalls}) reached.`,
      };
    }
    if (usage.flashTokens >= limits.flashTokens) {
      return {
        allowed: false,
        reason:
          limits.flashTokens === 0
            ? "Flash-Lite is disabled (daily token limit set to 0)."
            : `Daily Flash-Lite token limit (${limits.flashTokens}) reached.`,
      };
    }
  }
  if (model === ALLOWED_GEMINI_MODELS.DECISION && usage.decisionCalls >= limits.decisionCalls) {
    return {
      allowed: false,
      reason:
        limits.decisionCalls === 0
          ? "Decision-2 is disabled (daily limit set to 0)."
          : `Daily Decision-2 limit (${limits.decisionCalls}) reached.`,
    };
  }
  if (model === ALLOWED_GEMINI_MODELS.TTS_LITE && usage.ttsLiteCalls >= limits.ttsLiteCalls) {
    return {
      allowed: false,
      reason:
        limits.ttsLiteCalls === 0
          ? "TTS-Lite is disabled (daily limit set to 0). Cached clips still play free."
          : `Daily TTS-Lite limit (${limits.ttsLiteCalls}) reached. Cached clips still play free.`,
    };
  }
  if (model === ALLOWED_GEMINI_MODELS.TTS_FLASH && usage.ttsFlashCalls >= limits.ttsFlashCalls) {
    return {
      allowed: false,
      reason:
        limits.ttsFlashCalls === 0
          ? "TTS-Flash fallback is disabled (daily limit set to 0)."
          : `Daily TTS-Flash fallback limit (${limits.ttsFlashCalls}) reached. Cached clips still play free.`,
    };
  }
  return { allowed: true };
}

export async function checkQuotaAvailable(
  model: AllowedGeminiModel,
  options?: { keySource?: AiUsageKeySource | "none" }
): Promise<{
  allowed: boolean;
  reason?: string;
  configError?: boolean;
}> {
  assertAllowedModel(model);
  if (options?.keySource !== "byok") {
    return { allowed: false, reason: BYOK_REQUIRED_MESSAGE, configError: true };
  }
  // BYOK users bring their own quota and are never blocked by server pool caps.
  return { allowed: true };
}

function callLimitForModel(model: AllowedGeminiModel, limits: QuotaLimits): number | null {
  switch (model) {
    case ALLOWED_GEMINI_MODELS.FLASH_LITE:
      return limits.flashCalls;
    case ALLOWED_GEMINI_MODELS.DECISION:
      return limits.decisionCalls;
    case ALLOWED_GEMINI_MODELS.TTS_LITE:
      return limits.ttsLiteCalls;
    case ALLOWED_GEMINI_MODELS.TTS_FLASH:
      return limits.ttsFlashCalls;
    case ALLOWED_GEMINI_MODELS.LIVE:
      return null;
  }
}

function perUserLimitForModel(
  model: AllowedGeminiModel,
  limits: PerUserServerLimits
): number | null {
  switch (model) {
    case ALLOWED_GEMINI_MODELS.FLASH_LITE:
      return limits.flashCalls;
    case ALLOWED_GEMINI_MODELS.DECISION:
      return limits.decisionCalls;
    case ALLOWED_GEMINI_MODELS.TTS_LITE:
      return limits.ttsLiteCalls;
    case ALLOWED_GEMINI_MODELS.TTS_FLASH:
      return limits.ttsFlashCalls;
    case ALLOWED_GEMINI_MODELS.LIVE:
      return null;
  }
}

function limitReachedReason(model: AllowedGeminiModel, limits: QuotaLimits): string {
  switch (model) {
    case ALLOWED_GEMINI_MODELS.FLASH_LITE:
      return `Daily Flash-Lite quota (${limits.flashCalls} calls / ${limits.flashTokens} tokens) reached.`;
    case ALLOWED_GEMINI_MODELS.DECISION:
      return `Daily Decision-2 limit (${limits.decisionCalls}) reached.`;
    case ALLOWED_GEMINI_MODELS.TTS_LITE:
      return `Daily TTS-Lite limit (${limits.ttsLiteCalls}) reached. Cached clips still play free.`;
    case ALLOWED_GEMINI_MODELS.TTS_FLASH:
      return `Daily TTS-Flash fallback limit (${limits.ttsFlashCalls}) reached. Cached clips still play free.`;
    case ALLOWED_GEMINI_MODELS.LIVE:
      return "";
  }
}

export type QuotaReservation =
  | { allowed: true; slotId: string | null }
  | { allowed: false; reason: string; configError?: boolean };

/**
 * Atomically reserves a per-model daily quota slot in Postgres inside a single
 * statement serialized with pg_advisory_xact_lock so concurrent neon-http requests
 * cannot race past the cap.
 *
 * - Runtime enforces pure BYOK mode (`keySource !== "byok"` returns `configError: true`).
 * - `keySource: "byok"` bypasses the legacy pool limits so a user's own Gemini key
 *   is never blocked by another user's `ai_usage_log` counts. Usage is still recorded
 *   per user for observability.
 * - The remaining server-pool branch below is retained only for schema/helper compatibility.
 * - Gemini Live always succeeds with observability logging.
 */
export async function reserveQuotaSlot(params: {
  model: AllowedGeminiModel;
  task: string;
  userId?: string | null;
  keySource?: AiUsageKeySource | "none";
}): Promise<QuotaReservation> {
  assertAllowedModel(params.model);
  const keySource = params.keySource ?? "none";

  if (keySource !== "byok") {
    return {
      allowed: false,
      configError: true,
      reason: BYOK_REQUIRED_MESSAGE,
    };
  }

  const db = getDb();
  const date = todayIsoDate();

  if (params.model === ALLOWED_GEMINI_MODELS.LIVE || keySource === "byok") {
    try {
      const [row] = await db
        .insert(schema.aiUsageLog)
        .values({
          userId: params.userId ?? null,
          date,
          model: params.model,
          task: params.task,
          keySource,
          inputTokens: 0,
          outputTokens: 0,
          cached: false,
          latencyMs: 0,
          status: params.model === ALLOWED_GEMINI_MODELS.LIVE ? "ok" : "reserved",
        })
        .returning({ id: schema.aiUsageLog.id });
      return { allowed: true, slotId: row?.id ?? null };
    } catch (err) {
      console.error("reserveQuotaSlot observability log failed:", err);
      return { allowed: true, slotId: null };
    }
  }

  const limits = getQuotaLimits();
  const perUserLimit = params.userId
    ? perUserLimitForModel(params.model, getPerUserServerLimits())
    : null;
  const callLimit = callLimitForModel(params.model, limits) ?? 0;
  const isFlash = params.model === ALLOWED_GEMINI_MODELS.FLASH_LITE;
  const tokenLimit = isFlash ? limits.flashTokens : null;

  if (
    callLimit <= 0 ||
    (isFlash && (tokenLimit ?? 0) <= 0) ||
    (perUserLimit !== null && perUserLimit <= 0)
  ) {
    const reason =
      perUserLimit === 0
        ? "This AI feature is disabled. Add your own Gemini key in Settings."
        : limitReachedReason(params.model, limits);
    await logAiUsage({
      userId: params.userId ?? null,
      model: params.model,
      task: params.task,
      keySource: "server",
      status: "quota_blocked",
    });
    return { allowed: false, reason };
  }

  const lockKey = `${date}:${params.model}:server`;
  const tokenClause = isFlash
    ? sql`AND (
        SELECT coalesce(sum(input_tokens + output_tokens), 0)::int
        FROM ai_usage_log
        WHERE date = ${date}::text
          AND model = ${params.model}::text
          AND key_source = 'server'
          AND cached = false
          AND (
            status IN ('ok', 'error')
            OR (status = 'reserved' AND created_at >= now() - interval '5 minutes')
          )
      ) < ${tokenLimit}::int`
    : sql``;

  const perUserClause =
    perUserLimit !== null && params.userId
      ? sql`AND (
          SELECT count(*)::int
          FROM ai_usage_log
          WHERE date = ${date}::text
            AND model = ${params.model}::text
            AND key_source = 'server'
            AND user_id = ${params.userId}::uuid
            AND cached = false
            AND (
              status IN ('ok', 'error')
              OR (status = 'reserved' AND created_at >= now() - interval '5 minutes')
            )
        ) < ${perUserLimit}::int`
      : sql``;

  const result = await db.execute<{ id: string }>(sql`
    WITH lock AS MATERIALIZED (
      SELECT pg_advisory_xact_lock(hashtext(${lockKey}::text)) AS locked
    )
    INSERT INTO ai_usage_log (
      user_id,
      date,
      model,
      task,
      key_source,
      input_tokens,
      output_tokens,
      cached,
      latency_ms,
      status
    )
    SELECT
      ${params.userId ?? null}::uuid,
      ${date}::text,
      ${params.model}::text,
      ${params.task}::text,
      'server',
      0,
      0,
      false,
      0,
      'reserved'
    FROM lock
    WHERE (
      SELECT count(*)::int
      FROM ai_usage_log
      WHERE date = ${date}::text
        AND model = ${params.model}::text
        AND key_source = 'server'
        AND cached = false
        AND (
          status IN ('ok', 'error')
          OR (status = 'reserved' AND created_at >= now() - interval '5 minutes')
        )
    ) < ${callLimit}::int
    ${tokenClause}
    ${perUserClause}
    RETURNING id
  `);

  const slotId = result.rows[0]?.id;
  if (!slotId) {
    const reason =
      perUserLimit !== null
        ? "Daily AI limit reached (add your own free Gemini key in Settings for dedicated quota)."
        : limitReachedReason(params.model, limits);
    await logAiUsage({
      userId: params.userId ?? null,
      model: params.model,
      task: params.task,
      keySource: "server",
      status: "quota_blocked",
    });
    return { allowed: false, reason };
  }

  return { allowed: true, slotId };
}

/**
 * Atomically reserves a per-user (or CLI when `userId === null`) daily TTS RPD slot
 * serialized with `pg_advisory_xact_lock` scoped to `(date, model, userId ?? 'cli')`.
 * Prevents concurrent uncached requests from racing past the daily TTS cap and keeps
 * CLI prewarm usage strictly isolated from real user caps.
 */
export async function reserveTtsQuotaSlot(params: {
  model: AllowedGeminiModel;
  task: string;
  userId: string | null;
  keySource: AiUsageKeySource | "none";
  cap: number;
}): Promise<QuotaReservation> {
  assertAllowedModel(params.model);
  if (params.keySource !== "byok") {
    return {
      allowed: false,
      configError: true,
      reason: BYOK_REQUIRED_MESSAGE,
    };
  }

  const cap = Math.max(0, Math.floor(params.cap));
  if (cap <= 0) {
    return {
      allowed: false,
      reason: limitReachedReason(params.model, getQuotaLimits()),
    };
  }

  const db = getDb();
  const date = todayIsoDate();
  const lockScope = params.userId ?? "cli";
  const lockKey = `${date}:${params.model}:${lockScope}`;
  const userFilter = params.userId
    ? sql`AND user_id = ${params.userId}::uuid`
    : sql`AND user_id IS NULL`;

  const result = await db.execute<{ id: string }>(sql`
    WITH lock AS MATERIALIZED (
      SELECT pg_advisory_xact_lock(hashtext(${lockKey}::text)) AS locked
    )
    INSERT INTO ai_usage_log (
      user_id,
      date,
      model,
      task,
      key_source,
      input_tokens,
      output_tokens,
      cached,
      latency_ms,
      status
    )
    SELECT
      ${params.userId}::uuid,
      ${date}::text,
      ${params.model}::text,
      ${params.task}::text,
      'byok',
      0,
      0,
      false,
      0,
      'reserved'
    FROM lock
    WHERE (
      SELECT count(*)::int
      FROM ai_usage_log
      WHERE date = ${date}::text
        AND model = ${params.model}::text
        AND cached = false
        ${userFilter}
        AND (
          status IN ('ok', 'error')
          OR (status = 'reserved' AND created_at >= now() - interval '5 minutes')
        )
    ) < ${cap}::int
    RETURNING id
  `);

  const slotId = result.rows[0]?.id;
  if (!slotId) {
    return {
      allowed: false,
      reason: `Daily TTS cap (${cap}) reached.`,
    };
  }
  return { allowed: true, slotId };
}

export async function finalizeQuotaSlot(
  slotId: string | null,
  params: {
    status: "ok" | "error";
    inputTokens?: number;
    outputTokens?: number;
    latencyMs?: number;
  }
): Promise<void> {
  if (!slotId) return;
  try {
    const db = getDb();
    await db
      .update(schema.aiUsageLog)
      .set({
        status: params.status,
        inputTokens: params.inputTokens ?? 0,
        outputTokens: params.outputTokens ?? 0,
        latencyMs: params.latencyMs ?? 0,
      })
      .where(eq(schema.aiUsageLog.id, slotId));
  } catch (err) {
    console.error("finalizeQuotaSlot failed:", err);
  }
}

/**
 * Releases a reserved slot ONLY for local pre-send config/setup failures where
 * no remote API call could have been billed.
 */
export async function refundQuotaSlot(
  slotId: string | null,
  reasonStatus: "config_error" = "config_error"
): Promise<void> {
  if (!slotId) return;
  try {
    const db = getDb();
    await db
      .update(schema.aiUsageLog)
      .set({ status: reasonStatus })
      .where(eq(schema.aiUsageLog.id, slotId));
  } catch (err) {
    console.error("refundQuotaSlot failed:", err);
  }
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

export const EXPIRED_CACHE_PRUNE_PROBABILITY = 0.01;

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

  if (Math.random() < EXPIRED_CACHE_PRUNE_PROBABILITY) {
    void pruneExpiredCache().catch((err) => {
      console.error("pruneExpiredCache failed:", err);
    });
  }
}

export async function logAiUsage(params: {
  userId?: string | null;
  model: AllowedGeminiModel;
  task: string;
  keySource?: AiUsageKeySource;
  inputTokens?: number;
  outputTokens?: number;
  cached?: boolean;
  latencyMs?: number;
  status?: AiUsageStatus;
}): Promise<void> {
  try {
    const db = getDb();
    await db.insert(schema.aiUsageLog).values({
      userId: params.userId ?? null,
      date: todayIsoDate(),
      model: params.model,
      task: params.task,
      keySource: params.keySource ?? "server",
      inputTokens: params.inputTokens ?? 0,
      outputTokens: params.outputTokens ?? 0,
      cached: params.cached ?? false,
      latencyMs: params.latencyMs ?? 0,
      status: params.status ?? "ok",
    });
  } catch (err) {
    console.error("logAiUsage failed:", err);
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
