import { estimateRetrievability } from "@/lib/fsrs/scheduler";
import { getDiagnosticsForTrack } from "@/lib/languages/registry";
import type { PackFeatures } from "@/lib/languages/types";

export interface FsrsSnapshot {
  lexemeId: string;
  skill: string;
  stability: number;
  lapses: number;
  reps: number;
  lastReviewAt: Date | null;
  harakatStage: number;
  totalCorrect: number;
  totalWrong: number;
}

export interface AdaptiveCandidate {
  id: string;
  grammarTag?: string | null;
  root?: string | null;
  pos?: string | null;
  a1Tier: number;
  frequencyRank: number;
}

/**
 * Strict pass thresholds per stage — no brute-force 60% guessing!
 */
export function getStagePassThreshold(stageNumber: number, mode: string): number {
  if (mode === "placement") return 85;
  if (stageNumber <= 1) return 75;
  if (stageNumber === 2) return 80;
  if (stageNumber === 3) return 80;
  if (stageNumber === 4) return 85;
  return 80; // Stage 5 synthesis
}

export const STAGE_LABELS: Record<number, { short: string; name: string; focus: string }> = {
  1: { short: "Learn", name: "Learn & Recognize", focus: "Bite-sized waves: teach first, then warm recognition & recall" },
  2: { short: "Build", name: "Morphology & Build", focus: "Tiles, suffix snaps, unit-matched verbs & guided typing" },
  3: { short: "Spiral", name: "Spiral Reinforcement", focus: "Current skill + weak already-seen review + introduced Tier-2" },
  4: { short: "Plain", name: "Street Reading", focus: "Adaptive harakat fade, fixed cloze & speed recall (85% gate)" },
  5: { short: "Produce", name: "Real Production", focus: "Scaffolded free recall & translation with live coaching" },
};

export function getStageLabel(
  stage: number,
  features?: Pick<PackFeatures, "hasHarakatFading" | "hasMorphologyLab">
): { short: string; name: string; focus: string } {
  if (stage === 2 && features && !features.hasMorphologyLab) {
    return {
      short: "Build",
      name: "Build & Apply",
      focus: "Phrase tiles, verb forms & guided typing from the unit",
    };
  }
  if (stage === 4 && features && !features.hasHarakatFading) {
    return {
      short: "Speed",
      name: "Fluency & Recall",
      focus: "Context cloze, speed recall & active phrasing (85% gate)",
    };
  }
  return STAGE_LABELS[stage] ?? STAGE_LABELS[1]!;
}

export interface ReviewLogSnapshot {
  lexemeId: string;
  wasCorrect: boolean;
  responseMs?: number | null;
  hintLevelUsed?: number | null;
  createdAt: Date;
}

export interface LexemeReinforcement {
  totalReviews: number;
  cleanRecalls: number;
  hintedReviews: number;
  hintRate: number;
  recentHintRate: number;
  distinctDays: number;
  isSolidlyLearned: boolean;
  reinforcementPriority: number;
}

const SOLID_MIN_CLEAN_RECALLS = 3;
const SOLID_MIN_DISTINCT_DAYS = 2;
const SOLID_MAX_HINT_RATE = 0.25;
const SOLID_MAX_RECENT_HINT_RATE = 0.2;

/**
 * Computes per-lexeme reinforcement strength and hint dependence from reviewLogs.
 * Seeing a word 2-3 times in one day (or with hints) does NOT count as solidly learned.
 */
