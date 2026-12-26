import { DefaultScheduler, Rating, type Grade } from "ts-fsrs";

export { Rating };
export type FSRSCardSkill = "recognition" | "production" | "reading_plain" | "listening";

let schedulerPromise: ReturnType<typeof DefaultScheduler<"FSRS-6">> | null = null;

export async function getFsrsScheduler() {
  if (!schedulerPromise) {
    schedulerPromise = DefaultScheduler({ version: "FSRS-6" });
  }
  return schedulerPromise;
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
    if (typeof val === "string" || typeof val === "number") {
      copy[key] = new Date(val);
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

export function ratingFromOutcome(params: {
  wasCorrect: boolean;
  usedHint: boolean;
  responseMs: number;
  isRecognitionMc?: boolean;
}): Grade {
  if (!params.wasCorrect) return Rating.Again;
  if (params.usedHint) return Rating.Hard;
  // Recognition MC clicks should never auto-promote to Easy just for clicking fast!
  if (params.isRecognitionMc) return Rating.Good;
  if (params.responseMs > 0 && params.responseMs <= 3800) return Rating.Easy;
  return Rating.Good;
}

/**
 * Creates a neutral unreviewed FSRS card snapshot when a learner reads a teach_card
 * for the first time — avoids poisoning difficulty/reps with a fake Rating.Hard!
 */
export async function createIntroducedCardSnapshot(now = new Date()) {
  const scheduler = await getFsrsScheduler();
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
}): Promise<SerializedFsrsResult> {
  const now = params.now ?? new Date();
  const scheduler = await getFsrsScheduler();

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

export function estimateRetrievability(params: {
  stability: number;
  lastReviewAt: Date | null;
  now?: Date;
}): number {
  if (!params.lastReviewAt || params.stability <= 0) return 0;
  const now = params.now ?? new Date();
  const elapsedDays = Math.max(0, (now.getTime() - params.lastReviewAt.getTime()) / (1000 * 60 * 60 * 24));
  // Standard FSRS power-law forgetting approximation (factor 19/81, decay -0.5)
  const r = Math.pow(1 + (19 / 81) * (elapsedDays / params.stability), -0.5);
  return Math.max(0, Math.min(1, r));
}
