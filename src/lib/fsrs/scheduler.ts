import { DefaultScheduler, Rating, type Grade } from "ts-fsrs";
import type { FsrsCardKind, FsrsCardRef } from "./card-key";

export { Rating };
export {
  FSRS_CARD_KINDS,
  FSRS_DRILL_SUBTYPES,
  FSRS_SCENARIO_SUBTYPES,
  MAX_CARD_KEY_LENGTH,
  assertValidCardKey,
  buildDrillResultPayload,
  cardKeyFromRow,
  formatCardKey,
  formatDrillCardKey,
  formatLexemeCardKey,
  formatPatternCardKey,
  formatScenarioCardKey,
  fsrsCardKeySchema,
  fsrsCardKindSchema,
  inferNonLexemeDescriptor,
  isNonLexemeCardKey,
  isValidCardKey,
  parseCardKey,
  resolveCardRef,
  type DrillResultPayloadItem,
  type FsrsCardKind,
  type FsrsCardRef,
  type FsrsDrillSubtype,
  type FsrsScenarioSubtype,
  type ParsedFsrsCardKey,
  type ResolveCardRefResult,
} from "./card-key";
export type FSRSCardSkill = "recognition" | "production" | "reading_plain" | "listening";

/**
 * Pure helper returning canonical polymorphic card fields for `user_fsrs_cards`
 * and `review_logs` inserts/upserts. Keeps `lexemeId` strictly null for non-lexeme
 * cards so FK integrity is preserved across all tracks.
 */
export function toPolymorphicCardColumns(cardRef: FsrsCardRef): {
  cardKind: FsrsCardKind;
  cardKey: string;
  lexemeId: string | null;
} {
  return {
    cardKind: cardRef.cardKind,
    cardKey: cardRef.cardKey,
    lexemeId: cardRef.cardKind === "lexeme" ? cardRef.lexemeId : null,
  };
}

/**
 * Track-specific FSRS-6 target retention (`desiredRetention` in ts-fsrs v6).
 * Lower maintenance on receptive recognition / plain reading; higher target
 * retention on active speaking production and listening comprehension.
 */
export const DESIRED_RETENTION_BY_SKILL: Record<FSRSCardSkill, number> = {
  recognition: 0.85,
  reading_plain: 0.85,
  production: 0.9,
  listening: 0.9,
};

/**
 * Guardrail constants for future per-user FSRS parameter optimization:
 * stay on FSRS-6 global defaults until a learner has logged 200-1,000 reviews.
 */
export const FSRS_OPTIMIZATION_MIN_REVIEWS = 200;
export const FSRS_OPTIMIZATION_TARGET_REVIEWS = 1000;

export function getDesiredRetentionForSkill(skill?: FSRSCardSkill): number {
  if (!skill) return 0.9;
  return DESIRED_RETENTION_BY_SKILL[skill] ?? 0.9;
}

const schedulerPromises = new Map<number, ReturnType<typeof DefaultScheduler<"FSRS-6">>>();

export async function getFsrsScheduler(skill?: FSRSCardSkill) {
  const desiredRetention = getDesiredRetentionForSkill(skill);
  let pending = schedulerPromises.get(desiredRetention);
  if (!pending) {
    pending = DefaultScheduler({
      version: "FSRS-6",
      desiredRetention,
      enableFuzz: true,
      maximumInterval: 180,
    });
    schedulerPromises.set(desiredRetention, pending);
  }
  return pending;
}

type SchedulerInstance = Awaited<ReturnType<typeof getFsrsScheduler>>;
type SchedulerCardInput = Parameters<SchedulerInstance["review"]>[0]["card"];

export type SerializedFsrsResult = {
  state: number;
  dueAt: Date;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  lastReviewAt: Date | null;
  harakatStage: number;
  rawCard: Record<string, unknown>;
  fsrsLog: Record<string, unknown>;
};

export function reviveDateFields(raw: Record<string, unknown> | null | undefined): SchedulerCardInput | null {
  if (!raw || typeof raw !== "object") return null;
  const copy: Record<string, unknown> = { ...raw };
  for (const key of ["dueAt", "lastReviewAt", "due", "last_review"]) {
    const val = copy[key];
    if (val === undefined || val === null) continue;
    const isDueKey = key === "dueAt" || key === "due";
    if (typeof val === "string" || typeof val === "number") {
      const parsed = new Date(val);
      if (Number.isNaN(parsed.getTime())) {
        if (isDueKey) return null;
        delete copy[key];
      } else {
        copy[key] = parsed;
      }
    } else if (val instanceof Date && Number.isNaN(val.getTime())) {
      if (isDueKey) return null;
      delete copy[key];
    } else if (!(val instanceof Date)) {
      if (isDueKey) return null;
      delete copy[key];
    }
  }
  return copy as unknown as SchedulerCardInput;
}

