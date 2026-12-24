import { DefaultScheduler, Rating, type Card, type ReviewLog } from "ts-fsrs";

export { Rating };
export type FSRSCardSkill = "recognition" | "production" | "reading_plain";

let schedulerPromise: ReturnType<typeof DefaultScheduler> | null = null;

export async function getFsrsScheduler() {
  if (!schedulerPromise) {
    schedulerPromise = DefaultScheduler();
  }
  return schedulerPromise;
}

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

export function reviveDateFields(raw: Record<string, unknown> | null | undefined): Card | null {
  if (!raw || typeof raw !== "object") return null;
  const copy: Record<string, unknown> = { ...raw };
  for (const key of ["dueAt", "lastReviewAt", "due", "last_review"]) {
    const val = copy[key];
    if (typeof val === "string" || typeof val === "number") {
      copy[key] = new Date(val);
    }
  }
  return copy as unknown as Card;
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
}): Rating {
  if (!params.wasCorrect) return Rating.Again;
  if (params.usedHint) return Rating.Hard;
  if (params.responseMs > 0 && params.responseMs <= 3800) return Rating.Easy;
  return Rating.Good;
}

export async function scheduleFsrsReview(params: {
  existingRawCard?: Record<string, unknown> | null;
  previousHarakatStage?: number;
  grade: Rating;
  now?: Date;
}): Promise<SerializedFsrsResult> {
  const now = params.now ?? new Date();
  const scheduler = await getFsrsScheduler();

  const currentCard = reviveDateFields(params.existingRawCard) ?? scheduler.newCard({ now });
  const result = scheduler.review({
    card: currentCard,
    grade: params.grade as Exclude<Rating, Rating.Manual>,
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
  const learningSteps = Number(c.learningSteps ?? c.learning_steps ?? 0);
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
    fsrsLog: toJsonSafe(log as ReviewLog),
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