export function computeLexemeReinforcement(
  logs: ReviewLogSnapshot[]
): LexemeReinforcement {
  const totalReviews = logs.length;
  if (totalReviews === 0) {
    return {
      totalReviews: 0,
      cleanRecalls: 0,
      hintedReviews: 0,
      hintRate: 0,
      recentHintRate: 0,
      distinctDays: 0,
      isSolidlyLearned: false,
      reinforcementPriority: 0,
    };
  }

  let cleanRecalls = 0;
  let hintedReviews = 0;
  let correctCount = 0;
  const days = new Set<string>();

  for (const log of logs) {
    const hintLevel =
      typeof log.hintLevelUsed === "number" && Number.isFinite(log.hintLevelUsed)
        ? Math.max(0, Math.min(3, Math.round(log.hintLevelUsed)))
        : 0;
    const usedHint = hintLevel > 0;
    if (usedHint) hintedReviews += 1;
    if (log.wasCorrect) {
      correctCount += 1;
      if (!usedHint) cleanRecalls += 1;
    }
    if (log.createdAt instanceof Date && Number.isFinite(log.createdAt.getTime())) {
      days.add(log.createdAt.toISOString().slice(0, 10));
    }
  }

  const hintRate = Number((hintedReviews / totalReviews).toFixed(3));

  // Recent window (most recent 6 attempts, sorted newest first)
  const sortedRecent = [...logs]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 6);
  let recentHintSum = 0;
  for (const log of sortedRecent) {
    const hintLevel =
      typeof log.hintLevelUsed === "number" && Number.isFinite(log.hintLevelUsed)
        ? Math.max(0, Math.min(3, Math.round(log.hintLevelUsed)))
        : 0;
    if (hintLevel >= 3) recentHintSum += 1;
    else if (hintLevel === 2) recentHintSum += 0.85;
    else if (hintLevel === 1) recentHintSum += 0.5;
  }
  const recentHintRate = Number(
    Math.min(1, recentHintSum / Math.max(1, sortedRecent.length)).toFixed(3)
  );

  const distinctDays = days.size;
  const accuracy = correctCount / totalReviews;

  const isSolidlyLearned =
    cleanRecalls >= SOLID_MIN_CLEAN_RECALLS &&
    distinctDays >= SOLID_MIN_DISTINCT_DAYS &&
    hintRate <= SOLID_MAX_HINT_RATE &&
    recentHintRate <= SOLID_MAX_RECENT_HINT_RATE;

  const hintPressure = hintRate * 3.0 + recentHintRate * 2.5;
  const fragilityPressure = (1 - accuracy) * 2.5;
  const exposureGap =
    (distinctDays < SOLID_MIN_DISTINCT_DAYS ? 1.5 : 0) +
    (totalReviews < SOLID_MIN_CLEAN_RECALLS ? 1.0 : 0);
  const solidDiscount = isSolidlyLearned ? 2.0 : 0;

  const reinforcementPriority = Number(
    Math.max(0, hintPressure + fragilityPressure + exposureGap - solidDiscount).toFixed(3)
  );

  return {
    totalReviews,
    cleanRecalls,
    hintedReviews,
    hintRate,
    recentHintRate,
    distinctDays,
    isSolidlyLearned,
    reinforcementPriority,
  };
}

export interface LeechStatus {
  isLeech: boolean;
  lapses: number;
  recentMisses: number;
  reason: "high_lapses" | "recent_misses" | null;
}

const LEECH_LAPSE_THRESHOLD = 4;
const LEECH_RECENT_MISS_THRESHOLD = 3;
const LEECH_RECENT_WINDOW = 6;

/**
 * Detects leech cards (repeatedly forgotten items) so the session engine and UI
 * can shift strategy (mnemonic/contrast/morphology) instead of spamming harder.
 */
export function computeLeechStatus(params: {
  card: Pick<FsrsSnapshot, "lapses">;
  recentLogs?: Array<{ wasCorrect: boolean }>;
}): LeechStatus {
  const lapses = Math.max(0, params.card.lapses);
  const windowLogs = params.recentLogs ? params.recentLogs.slice(0, LEECH_RECENT_WINDOW) : [];
  const recentMisses = windowLogs.filter((l) => !l.wasCorrect).length;
  if (lapses >= LEECH_LAPSE_THRESHOLD) {
    return { isLeech: true, lapses, recentMisses, reason: "high_lapses" };
  }
  if (recentMisses >= LEECH_RECENT_MISS_THRESHOLD) {
    return { isLeech: true, lapses, recentMisses, reason: "recent_misses" };
  }
  return { isLeech: false, lapses, recentMisses, reason: null };
}

export function isLeechCard(
  card: Pick<FsrsSnapshot, "lapses">,
  recentLogs?: Array<{ wasCorrect: boolean }>
): boolean {
  return computeLeechStatus({ card, recentLogs }).isLeech;
}