function toJsonSafe(value: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
}

/**
 * Promote/demote adaptive harakat stage based on FSRS stability & accuracy:
 *  - Stage 0: Full harakat (new / fragile)
 *  - Stage 1: Partial harakat (familiar: stability >= 2 days & reps >= 2)
 *  - Stage 2: Plain unvoweled (solid: stability >= 7 days & reps >= 4)
 */
export function computeHarakatStage(params: {
  stability: number;
  reps: number;
  wasCorrect: boolean;
  previousStage: number;
}): number {
  if (!params.wasCorrect) {
    return Math.max(0, params.previousStage - 1);
  }
  if (params.stability >= 7 && params.reps >= 4) return 2;
  if (params.stability >= 2 && params.reps >= 2) return 1;
  return Math.max(0, params.previousStage);
}

/**
 * Safely reads persisted hint level (0..3) from reviewLogs.fsrsLog JSONB.
 * Returns 2 (Hard) when legacy `usedHint: true` is present without `hintLevelUsed`,
 * and 0 when absent.
 */
export function extractHintLevelFromLog(fsrsLog: unknown): 0 | 1 | 2 | 3 {
  if (!fsrsLog || typeof fsrsLog !== "object") return 0;
  const record = fsrsLog as Record<string, unknown>;
  const raw = record.hintLevelUsed;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const clamped = Math.max(0, Math.min(3, Math.round(raw)));
    return clamped as 0 | 1 | 2 | 3;
  }
  if (record.usedHint === true) return 2;
  return 0;
}

/**
 * Safely reads persisted sessionId from reviewLogs.fsrsLog JSONB.
 */
export function extractSessionIdFromLog(fsrsLog: unknown): string | null {
  if (!fsrsLog || typeof fsrsLog !== "object") return null;
  const raw = (fsrsLog as Record<string, unknown>).sessionId;
  return typeof raw === "string" && raw.length > 0 ? raw : null;
}

/**
 * Safely checks whether a reviewLogs.fsrsLog entry represents a retry attempt.
 */
export function isRetryLog(fsrsLog: unknown): boolean {
  if (!fsrsLog || typeof fsrsLog !== "object") return false;
  return (fsrsLog as Record<string, unknown>).isRetry === true;
}

/**
 * Hint- & reinforcement-aware FSRS rating helper.
 *
 * Hint ladder policy:
 * - 0 (clean recall): Good by default; Easy only for fast non-MC recall AND
 *   (when history is provided) only after >= 2 prior reps across >= 2 distinct days.
 * - 1 (nudge): downgrades Easy -> Good, or Good -> Hard if recentHintRate >= 0.4.
 * - 2 (skeleton / heavy hint): caps correct answers at Hard so intervals stay short.
 * - 3 (full answer reveal): grades as Again — the learner didn't recall it cold.
 */
export function computeEffectiveFsrsRating(params: {
  wasCorrect: boolean;
  hintLevel?: number;
  usedHint?: boolean;
  responseMs: number;
  isRecognitionMc?: boolean;
  recentHintRate?: number;
  reps?: number;
  distinctDays?: number;
}): Grade {
  if (!params.wasCorrect) return Rating.Again;

  const hintLevel =
    typeof params.hintLevel === "number" && Number.isFinite(params.hintLevel)
      ? Math.max(0, Math.min(3, Math.round(params.hintLevel)))
      : params.usedHint
        ? 2
        : 0;

  if (hintLevel >= 3) return Rating.Again;
  if (hintLevel === 2) return Rating.Hard;

  // Determine base clean rating
  let rating: Grade;
  if (params.isRecognitionMc) {
    // Recognition MC clicks should never auto-promote to Easy just for clicking fast!
    rating = Rating.Good;
  } else if (params.responseMs > 0 && params.responseMs <= 3800) {
    // Early-exposure guard: when history metrics are supplied, require spaced reps
    // across >= 2 distinct days before allowing Easy intervals.
    const hasHistoryGuard =
      typeof params.reps === "number" || typeof params.distinctDays === "number";
    const enoughSpacedExposure =
      (params.reps ?? 0) >= 2 && (params.distinctDays ?? 0) >= 2;
    rating = !hasHistoryGuard || enoughSpacedExposure ? Rating.Easy : Rating.Good;
  } else {
    rating = Rating.Good;
  }

  if (hintLevel === 1) {
    if (rating === Rating.Easy) return Rating.Good;
    if ((params.recentHintRate ?? 0) >= 0.4) return Rating.Hard;
  }

  return rating;
}

