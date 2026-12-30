import type {
  EitCheckpointDTO,
  EitItemDTO,
  EitSelfScore,
  EitTrendPointDTO,
} from "@/lib/types-curriculum";

export interface EitScoreSummary {
  totalItems: number;
  scoredCount: number;
  cleanCount: number;
  partialCount: number;
  missedCount: number;
  skippedCount: number;
  /** Weighted score percentage: clean = 2 pts, partial = 1 pt, missed = 0 pts over scoredCount * 2. */
  scorePct: number;
  /** True if at least one item was self-checked or AI-reviewed. */
  hasScores: boolean;
  /** Non-blocking placement hint when launched as a placement shortcut. */
  placementRecommendation: {
    action: "ready_to_advance" | "review_band" | "start_earlier";
    label: string;
    detail: string;
  };
}

export function scoreEitCheckpoint(
  items: readonly EitItemDTO[],
  scoresByItemId: Record<string, EitSelfScore | undefined>,
  options?: { milestoneNumber?: number; cefrBand?: string }
): EitScoreSummary {
  let cleanCount = 0;
  let partialCount = 0;
  let missedCount = 0;
  let skippedCount = 0;

  for (const item of items) {
    const score = scoresByItemId[item.id];
    if (score === "clean") cleanCount += 1;
    else if (score === "partial") partialCount += 1;
    else if (score === "missed") missedCount += 1;
    else skippedCount += 1;
  }

  const scoredCount = cleanCount + partialCount + missedCount;
  const maxPoints = scoredCount * 2;
  const earnedPoints = cleanCount * 2 + partialCount;
  const scorePct = maxPoints > 0 ? Math.round((earnedPoints / maxPoints) * 100) : 0;

  const bandLabel = options?.cefrBand ? ` ${options.cefrBand}` : "";
  const milestoneLabel = options?.milestoneNumber
    ? `Checkpoint ${String(options.milestoneNumber).padStart(2, "0")}`
    : "this checkpoint";

  let placementRecommendation: EitScoreSummary["placementRecommendation"];
  if (scoredCount === 0) {
    placementRecommendation = {
      action: "review_band",
      label: "No items scored yet",
      detail: "Retry a few items whenever you're ready — this check never blocks your path.",
    };
  } else if (scorePct >= 80) {
    placementRecommendation = {
      action: "ready_to_advance",
      label: `Comfortable at${bandLabel}`,
      detail: `Strong spoken recall on ${milestoneLabel}. Feel free to continue forward or jump ahead.`,
    };
  } else if (scorePct >= 50) {
    placementRecommendation = {
      action: "review_band",
      label: `Close — light review helps`,
      detail: `You caught most key words in ${milestoneLabel}. A quick pass over the missed items will lock it in.`,
    };
  } else {
    placementRecommendation = {
      action: "start_earlier",
      label: `Worth warming up earlier`,
      detail: `Starting a unit or two earlier in this band will make these phrases feel much more automatic.`,
    };
  }

  return {
    totalItems: items.length,
    scoredCount,
    cleanCount,
    partialCount,
    missedCount,
    skippedCount,
    scorePct,
    hasScores: scoredCount > 0,
    placementRecommendation,
  };
}

/**
 * Recommends the best placement checkpoint to start from when a learner takes the
 * optional placement shortcut on a track.
 */
export function selectPlacementCheckpoint(
  checkpoints: readonly EitCheckpointDTO[],
  completedUnitNumbers: readonly number[] = []
): EitCheckpointDTO | null {
  if (checkpoints.length === 0) return null;
  if (completedUnitNumbers.length === 0) {
    return checkpoints[0] ?? null;
  }
  const maxCompleted = Math.max(...completedUnitNumbers);
  // Pick the nearest checkpoint at or just ahead of the learner's frontier.
  const upcoming = checkpoints.find((cp) => cp.unitNumber >= maxCompleted);
  return upcoming ?? checkpoints[checkpoints.length - 1] ?? null;
}

/**
 * Extracts normalized EIT trend points from `learning_sessions` rows where
 * `mode === "eit_checkpoint"`.
 */
export function extractEitTrendPoints(
  sessions: ReadonlyArray<{
    id: string;
    mode: string;
    accuracyPct: number;
    completedAt: Date | string | null;
    startedAt: Date | string;
    summary: Record<string, unknown> | null;
  }>
): EitTrendPointDTO[] {
  const points: EitTrendPointDTO[] = [];

  for (const s of sessions) {
    if (s.mode !== "eit_checkpoint") continue;
    const sum = s.summary ?? {};
    const timestamp = s.completedAt ?? s.startedAt;
    const completedAt =
      timestamp instanceof Date ? timestamp.toISOString() : String(timestamp);

    points.push({
      sessionId: s.id,
      checkpointId: typeof sum.checkpointId === "string" ? sum.checkpointId : null,
      unitId: typeof sum.unitId === "string" ? sum.unitId : null,
      milestoneNumber:
        typeof sum.milestoneNumber === "number" ? sum.milestoneNumber : null,
      cefrBand: typeof sum.cefrBand === "string" ? sum.cefrBand : null,
      scorePct: Math.max(
        0,
        Math.min(
          100,
          Math.round(
            typeof sum.scorePct === "number" && Number.isFinite(sum.scorePct)
              ? sum.scorePct
              : Number(s.accuracyPct) || 0
          )
        )
      ),
      cleanCount: typeof sum.cleanCount === "number" ? sum.cleanCount : 0,
      partialCount: typeof sum.partialCount === "number" ? sum.partialCount : 0,
      missedCount: typeof sum.missedCount === "number" ? sum.missedCount : 0,
      skippedCount: typeof sum.skippedCount === "number" ? sum.skippedCount : 0,
      scoredCount: typeof sum.scoredCount === "number" ? sum.scoredCount : 0,
      aiReviewedCount:
        typeof sum.aiReviewedCount === "number" ? sum.aiReviewedCount : 0,
      isPlacementShortcut: Boolean(sum.isPlacementShortcut),
      completedAt,
    });
  }

  return points.sort((a, b) => a.completedAt.localeCompare(b.completedAt));
}