/**
 * Returns the set of lexeme IDs flagged as leeches from FSRS card snapshots and
 * newest-first review logs. Used by `session/start` to prioritize repair drills.
 */
export function findLeechLexemeIds(
  cards: Array<{ lexemeId: string | null; lapses: number }>,
  logsByLex: Map<string, Array<{ wasCorrect: boolean }>>
): Set<string> {
  const leeches = new Set<string>();
  for (const card of cards) {
    if (!card.lexemeId || leeches.has(card.lexemeId)) continue;
    if (isLeechCard(card, logsByLex.get(card.lexemeId))) {
      leeches.add(card.lexemeId);
    }
  }
  return leeches;
}

/**
 * Moves leech cards to the front of an already-prioritized review queue while
 * preserving relative ordering inside both partitions.
 */
export function prioritizeLeechCards<T extends { lexemeId: string }>(
  cards: T[],
  leechLexIds: Set<string>
): T[] {
  if (leechLexIds.size === 0) return cards;
  const leeches: T[] = [];
  const normal: T[] = [];
  for (const card of cards) {
    if (leechLexIds.has(card.lexemeId)) leeches.push(card);
    else normal.push(card);
  }
  return [...leeches, ...normal];
}

/**
 * Orders due review cards by blending overdue age with fragility/hint-rate
 * so fragile words surface promptly while long-overdue solid words never
 * permanently starve behind recent fragile items.
 */
export function prioritizeReviewCards<T extends { lexemeId: string; dueAt?: Date }>(
  cards: T[],
  reinforcementByLex: Map<string, LexemeReinforcement>,
  options?: { now?: Date }
): T[] {
  let maxDueMs = 0;
  if (options?.now) {
    maxDueMs = options.now.getTime();
  } else {
    for (const c of cards) {
      const t = c.dueAt?.getTime() ?? 0;
      if (t > maxDueMs) maxDueMs = t;
    }
  }

  const score = (c: T): number => {
    const fragility = reinforcementByLex.get(c.lexemeId)?.reinforcementPriority ?? 1;
    const overdueDays =
      c.dueAt && maxDueMs > 0
        ? Math.max(0, (maxDueMs - c.dueAt.getTime()) / 86_400_000)
        : 0;
    // Cap overdue boost so very stale cards bubble ahead without completely erasing fragility ordering
    const overdueBoost = Math.min(8, overdueDays * 0.6);
    return fragility + overdueBoost;
  };

  return [...cards].sort((a, b) => {
    const diff = score(b) - score(a);
    if (Math.abs(diff) > 0.001) return diff;
    const da = a.dueAt?.getTime() ?? 0;
    const db = b.dueAt?.getTime() ?? 0;
    return da - db;
  });
}

/**
 * Computes an RL/UCB-inspired weakness priority score for every lexeme so the
 * learner spends time on their exact memory gaps and unrecovered error patterns.
 */