export function ratingFromOutcome(params: {
  wasCorrect: boolean;
  usedHint: boolean;
  hintLevel?: number;
  responseMs: number;
  isRecognitionMc?: boolean;
  recentHintRate?: number;
  reps?: number;
  distinctDays?: number;
}): Grade {
  return computeEffectiveFsrsRating(params);
}

/**
 * Creates a neutral unreviewed FSRS card snapshot when a learner reads a teach_card
 * for the first time — avoids poisoning difficulty/reps with a fake Rating.Hard!
 */
export async function createIntroducedCardSnapshot(now = new Date(), skill?: FSRSCardSkill) {
  const scheduler = await getFsrsScheduler(skill);
  const card = scheduler.newCard({ now }) as unknown as Record<string, unknown>;
  return {
    state: 0,
    dueAt: now,
    stability: 0,
    difficulty: 0,
    elapsedDays: 0,
    scheduledDays: 0,
    learningSteps: 0,
    reps: 0,
    lapses: 0,
    lastReviewAt: null as Date | null,
    harakatStage: 0,
    rawCard: toJsonSafe(card),
  };
}

export async function scheduleFsrsReview(params: {
  existingRawCard?: Record<string, unknown> | null;
  previousHarakatStage?: number;
  grade: Grade;
  now?: Date;
  skill?: FSRSCardSkill;
}): Promise<SerializedFsrsResult> {
  const now = params.now ?? new Date();
  const scheduler = await getFsrsScheduler(params.skill);

  const existing = reviveDateFields(params.existingRawCard);
  const result = existing
    ? scheduler.review({
        card: existing,
        grade: params.grade,
        now,
      })
    : scheduler.review({
        card: scheduler.newCard({ now }) as SchedulerCardInput,
        grade: params.grade,
        now,
      });

  const c = result.card as unknown as Record<string, unknown>;
  const log = result.revlog as unknown as Record<string, unknown>;

  const dueRaw = (c.dueAt ?? c.due ?? now) as Date | string;
  const dueAt = dueRaw instanceof Date ? dueRaw : new Date(dueRaw);
  const lastRaw = (c.lastReviewAt ?? c.last_review ?? now) as Date | string | null;
  const lastReviewAt = lastRaw ? (lastRaw instanceof Date ? lastRaw : new Date(lastRaw)) : null;

  const stability = Number(c.stability ?? 0);
  const difficulty = Number(c.difficulty ?? 0);
  const reps = Number(c.reps ?? 0);
  const lapses = Number(c.lapses ?? 0);
  const state = Number(c.state ?? 0);
  const learningSteps = Number(c.learningStep ?? c.learningSteps ?? c.learning_steps ?? 0);
  const scheduledDays = Math.max(
    0,
    Math.round(
      Number(
        c.scheduledDays ??
          c.scheduled_days ??
          (dueAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      )
    )
  );
  const elapsedDays = Math.max(0, Math.round(Number(c.elapsedDays ?? c.elapsed_days ?? 0)));

  const wasCorrect = params.grade !== Rating.Again;
  const harakatStage = computeHarakatStage({
    stability,
    reps,
    wasCorrect,
    previousStage: params.previousHarakatStage ?? 0,
  });

  return {
    state,
    dueAt,
    stability: Number.isFinite(stability) ? stability : 0,
    difficulty: Number.isFinite(difficulty) ? difficulty : 0,
    elapsedDays,
    scheduledDays,
    learningSteps,
    reps,
    lapses,
    lastReviewAt,
    harakatStage,
    rawCard: toJsonSafe(result.card),
    fsrsLog: toJsonSafe(log),
  };
}

/** FSRS-6 default trainable power-law decay constant (w20). */
export const FSRS6_DECAY = 0.1542;
/** Derived FSRS-6 forgetting curve factor so R(t = S) = 0.9. */
export const FSRS6_FACTOR = Math.pow(0.9, -1 / FSRS6_DECAY) - 1;

export function estimateRetrievability(params: {
  stability: number;
  lastReviewAt: Date | null;
  now?: Date;
}): number {
  if (!params.lastReviewAt || params.stability <= 0) return 0;
  const now = params.now ?? new Date();
  const elapsedDays = Math.max(0, (now.getTime() - params.lastReviewAt.getTime()) / (1000 * 60 * 60 * 24));
  // FSRS-6 power-law forgetting curve using w20 = 0.1542
  const r = Math.pow(1 + FSRS6_FACTOR * (elapsedDays / params.stability), -FSRS6_DECAY);
  return Math.max(0, Math.min(1, r));
}
