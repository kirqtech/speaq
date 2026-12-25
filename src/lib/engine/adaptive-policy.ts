import { estimateRetrievability } from "@/lib/fsrs/scheduler";
import { errorTagsForGrammarTag } from "@/lib/arabic/diagnostics";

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

/**
 * Computes an RL/UCB-inspired weakness priority score for every lexeme so the
 * learner spends time on their exact memory gaps and unrecovered error patterns.
 */
export function computeAdaptivePriority(params: {
  item: AdaptiveCandidate;
  cards: FsrsSnapshot[];
  activeErrorTags: Set<string>;
  avgLatencyMs?: number;
  now?: Date;
}): number {
  const { item, cards, activeErrorTags, avgLatencyMs = 0, now = new Date() } = params;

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

  // Missing production or plain-reading track bonus (forces all 3 tracks!)
  const missingTracks = ["recognition", "production", "reading_plain"].filter((s) => !seenSkills.has(s)).length;
  const trackBonus = missingTracks * 0.65;

  // Active unrecovered error-tag boost (wired via GRAMMAR_TAG_TO_ERROR_TAGS!)
  let errorTagBoost = 0;
  const mappedTags = errorTagsForGrammarTag(item.grammarTag);
  if (mappedTags.some((t) => activeErrorTags.has(t))) errorTagBoost += 2.2;
  if (item.grammarTag && activeErrorTags.has(item.grammarTag)) errorTagBoost += 2.2;
  if (item.pos === "verb" && activeErrorTags.has("prefix_verb")) errorTagBoost += 1.2;
  if ((item.pos === "pseudo_verb" || item.pos === "pronoun") && activeErrorTags.has("suffix_pronoun")) {
    errorTagBoost += 1.2;
  }

  return Number(
    (
      forgettingPressure +
      lapsePressure +
      accuracyPressure +
      latencyPenalty +
      trackBonus +
      errorTagBoost
    ).toFixed(3)
  );
}

/**
 * True 3-track mastery check: a lexeme counts as mastered only when ALL 3
 * tracks (recognition + production + reading_plain) hit stability >= 5d & reps >= 2.
 */
export function isTrueMastered(cards: FsrsSnapshot[]): boolean {
  const bySkill = new Map<string, FsrsSnapshot>();
  for (const c of cards) bySkill.set(c.skill, c);
  return (["recognition", "production", "reading_plain"] as const).every((s) => {
    const c = bySkill.get(s);
    return Boolean(c && c.stability >= 5 && c.reps >= 2);
  });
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