export function computeAdaptivePriority(params: {
  item: AdaptiveCandidate;
  cards: FsrsSnapshot[];
  activeErrorTags: Set<string>;
  avgLatencyMs?: number;
  reinforcement?: LexemeReinforcement;
  now?: Date;
  trackId?: string | null;
}): number {
  const {
    item,
    cards,
    activeErrorTags,
    avgLatencyMs = 0,
    reinforcement,
    now = new Date(),
    trackId,
  } = params;

  // Unseen item gets strong exploration bonus, prioritizing core A1 high frequency first
  if (cards.length === 0) {
    const freqBonus = Math.max(0.2, 1.5 - item.frequencyRank / 500);
    const tierBonus = item.a1Tier === 1 ? 1.4 : item.a1Tier === 2 ? 0.8 : 0.4;
    return 2.4 + freqBonus + tierBonus;
  }

  let minRetrievability = 1;
  let totalLapses = 0;
  let totalWrong = 0;
  let totalCorrect = 0;
  const seenSkills = new Set<string>();

  for (const c of cards) {
    seenSkills.add(c.skill);
    totalLapses += c.lapses;
    totalWrong += c.totalWrong;
    totalCorrect += c.totalCorrect;
    if (c.lastReviewAt && c.stability > 0) {
      const r = estimateRetrievability({
        stability: c.stability,
        lastReviewAt: c.lastReviewAt,
        now,
      });
      minRetrievability = Math.min(minRetrievability, r);
    } else {
      minRetrievability = 0;
    }
  }

  const forgettingPressure = (1 - minRetrievability) * 3.2;
  const lapsePressure = Math.min(4, totalLapses * 1.3);
  const errorRate = totalWrong / Math.max(1, totalCorrect + totalWrong);
  const accuracyPressure = errorRate * 2.4;
  const latencyPenalty = avgLatencyMs > 6000 ? 0.75 : avgLatencyMs > 4000 ? 0.35 : 0;

  // Missing track bonus (core 3 carry 0.65 weight; listening gently nudges at 0.45)
  const coreMissing = (["recognition", "production", "reading_plain"] as const).filter(
    (s) => !seenSkills.has(s)
  ).length;
  const listeningMissing = seenSkills.has("listening") ? 0 : 1;
  const trackBonus = coreMissing * 0.65 + listeningMissing * 0.45;

  // Active unrecovered error-tag boost (delegated via active LanguagePack diagnostics!)
  let errorTagBoost = 0;
  const mappedTags = getDiagnosticsForTrack(trackId).errorTagsForGrammarTag(item.grammarTag);
  if (mappedTags.some((t) => activeErrorTags.has(t))) errorTagBoost += 2.2;
  if (item.grammarTag && activeErrorTags.has(item.grammarTag)) errorTagBoost += 2.2;
  if (item.pos === "verb" && activeErrorTags.has("prefix_verb")) errorTagBoost += 1.2;
  if ((item.pos === "pseudo_verb" || item.pos === "pronoun") && activeErrorTags.has("suffix_pronoun")) {
    errorTagBoost += 1.2;
  }

  const hintBoost = reinforcement
    ? reinforcement.hintRate * 1.6 +
      reinforcement.recentHintRate * 1.4 +
      (reinforcement.isSolidlyLearned ? -1.0 : 0.4)
    : 0;

  return Number(
    (
      forgettingPressure +
      lapsePressure +
      accuracyPressure +
      latencyPenalty +
      trackBonus +
      errorTagBoost +
      hintBoost
    ).toFixed(3)
  );
}

export interface LexemeTrackStatus {
  recognition: boolean;
  production: boolean;
  reading_plain: boolean;
  listening: boolean;
  coreThreeMastered: boolean;
  fullFourMastered: boolean;
  allFourMastered: boolean;
  ltrMastered: boolean;
  avgStability: number;
}

const SOLID_STABILITY_DAYS = 5;
const SOLID_MIN_REPS = 2;

export interface TrackMasteryOptions {
  requireListening?: boolean;
  requireReadingPlain?: boolean;
}

/**
 * Canonical mastery helper across all 4 FSRS tracks.
 * A track counts as solid at stability >= 5 days and reps >= 2.
 */
export function getLexemeTrackStatus(
  cards: FsrsSnapshot[],
  _options?: TrackMasteryOptions
): LexemeTrackStatus {
  const bySkill = new Map<string, FsrsSnapshot>();
  let stabilitySum = 0;
  for (const c of cards) {
    bySkill.set(c.skill, c);
    stabilitySum += Math.max(0, c.stability);
  }
  const isSolid = (skill: "recognition" | "production" | "reading_plain" | "listening") => {
    const c = bySkill.get(skill);
    return Boolean(c && c.stability >= SOLID_STABILITY_DAYS && c.reps >= SOLID_MIN_REPS);
  };
  const recognition = isSolid("recognition");
  const production = isSolid("production");
  const reading_plain = isSolid("reading_plain");
  const listening = isSolid("listening");
  const ltrMastered = recognition && production;
  const coreThreeMastered = ltrMastered && reading_plain;
  const fullFourMastered = coreThreeMastered && listening;
  const avgStability = cards.length > 0 ? Number((stabilitySum / cards.length).toFixed(2)) : 0;

  return {
    recognition,
    production,
    reading_plain,
    listening,
    coreThreeMastered,
    fullFourMastered,
    allFourMastered: fullFourMastered,
    ltrMastered,
    avgStability,
  };
}

