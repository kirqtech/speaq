export const ERROR_MASTERY_MIN_STREAK = 3;
export const ERROR_MASTERY_MIN_DISTINCT_DAYS = 2;
export const ERROR_MASTERY_MIN_PRODUCTIVE = 1;

/**
 * Exercise kinds that require active production / construction rather than
 * pure multiple-choice recognition.
 */
export const PRODUCTIVE_EXERCISE_KINDS = new Set<string>([
  "type_arabizi",
  "type_arabic",
  "type_target",
  "tile_build",
  "morphology_snap",
  "free_translate",
  "dictation_arabizi",
  "dictation",
  "clitic_surgery",
]);

export function isProductiveExerciseKind(kind: string): boolean {
  return PRODUCTIVE_EXERCISE_KINDS.has(kind);
}

export interface ErrorMasteryState {
  recoveryStreak: number;
  distinctDaysCorrect: number;
  lastCorrectDate: string | null;
  productiveCorrectCount: number;
  cured: boolean;
}

/**
 * Computes the next `user_error_mastery` state after a graded attempt.
 * Curing requires:
 *  - >= 3 unhinted first-try correct answers
 *  - across >= 2 distinct calendar days
 *  - including >= 1 productive/build item (not solely MC recognition)
 */
export function computeNextErrorMastery(
  prev: Partial<ErrorMasteryState> | null | undefined,
  params: {
    wasCorrect: boolean;
    effectiveHintLevel: number;
    exerciseKind: string;
    todayIso: string;
    isRetry?: boolean;
  }
): ErrorMasteryState {
  const current: ErrorMasteryState = {
    recoveryStreak: Math.max(0, prev?.recoveryStreak ?? 0),
    distinctDaysCorrect: Math.max(0, prev?.distinctDaysCorrect ?? 0),
    lastCorrectDate: prev?.lastCorrectDate ?? null,
    productiveCorrectCount: Math.max(0, prev?.productiveCorrectCount ?? 0),
    cured: Boolean(prev?.cured),
  };

  if (params.isRetry || params.exerciseKind === "teach_card") {
    return current;
  }

  if (!params.wasCorrect) {
    return {
      recoveryStreak: 0,
      distinctDaysCorrect: 0,
      lastCorrectDate: null,
      productiveCorrectCount: 0,
      cured: false,
    };
  }

  // Only unhinted first-try correct answers advance error recovery.
  if (params.effectiveHintLevel > 0) {
    return current;
  }

  const recoveryStreak = current.recoveryStreak + 1;
  const distinctDaysCorrect =
    params.todayIso && params.todayIso !== current.lastCorrectDate
      ? current.distinctDaysCorrect + 1
      : current.distinctDaysCorrect;
  const productiveCorrectCount =
    current.productiveCorrectCount + (isProductiveExerciseKind(params.exerciseKind) ? 1 : 0);

  const cured =
    recoveryStreak >= ERROR_MASTERY_MIN_STREAK &&
    distinctDaysCorrect >= ERROR_MASTERY_MIN_DISTINCT_DAYS &&
    productiveCorrectCount >= ERROR_MASTERY_MIN_PRODUCTIVE;

  return {
    recoveryStreak,
    distinctDaysCorrect,
    lastCorrectDate: params.todayIso || current.lastCorrectDate,
    productiveCorrectCount,
    cured,
  };
}

/**
 * Returns calm, honest progress copy for an error tag in Progress / Stats.
 */
export function formatErrorMasteryStatus(row: {
  cured: boolean;
  recoveryStreak: number;
  distinctDaysCorrect?: number;
  productiveCorrectCount?: number;
}): string {
  if (row.cured) return "Cleared";
  const streak = Math.max(0, row.recoveryStreak);
  if (streak === 0) return "Needs practice";

  const clampedStreak = Math.min(ERROR_MASTERY_MIN_STREAK, streak);
  const days = Math.max(0, row.distinctDaysCorrect ?? 0);
  const productive = Math.max(0, row.productiveCorrectCount ?? 0);

  const needs: string[] = [];
  const remainingDays = Math.max(0, ERROR_MASTERY_MIN_DISTINCT_DAYS - days);
  if (remainingDays > 0) {
    needs.push(`${remainingDays} more ${remainingDays === 1 ? "day" : "days"}`);
  }
  if (productive < ERROR_MASTERY_MIN_PRODUCTIVE) {
    needs.push("1 build item");
  }

  const base = `Practicing · ${clampedStreak}/${ERROR_MASTERY_MIN_STREAK}`;
  return needs.length > 0 ? `${base} (needs ${needs.join(" & ")})` : base;
}