/**
 * True mastery check backed by getLexemeTrackStatus().
 * Defaults to requiring the core 3 tracks (recognition + production + reading_plain)
 * while allowing callers to require listening or skip reading_plain for LTR tracks.
 */
export function isTrueMastered(
  cards: FsrsSnapshot[],
  options?: {
    requireListening?: boolean;
    requireReadingPlain?: boolean;
    reinforcement?: LexemeReinforcement;
  }
): boolean {
  const status = getLexemeTrackStatus(cards, options);
  const requireReadingPlain = options?.requireReadingPlain ?? true;
  const trackOk = requireReadingPlain
    ? options?.requireListening
      ? status.allFourMastered
      : status.coreThreeMastered
    : options?.requireListening
      ? status.ltrMastered && status.listening
      : status.ltrMastered;
  if (!trackOk) return false;
  if (options?.reinforcement) return options.reinforcement.isSolidlyLearned;
  return true;
}

export interface AxisReadinessInput {
  cards: FsrsSnapshot[];
  passagesCompleted?: number;
  passagesTotal?: number;
  grammarAccuracyPct?: number | null;
  morphologyCompleted?: number;
  morphologyTotal?: number;
  activeErrorCount?: number;
  curedErrorCount?: number;
  voiceSessionsCount?: number;
  avgFluencyScore?: number | null;
  avgPurityScore?: number | null;
  avgVocabReuseScore?: number | null;
  targetLexemeCount?: number;
  now?: Date;
}

export interface AxisReadiness {
  listening: number;
  reading: number;
  recall: number;
  grammar: number;
  speaking: number;
}

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function computeSkillCardReadiness(
  cards: FsrsSnapshot[],
  targetLexemeCount: number | undefined,
  now: Date
): number {
  const reviewed = cards.filter((c) => c.reps >= 1);
  if (reviewed.length === 0) return 0;

  let scoreSum = 0;
  for (const c of reviewed) {
    const stabilityScore = Math.min(1, Math.max(0, c.stability) / 7);
    const retrievability =
      c.lastReviewAt && c.stability > 0
        ? estimateRetrievability({
            stability: c.stability,
            lastReviewAt: c.lastReviewAt,
            now,
          })
        : 0;
    const totalAttempts = c.totalCorrect + c.totalWrong;
    const accuracy = totalAttempts > 0 ? c.totalCorrect / totalAttempts : 0.7;
    scoreSum += 0.45 * stabilityScore + 0.35 * retrievability + 0.2 * accuracy;
  }

  const avgStrength = scoreSum / reviewed.length;
  const coverageFactor =
    targetLexemeCount && targetLexemeCount > 0
      ? 0.35 + 0.65 * Math.min(1, reviewed.length / targetLexemeCount)
      : 1;

  return clampPct(avgStrength * coverageFactor * 100);
}

/**
 * Pure shared formula computing normalized 0..100 readiness scores across the
 * 5 learner axes (listening, reading, recall, grammar, speaking) for Stats & UI.
 */
export function computeAxisReadiness(input: AxisReadinessInput): AxisReadiness {
  const now = input.now ?? new Date();
  const bySkill = new Map<string, FsrsSnapshot[]>();
  for (const c of input.cards) {
    const bucket = bySkill.get(c.skill);
    if (bucket) bucket.push(c);
    else bySkill.set(c.skill, [c]);
  }

  const recognition = computeSkillCardReadiness(
    bySkill.get("recognition") ?? [],
    input.targetLexemeCount,
    now
  );
  const production = computeSkillCardReadiness(
    bySkill.get("production") ?? [],
    input.targetLexemeCount,
    now
  );
  const readingPlain = computeSkillCardReadiness(
    bySkill.get("reading_plain") ?? [],
    input.targetLexemeCount,
    now
  );
  const listening = computeSkillCardReadiness(
    bySkill.get("listening") ?? [],
    input.targetLexemeCount,
    now
  );

  // Reading blends plain-Arabic FSRS readiness (65%) and graded passage completion (35%)
  const reading =
    input.passagesTotal && input.passagesTotal > 0
      ? clampPct(
          readingPlain * 0.65 +
            Math.min(1, Math.max(0, input.passagesCompleted ?? 0) / input.passagesTotal) * 35
        )
      : readingPlain;

  // Recall favors active production (60%) over passive recognition (40%)
  const recall = clampPct(recognition * 0.4 + production * 0.6);

  // Grammar blends available signals dynamically without penalizing missing sources
  let grammarWeighted = 0;
  let grammarWeightTotal = 0;
  if (input.grammarAccuracyPct != null && Number.isFinite(input.grammarAccuracyPct)) {
    grammarWeighted += Math.max(0, Math.min(100, input.grammarAccuracyPct)) * 0.5;
    grammarWeightTotal += 0.5;
  }
  if (input.morphologyTotal && input.morphologyTotal > 0) {
    const morphPct =
      Math.min(1, Math.max(0, input.morphologyCompleted ?? 0) / input.morphologyTotal) * 100;
    grammarWeighted += morphPct * 0.3;
    grammarWeightTotal += 0.3;
  }
  const activeErrors = Math.max(0, input.activeErrorCount ?? 0);
  const curedErrors = Math.max(0, input.curedErrorCount ?? 0);
  if (activeErrors + curedErrors > 0) {
    const curePct = (curedErrors / (activeErrors + curedErrors)) * 100;
    grammarWeighted += curePct * 0.2;
    grammarWeightTotal += 0.2;
  }
  const grammar = grammarWeightTotal > 0 ? clampPct(grammarWeighted / grammarWeightTotal) : 0;

  // Speaking derives from voice session scorecard averages, scaled gently by session count
  const voiceMetrics = [input.avgFluencyScore, input.avgPurityScore, input.avgVocabReuseScore].filter(
    (v): v is number => v != null && Number.isFinite(v)
  );
  let speaking = 0;
  if (voiceMetrics.length > 0 && (input.voiceSessionsCount == null || input.voiceSessionsCount > 0)) {
    const avgVoice = voiceMetrics.reduce((a, b) => a + Math.max(0, Math.min(100, b)), 0) / voiceMetrics.length;
    const experienceFactor =
      input.voiceSessionsCount != null
        ? Math.min(1, 0.55 + 0.15 * Math.min(3, input.voiceSessionsCount))
        : 1;
    speaking = clampPct(avgVoice * experienceFactor);
  }

  return { listening, reading, recall, grammar, speaking };
}

/** Checks whether a learner has genuinely been exposed to a lexeme (introduced or recalled). */
export function isLexemeSeen(cards: FsrsSnapshot[] | undefined): boolean {
  return Boolean(cards && cards.length > 0);
}

/** Checks whether a learner has completed at least one real recall review (reps >= 1). */
export function isLexemeReviewed(cards: FsrsSnapshot[] | undefined): boolean {
  return Boolean(cards && cards.some((c) => c.reps >= 1));
}

/**
 * Sequential unit unlock check: Unit 1 is always unlocked.
 * Unit N unlocks when Unit N-1 has >= 70% stage completion OR was tested out.
 */
export function computeUnitUnlockMap(
  units: Array<{ id: string; unitNumber: number; progressPct: number; testedOutCount: number; skillCount: number }>
): Map<string, boolean> {
  const sorted = [...units].sort((a, b) => a.unitNumber - b.unitNumber);
  const map = new Map<string, boolean>();
  for (let i = 0; i < sorted.length; i += 1) {
    const u = sorted[i]!;
    if (i === 0) {
      map.set(u.id, true);
      continue;
    }
    const prev = sorted[i - 1]!;
    const prevCleared = prev.progressPct >= 70 || (prev.skillCount > 0 && prev.testedOutCount >= prev.skillCount);
    const selfAlreadyStarted = u.progressPct > 0;
    map.set(u.id, prevCleared || selfAlreadyStarted);
  }
  return map;
}

export interface PlacementSkillTarget {
  id: string;
  stageCount: number;
}

export interface PlacementAttempt {
  skillId?: string | null;
  lexemeId?: string | null;
  wasCorrect: boolean;
  hintLevelUsed?: number | null;
}

export interface PlacementSkillOutcome {
  skillId: string;
  testedCount: number;
  correctCount: number;
  accuracyPct: number;
  passed: boolean;
  reason: "passed" | "untested" | "low_coverage" | "low_accuracy";
}

export interface PlacementEvaluationResult {
  overallPassed: boolean;
  allSkillsPassed: boolean;
  overallAccuracyPct: number;
  requiredOverallPct: number;
  minItemsPerSkill: number;
  requiredSkillPct: number;
  passedSkillIds: string[];
  failedSkillIds: string[];
  untestedSkillIds: string[];
  skillOutcomes: PlacementSkillOutcome[];
  correctLexemeIds: string[];
}

/**
 * Evaluates a unit placement / test-out session honestly at the per-skill and
 * per-lexeme level so untested or failed skills are never blindly marked done
 * and untested/missed words are never seeded into FSRS as Rating.Good.
 */
export function evaluatePlacementSkillResults(params: {
  unitSkills: PlacementSkillTarget[];
  attempts: PlacementAttempt[];
  overallAccuracyPct?: number;
  requiredOverallPct?: number;
  minItemsPerSkill?: number;
  requiredSkillPct?: number;
}): PlacementEvaluationResult {
  const requiredOverallPct = params.requiredOverallPct ?? getStagePassThreshold(1, "placement");
  const minItemsPerSkill = params.minItemsPerSkill ?? 2;
  const requiredSkillPct = params.requiredSkillPct ?? 75;

  const uniqueSkillIds: string[] = [];
  const seenSkillIds = new Set<string>();
  for (const s of params.unitSkills) {
    if (!seenSkillIds.has(s.id)) {
      seenSkillIds.add(s.id);
      uniqueSkillIds.push(s.id);
    }
  }

  const skillStats = new Map<string, { tested: number; correct: number }>();
  for (const id of uniqueSkillIds) {
    skillStats.set(id, { tested: 0, correct: 0 });
  }

  const lexemeStats = new Map<string, { correct: number; wrong: number }>();
  let totalAttempts = 0;
  let totalCorrect = 0;

  for (const a of params.attempts) {
    // Ignore heavily hinted attempts (hintLevelUsed >= 2) during placement / test-out
    if (typeof a.hintLevelUsed === "number" && a.hintLevelUsed >= 2) {
      continue;
    }
    totalAttempts += 1;
    if (a.wasCorrect) totalCorrect += 1;

    if (a.skillId) {
      const bucket = skillStats.get(a.skillId);
      if (bucket) {
        bucket.tested += 1;
        if (a.wasCorrect) bucket.correct += 1;
      }
    }

    if (a.lexemeId) {
      const lexBucket = lexemeStats.get(a.lexemeId) ?? { correct: 0, wrong: 0 };
      if (a.wasCorrect) lexBucket.correct += 1;
      else lexBucket.wrong += 1;
      lexemeStats.set(a.lexemeId, lexBucket);
    }
  }

  const overallAccuracyPct =
    params.overallAccuracyPct ??
    (totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0);

  const skillOutcomes: PlacementSkillOutcome[] = [];
  const passedSkillIds: string[] = [];
  const failedSkillIds: string[] = [];
  const untestedSkillIds: string[] = [];

  for (const skillId of uniqueSkillIds) {
    const stats = skillStats.get(skillId) ?? { tested: 0, correct: 0 };
    const accuracyPct =
      stats.tested > 0 ? Math.round((stats.correct / stats.tested) * 100) : 0;

    if (stats.tested === 0) {
      untestedSkillIds.push(skillId);
      skillOutcomes.push({
        skillId,
        testedCount: 0,
        correctCount: 0,
        accuracyPct: 0,
        passed: false,
        reason: "untested",
      });
    } else if (stats.tested < minItemsPerSkill) {
      untestedSkillIds.push(skillId);
      skillOutcomes.push({
        skillId,
        testedCount: stats.tested,
        correctCount: stats.correct,
        accuracyPct,
        passed: false,
        reason: "low_coverage",
      });
    } else if (accuracyPct < requiredSkillPct) {
      failedSkillIds.push(skillId);
      skillOutcomes.push({
        skillId,
        testedCount: stats.tested,
        correctCount: stats.correct,
        accuracyPct,
        passed: false,
        reason: "low_accuracy",
      });
    } else {
      passedSkillIds.push(skillId);
      skillOutcomes.push({
        skillId,
        testedCount: stats.tested,
        correctCount: stats.correct,
        accuracyPct,
        passed: true,
        reason: "passed",
      });
    }
  }

  // Only seed lexemes that were actually tested and answered cleanly without misses.
  const correctLexemeIds: string[] = [];
  for (const [lexemeId, stats] of lexemeStats.entries()) {
    if (stats.correct > 0 && stats.wrong === 0) {
      correctLexemeIds.push(lexemeId);
    }
  }

  const allSkillsPassed =
    uniqueSkillIds.length > 0 && passedSkillIds.length === uniqueSkillIds.length;
  const overallPassed = overallAccuracyPct >= requiredOverallPct && allSkillsPassed;

  return {
    overallPassed,
    allSkillsPassed,
    overallAccuracyPct,
    requiredOverallPct,
    minItemsPerSkill,
    requiredSkillPct,
    passedSkillIds,
    failedSkillIds,
    untestedSkillIds,
    skillOutcomes,
    correctLexemeIds,
  };
}

export interface DailySessionBudget {
  dailyGoalCards: number;
  maxNewPerDay: number;
  todayReviewsCount: number;
  todayNewCount: number;
  remainingGoalBudget: number;
  remainingNewBudget: number;
  newCapReached: boolean;
  /** True when due reviews exceed 2× dailyGoalCards so auto-introducing new words is paused. */
  backlogPaused: boolean;
  /** Threshold (2× dailyGoalCards) above which backlogPaused triggers. */
  backlogThreshold: number;
  /** Recommended share (0..1) of session slots to dedicate to overdue reviews first */
  reviewFirstRatio: number;
  recommendReviewFirst: boolean;
}

/**
 * Computes daily new-card and review budgets from user preferences and today's
 * activity so learners never accidentally drown in 100 new cards in one day
 * while still keeping explicit lessons available when requested.
 */
export function computeDailySessionBudget(params: {
  dailyGoalCards: number;
  todayReviewsCount: number;
  todayNewCount: number;
  dueReviewCount: number;
  maxNewPerDay?: number;
}): DailySessionBudget {
  const dailyGoalCards = Math.max(10, Math.min(200, Math.round(params.dailyGoalCards || 40)));
  const maxNewPerDay = Math.max(
    5,
    Math.round(params.maxNewPerDay ?? Math.min(20, Math.max(6, dailyGoalCards * 0.4)))
  );
  const todayReviewsCount = Math.max(0, Math.round(params.todayReviewsCount));
  const todayNewCount = Math.max(0, Math.round(params.todayNewCount));
  const dueReviewCount = Math.max(0, Math.round(params.dueReviewCount));

  const backlogThreshold = dailyGoalCards * 2;
  const backlogPaused = dueReviewCount > backlogThreshold;

  const remainingGoalBudget = Math.max(0, dailyGoalCards - todayReviewsCount);
  const remainingNewBudget = backlogPaused ? 0 : Math.max(0, maxNewPerDay - todayNewCount);
  const newCapReached = backlogPaused || remainingNewBudget === 0;
  const recommendReviewFirst = backlogPaused || dueReviewCount >= 5;
  const reviewFirstRatio = backlogPaused
    ? 1
    : dueReviewCount >= 20
      ? 0.85
      : dueReviewCount >= 10
        ? 0.75
        : dueReviewCount >= 5
          ? 0.65
          : 0.4;

  return {
    dailyGoalCards,
    maxNewPerDay,
    todayReviewsCount,
    todayNewCount,
    remainingGoalBudget,
    remainingNewBudget,
    newCapReached,
    backlogPaused,
    backlogThreshold,
    reviewFirstRatio,
    recommendReviewFirst,
  };
}

/**
 * Determines whether Latin transliteration (`tr`) should adaptively fade behind
 * a 1-tap "Show tr" peek toggle so intermediate+ learners read real script.
 */
export function shouldFadeTranslit(params: {
  harakatStage?: number;
  stageNumber?: number;
  mode?: "adaptive" | "full" | "plain";
}): boolean {
  if (params.mode === "plain") return true;
  if ((params.stageNumber ?? 0) >= 3) return true;
  if ((params.harakatStage ?? 0) >= 1) return true;
  return false;
}
