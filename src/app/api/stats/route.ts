import { NextResponse } from "next/server";
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import { resolveGeminiKey } from "@/lib/ai/byok";
import { getQuotaStatus } from "@/lib/ai/models";
import { friendlyErrorTag } from "@/lib/copy";
import {
  addIsoDays,
  computeForgivingStreak,
  extractRequestTimeZone,
  resolveLocalIsoDate,
} from "@/lib/date";
import { getPackForTrack, resolveTrackId } from "@/lib/languages/registry";
import {
  computeAxisReadiness,
  getLexemeTrackStatus,
  type FsrsSnapshot,
} from "@/lib/engine/adaptive-policy";
import { formatErrorMasteryStatus } from "@/lib/engine/error-mastery";
import { extractEitTrendPoints } from "@/lib/eit/scoring";

const CANONICAL_SKILLS = [
  "recognition",
  "production",
  "reading_plain",
  "listening",
] as const;

type CanonicalSkill = (typeof CANONICAL_SKILLS)[number];

const SKILL_DISPLAY_LABEL: Record<CanonicalSkill, string> = {
  recognition: "Recognition",
  production: "Recall",
  reading_plain: "Plain reading",
  listening: "Listening",
};

type FocusRecommendation = {
  id: string;
  kind: "skill" | "reviews" | "rule" | "reading" | "voice" | "next_unit";
  title: string;
  detail: string;
  actionLabel: string;
  target: "mistakes" | "today" | "path" | "talk";
};

function roundOneDecimal(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value * 10) / 10;
}

function computeFocusRecommendations(params: {
  skillBreakdown: Array<{
    skill: CanonicalSkill;
    total: number;
    correct: number;
    accuracyPct: number;
    avgResponseMs: number;
  }>;
  overdueCount: number;
  dueTodayCount: number;
  topActiveRule: {
    errorTag: string;
    label: string;
    totalMisses: number;
    recoveryStreak: number;
    statusLabel?: string;
  } | null;
  hasHarakatFading: boolean;
  completedPlain: number;
  totalPassages: number;
  plainStage: number;
  totalCards: number;
  remainingA1: number;
  voiceCount: number;
  avgFluencyScore: number | null;
}): FocusRecommendation[] {
  const recs: FocusRecommendation[] = [];

  if (params.overdueCount > 0 || params.dueTodayCount >= 5) {
    const dueTotal = params.overdueCount + params.dueTodayCount;
    recs.push({
      id: "reviews-due",
      kind: "reviews",
      title:
        params.overdueCount > 0
          ? `Clear ${params.overdueCount} overdue ${params.overdueCount === 1 ? "review" : "reviews"}`
          : `${dueTotal} reviews ready today`,
      detail:
        params.overdueCount > 0
          ? "Clearing overdue cards first keeps your memory intervals stable before adding new words."
          : "A quick review sweep locks in today's scheduled words while recall is still fresh.",
      actionLabel: "Open Today",
      target: "today",
    });
  }

  const weakSkill = params.skillBreakdown
    .filter((s) => (params.hasHarakatFading || s.skill !== "reading_plain") && s.total >= 5 && s.accuracyPct < 85)
    .sort((a, b) => a.accuracyPct - b.accuracyPct || b.total - a.total)[0];

  if (weakSkill) {
    const skillName = SKILL_DISPLAY_LABEL[weakSkill.skill];
    recs.push({
      id: `skill-${weakSkill.skill}`,
      kind: "skill",
      title: `Sharpen ${skillName} (${weakSkill.accuracyPct}%)`,
      detail: `${weakSkill.correct}/${weakSkill.total} correct so far — it's your lowest-accuracy skill and has the fastest payoff.`,
      actionLabel: "Practice weak spots",
      target: "mistakes",
    });
  }

  if (params.topActiveRule) {
    const statusText =
      params.topActiveRule.statusLabel ??
      `${Math.max(1, 3 - Math.min(3, params.topActiveRule.recoveryStreak))} clean checks left`;
    recs.push({
      id: `rule-${params.topActiveRule.errorTag}`,
      kind: "rule",
      title: `Drill "${params.topActiveRule.label}"`,
      detail: `${params.topActiveRule.totalMisses} ${params.topActiveRule.totalMisses === 1 ? "miss" : "misses"} logged · ${statusText}.`,
      actionLabel: "Practice weak spots",
      target: "mistakes",
    });
  }

  if (
    recs.length < 3 &&
    params.hasHarakatFading &&
    params.totalPassages > 0 &&
    params.completedPlain < params.totalPassages
  ) {
    const plainShare = params.totalCards > 0 ? params.plainStage / params.totalCards : 0;
    if (plainShare < 0.5 || params.completedPlain === 0) {
      const remaining = params.totalPassages - params.completedPlain;
      recs.push({
        id: "plain-reading",
        kind: "reading",
        title: "Build plain-script reading fluency",
        detail: `${params.completedPlain}/${params.totalPassages} unvoweled passages complete (${remaining} left). Short plain reads speed up real-world recognition.`,
        actionLabel: "Continue Path",
        target: "path",
      });
    }
  }

  if (recs.length < 2 && (params.voiceCount < 3 || (params.avgFluencyScore != null && params.avgFluencyScore < 75))) {
    recs.push({
      id: "live-call",
      kind: "voice",
      title: params.voiceCount === 0 ? "Try your first live call" : "Take a short speaking session",
      detail:
        params.voiceCount === 0
          ? "Turn passive recall into real spoken speed with a short guided voice call in Talk."
          : "Speaking out loud surfaces phrasing gaps that flashcards miss and raises your fluency score.",
      actionLabel: "Open Talk",
      target: "talk",
    });
  }

  if (recs.length < 2) {
    recs.push({
      id: "next-unit",
      kind: "next_unit",
      title: params.remainingA1 > 0 ? "Advance your next unit" : "Keep your momentum going",
      detail:
        params.remainingA1 > 0
          ? `Your accuracy is strong across active skills — ${params.remainingA1} core words left in A0–A1.`
          : "Everything active looks solid. Move to a new scenario in Path or test yourself in Talk.",
      actionLabel: "Open Path",
      target: "path",
    });
  }

  return recs.slice(0, 3);
}

const GRAMMAR_EXERCISE_TYPES = [
  "verb_drill",
  "morphology_snap",
  "clitic_surgery",
  "contrast_pick",
  "register_swap",
  "cloze",
  "tile_build",
];

function mapCefrBand(band: string): "A0" | "A1" | "A2" | null {
  const upper = band.trim().toUpperCase();
  if (upper.startsWith("A0")) return "A0";
  if (upper.startsWith("A1")) return "A1";
  if (upper.startsWith("A2")) return "A2";
  return null;
}

function utcMondayIso(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diff);
  return d.toISOString().slice(0, 10);
}

export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const prefs = await ensureUserPreferences(user.id);
    const dialectId = resolveTrackId(searchParams.get("dialect"), prefs.activeDialect);

    const db = getDb();
    const today = new Date();
    const tzParam = extractRequestTimeZone(req);
    const todayIso = resolveLocalIsoDate(today, tzParam);
    const start84 = addIsoDays(todayIso, -83);
    const start14 = addIsoDays(todayIso, -13);
    const cutoff14Ms = today.getTime() - 14 * 24 * 60 * 60 * 1000;

    const grammarExerciseFilter = inArray(
      schema.reviewLogs.exerciseType,
      GRAMMAR_EXERCISE_TYPES
    );

    const [
      userCards,
      unitRows,
      tier1Lexemes,
      lexTotalRows,
      forecastRows,
      heatmapRows,
      streakDateRows,
      errorEventAggRows,
      errorMasteryRows,
      plainTrendRows,
      reviewLogAggRows,
      voiceAggRows,
      recentVoiceRows,
      crossLangStudyRows,
      crossLangVoiceRows,
      passageAggRows,
      passageTotalRows,
      morphTotalRows,
      recentSessions,
      eitSessionRows,
      syncHistory,
      quota,
    ] = await Promise.all([
      db
        .select({
          lexemeId: schema.userFsrsCards.lexemeId,
          skill: schema.userFsrsCards.skill,
          stability: schema.userFsrsCards.stability,
          lapses: schema.userFsrsCards.lapses,
          reps: schema.userFsrsCards.reps,
          lastReviewAt: schema.userFsrsCards.lastReviewAt,
          harakatStage: schema.userFsrsCards.harakatStage,
          totalCorrect: schema.userFsrsCards.totalCorrect,
          totalWrong: schema.userFsrsCards.totalWrong,
        })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, dialectId),
            eq(schema.userFsrsCards.cardKind, "lexeme")
          )
        ),
      db
        .select({
          id: schema.units.id,
          cefrBand: schema.units.cefrBand,
          unitNumber: schema.units.unitNumber,
        })
        .from(schema.units)
        .where(eq(schema.units.dialectId, dialectId)),
      db
        .select({
          id: schema.lexemes.id,
          unitId: schema.lexemes.unitId,
        })
        .from(schema.lexemes)
        .where(and(eq(schema.lexemes.dialectId, dialectId), eq(schema.lexemes.a1Tier, 1))),
      db
        .select({
          tier1: sql<number>`count(*) filter (where ${schema.lexemes.a1Tier} = 1)::int`,
          total: sql<number>`count(*)::int`,
        })
        .from(schema.lexemes)
        .where(eq(schema.lexemes.dialectId, dialectId)),
      db
        .select({
          day: sql<string>`to_char(${schema.userFsrsCards.dueAt} at time zone 'UTC', 'YYYY-MM-DD')`,
          count: sql<number>`count(*)::int`,
        })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, dialectId),
            gte(schema.userFsrsCards.reps, 1),
            sql`${schema.userFsrsCards.dueAt} <= now() + interval '14 days'`
          )
        )
        .groupBy(sql`to_char(${schema.userFsrsCards.dueAt} at time zone 'UTC', 'YYYY-MM-DD')`)
        .orderBy(sql`to_char(${schema.userFsrsCards.dueAt} at time zone 'UTC', 'YYYY-MM-DD')`),
      db
        .select({
          date: schema.dailyActivity.date,
          cards: sql<number>`(${schema.dailyActivity.cardsReviewed} + ${schema.dailyActivity.newCardsLearned})::int`,
          lessons: schema.dailyActivity.lessonsCompleted,
          minutes: schema.dailyActivity.minutesStudied,
        })
        .from(schema.dailyActivity)
        .where(
          and(
            eq(schema.dailyActivity.userId, user.id),
            eq(schema.dailyActivity.dialectId, dialectId),
            gte(schema.dailyActivity.date, start84)
          )
        )
        .orderBy(schema.dailyActivity.date),
      db
        .select({
          date: schema.dailyActivity.date,
        })
        .from(schema.dailyActivity)
        .where(
          and(
            eq(schema.dailyActivity.userId, user.id),
            eq(schema.dailyActivity.dialectId, dialectId),
            sql`(${schema.dailyActivity.cardsReviewed} + ${schema.dailyActivity.newCardsLearned}) > 0`
          )
        ),
      db
        .select({
          errorTag: schema.errorEvents.errorTag,
          count: sql<number>`count(*)::int`,
          sampleExplanation: sql<string>`max(${schema.errorEvents.explanation})`,
          lastSeenAt: sql<Date>`max(${schema.errorEvents.createdAt})`,
          recentCount30d: sql<number>`count(*) filter (where ${schema.errorEvents.createdAt} > now() - interval '30 days')::int`,
          recentSampleExplanation30d: sql<string | null>`max(${schema.errorEvents.explanation}) filter (where ${schema.errorEvents.createdAt} > now() - interval '30 days')`,
        })
        .from(schema.errorEvents)
        .where(
          and(
            eq(schema.errorEvents.userId, user.id),
            eq(schema.errorEvents.dialectId, dialectId)
          )
        )
        .groupBy(schema.errorEvents.errorTag),
      db
        .select({
          errorTag: schema.userErrorMastery.errorTag,
          totalMisses: schema.userErrorMastery.totalMisses,
          recoveryStreak: schema.userErrorMastery.recoveryStreak,
          distinctDaysCorrect: schema.userErrorMastery.distinctDaysCorrect,
          lastCorrectDate: schema.userErrorMastery.lastCorrectDate,
          productiveCorrectCount: schema.userErrorMastery.productiveCorrectCount,
          cured: schema.userErrorMastery.cured,
          lastSeenAt: schema.userErrorMastery.lastSeenAt,
        })
        .from(schema.userErrorMastery)
        .where(
          and(
            eq(schema.userErrorMastery.userId, user.id),
            eq(schema.userErrorMastery.dialectId, dialectId)
          )
        )
        .orderBy(
          schema.userErrorMastery.cured,
          desc(schema.userErrorMastery.totalMisses),
          desc(schema.userErrorMastery.lastSeenAt)
        ),
      db
        .select({
          weekStart: sql<string>`to_char(date_trunc('week', ${schema.reviewLogs.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`,
          plainCount: sql<number>`count(*) filter (where ${schema.reviewLogs.skill} = 'reading_plain')::int`,
          totalReviews: sql<number>`count(*)::int`,
        })
        .from(schema.reviewLogs)
        .where(
          and(
            eq(schema.reviewLogs.userId, user.id),
            eq(schema.reviewLogs.dialectId, dialectId),
            sql`${schema.reviewLogs.createdAt} >= now() - interval '56 days'`
          )
        )
        .groupBy(
          sql`to_char(date_trunc('week', ${schema.reviewLogs.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`
        )
        .orderBy(
          sql`to_char(date_trunc('week', ${schema.reviewLogs.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`
        ),
      db
        .select({
          grammarTotal: sql<number>`count(*) filter (where ${grammarExerciseFilter})::int`,
          grammarCorrect: sql<number>`count(*) filter (where ${grammarExerciseFilter} and ${schema.reviewLogs.wasCorrect} = true)::int`,
          morphologyCompleted: sql<number>`count(distinct coalesce(${schema.reviewLogs.cardKey}, ${schema.reviewLogs.lexemeId})) filter (where ${schema.reviewLogs.exerciseType} = 'morphology_snap' and ${schema.reviewLogs.wasCorrect} = true)::int`,
          spacedTotal: sql<number>`count(*) filter (where coalesce((${schema.reviewLogs.fsrsLog}->>'elapsed_days')::numeric, 0) >= 1)::int`,
          spacedCleanCorrect: sql<number>`count(*) filter (where coalesce((${schema.reviewLogs.fsrsLog}->>'elapsed_days')::numeric, 0) >= 1 and ${schema.reviewLogs.wasCorrect} = true and coalesce((${schema.reviewLogs.fsrsLog}->>'hintLevelUsed')::int, 0) = 0)::int`,
          recognitionTotal: sql<number>`count(*) filter (where ${schema.reviewLogs.skill} = 'recognition')::int`,
          recognitionCorrect: sql<number>`count(*) filter (where ${schema.reviewLogs.skill} = 'recognition' and ${schema.reviewLogs.wasCorrect} = true)::int`,
          recognitionAvgResponseMs: sql<number>`round(coalesce(avg(${schema.reviewLogs.responseMs}) filter (where ${schema.reviewLogs.skill} = 'recognition' and ${schema.reviewLogs.responseMs} > 0), 0))::int`,
          productionTotal: sql<number>`count(*) filter (where ${schema.reviewLogs.skill} = 'production')::int`,
          productionCorrect: sql<number>`count(*) filter (where ${schema.reviewLogs.skill} = 'production' and ${schema.reviewLogs.wasCorrect} = true)::int`,
          productionAvgResponseMs: sql<number>`round(coalesce(avg(${schema.reviewLogs.responseMs}) filter (where ${schema.reviewLogs.skill} = 'production' and ${schema.reviewLogs.responseMs} > 0), 0))::int`,
          readingPlainTotal: sql<number>`count(*) filter (where ${schema.reviewLogs.skill} = 'reading_plain')::int`,
          readingPlainCorrect: sql<number>`count(*) filter (where ${schema.reviewLogs.skill} = 'reading_plain' and ${schema.reviewLogs.wasCorrect} = true)::int`,
          readingPlainAvgResponseMs: sql<number>`round(coalesce(avg(${schema.reviewLogs.responseMs}) filter (where ${schema.reviewLogs.skill} = 'reading_plain' and ${schema.reviewLogs.responseMs} > 0), 0))::int`,
          listeningTotal: sql<number>`count(*) filter (where ${schema.reviewLogs.skill} = 'listening')::int`,
          listeningCorrect: sql<number>`count(*) filter (where ${schema.reviewLogs.skill} = 'listening' and ${schema.reviewLogs.wasCorrect} = true)::int`,
          listeningAvgResponseMs: sql<number>`round(coalesce(avg(${schema.reviewLogs.responseMs}) filter (where ${schema.reviewLogs.skill} = 'listening' and ${schema.reviewLogs.responseMs} > 0), 0))::int`,
        })
        .from(schema.reviewLogs)
        .where(
          and(
            eq(schema.reviewLogs.userId, user.id),
            eq(schema.reviewLogs.dialectId, dialectId)
          )
        ),
      db
        .select({
          count: sql<number>`count(*)::int`,
          totalDurationSec: sql<number>`coalesce(sum(${schema.voiceSessions.durationSec}), 0)::int`,
          avgFluencyScore: sql<number | null>`avg(${schema.voiceSessions.fluencyScore})::real`,
          avgPurityScore: sql<number | null>`avg(${schema.voiceSessions.purityScore})::real`,
          avgVocabReuseScore: sql<number | null>`avg(${schema.voiceSessions.vocabReuseScore})::real`,
        })
        .from(schema.voiceSessions)
        .where(
          and(
            eq(schema.voiceSessions.userId, user.id),
            eq(schema.voiceSessions.dialectId, dialectId)
          )
        ),
      db
        .select({
          id: schema.voiceSessions.id,
          scenarioTitle: schema.voiceSessions.scenarioTitle,
          scenarioSlug: schema.voiceSessions.scenarioSlug,
          mode: schema.voiceSessions.mode,
          durationSec: schema.voiceSessions.durationSec,
          fluencyScore: schema.voiceSessions.fluencyScore,
          purityScore: schema.voiceSessions.purityScore,
          vocabReuseScore: schema.voiceSessions.vocabReuseScore,
          savedVocabCount: schema.voiceSessions.savedVocabCount,
          completedAt: schema.voiceSessions.completedAt,
        })
        .from(schema.voiceSessions)
        .where(
          and(
            eq(schema.voiceSessions.userId, user.id),
            eq(schema.voiceSessions.dialectId, dialectId)
          )
        )
        .orderBy(desc(schema.voiceSessions.completedAt))
        .limit(5),
      db
        .select({
          dialectId: schema.dailyActivity.dialectId,
          studyMinutes: sql<number>`coalesce(sum(${schema.dailyActivity.minutesStudied}), 0)::real`,
          lastActiveDate: sql<string | null>`max(${schema.dailyActivity.date})`,
        })
        .from(schema.dailyActivity)
        .where(eq(schema.dailyActivity.userId, user.id))
        .groupBy(schema.dailyActivity.dialectId),
      db
        .select({
          dialectId: schema.voiceSessions.dialectId,
          voiceSeconds: sql<number>`coalesce(sum(${schema.voiceSessions.durationSec}), 0)::int`,
          lastCallDate: sql<string | null>`max(to_char(${schema.voiceSessions.completedAt} at time zone 'UTC', 'YYYY-MM-DD'))`,
        })
        .from(schema.voiceSessions)
        .where(eq(schema.voiceSessions.userId, user.id))
        .groupBy(schema.voiceSessions.dialectId),
      db
        .select({
          completedPlain: sql<number>`count(*) filter (where ${schema.userPassageProgress.completedPlain} = true)::int`,
          totalReads: sql<number>`coalesce(sum(${schema.userPassageProgress.readsCount}), 0)::int`,
        })
        .from(schema.userPassageProgress)
        .where(
          and(
            eq(schema.userPassageProgress.userId, user.id),
            eq(schema.userPassageProgress.dialectId, dialectId)
          )
        ),
      db
        .select({
          total: sql<number>`count(*)::int`,
        })
        .from(schema.readingPassages)
        .where(eq(schema.readingPassages.dialectId, dialectId)),
      db
        .select({
          total: sql<number>`count(*)::int`,
        })
        .from(schema.morphologyDrills)
        .where(eq(schema.morphologyDrills.dialectId, dialectId)),
      db
        .select()
        .from(schema.learningSessions)
        .where(
          and(
            eq(schema.learningSessions.userId, user.id),
            eq(schema.learningSessions.dialectId, dialectId)
          )
        )
        .orderBy(desc(schema.learningSessions.startedAt))
        .limit(12),
      db
        .select({
          id: schema.learningSessions.id,
          mode: schema.learningSessions.mode,
          accuracyPct: schema.learningSessions.accuracyPct,
          completedAt: schema.learningSessions.completedAt,
          startedAt: schema.learningSessions.startedAt,
          summary: schema.learningSessions.summary,
        })
        .from(schema.learningSessions)
        .where(
          and(
            eq(schema.learningSessions.userId, user.id),
            eq(schema.learningSessions.dialectId, dialectId),
            eq(schema.learningSessions.mode, "eit_checkpoint")
          )
        )
        .orderBy(desc(schema.learningSessions.startedAt))
        .limit(24),
      db
        .select()
        .from(schema.nateqSyncLog)
        .where(eq(schema.nateqSyncLog.userId, user.id))
        .orderBy(desc(schema.nateqSyncLog.createdAt))
        .limit(5),
      resolveGeminiKey({ userId: user.id, req }).then((resolved) =>
        getQuotaStatus(undefined, {
          userId: user.id,
          keySource: resolved.source,
        })
      ),
    ]);

    // Group user FSRS cards by lexeme and compute canonical multi-track mastery
    const cardsByLex = new Map<string, FsrsSnapshot[]>();
    let plainStage = 0;
    let partialStage = 0;
    let fullStage = 0;
    let totalCorrect = 0;
    let totalWrong = 0;
    let stabilitySum = 0;
    const trackSeen = { recognition: 0, production: 0, reading_plain: 0, listening: 0 };

    const lexemeUserCards = userCards.filter(
      (c): c is typeof c & { lexemeId: string } => typeof c.lexemeId === "string"
    );
    for (const c of lexemeUserCards) {
      const list = cardsByLex.get(c.lexemeId);
      if (list) list.push(c);
      else cardsByLex.set(c.lexemeId, [c]);

      if (c.harakatStage >= 2) plainStage += 1;
      else if (c.harakatStage === 1) partialStage += 1;
      else fullStage += 1;

      totalCorrect += c.totalCorrect;
      totalWrong += c.totalWrong;
      stabilitySum += Math.max(0, c.stability);

      if (c.reps >= 1 && c.skill in trackSeen) {
        trackSeen[c.skill as keyof typeof trackSeen] += 1;
      }
    }

    const tier1Ids = new Set(tier1Lexemes.map((l) => l.id));
    const trackMastery = { recognition: 0, production: 0, reading_plain: 0, listening: 0 };
    const statusByLex = new Map<string, ReturnType<typeof getLexemeTrackStatus>>();
    let mastered = 0;
    let fullFourMastered = 0;
    let tier1Mastered = 0;
    let tier1MasteredLast14 = 0;
    let learning = 0;
    const masteryBuckets = {
      introduced: 0,
      learning: 0,
      recalledCold: 0,
      retained14d: 0,
    };

    for (const [lexId, list] of cardsByLex.entries()) {
      const status = getLexemeTrackStatus(list);
      statusByLex.set(lexId, status);

      if (status.recognition) trackMastery.recognition += 1;
      if (status.production) trackMastery.production += 1;
      if (status.reading_plain) trackMastery.reading_plain += 1;
      if (status.listening) trackMastery.listening += 1;

      const hasReps = list.some((c) => c.reps >= 1);
      const hasColdRecall = list.some((c) => c.reps >= 1 && c.totalCorrect >= 1 && c.lapses === 0);
      const hasRetained14d = list.some((c) => c.stability >= 14 && c.reps >= 2);
      if (!hasReps) masteryBuckets.introduced += 1;
      else if (hasRetained14d) masteryBuckets.retained14d += 1;
      else if (hasColdRecall) masteryBuckets.recalledCold += 1;
      else masteryBuckets.learning += 1;

      if (status.coreThreeMastered) {
        mastered += 1;
        if (tier1Ids.has(lexId)) {
          tier1Mastered += 1;
          const touchedRecently = list.some(
            (c) => c.lastReviewAt && c.lastReviewAt.getTime() >= cutoff14Ms
          );
          if (touchedRecently) tier1MasteredLast14 += 1;
        }
      } else if (list.some((c) => c.reps > 0)) {
        learning += 1;
      }

      if (status.fullFourMastered) fullFourMastered += 1;
    }

    const totalCards = userCards.length;
    const avgStability = totalCards > 0 ? Number((stabilitySum / totalCards).toFixed(2)) : 0;
    const totalAttempts = totalCorrect + totalWrong;
    const retentionPct = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
    const reviewAgg = reviewLogAggRows[0];
    const spacedRetentionTotal = reviewAgg?.spacedTotal ?? 0;
    const spacedRetentionPct =
      spacedRetentionTotal > 0
        ? Math.round(((reviewAgg?.spacedCleanCorrect ?? 0) / spacedRetentionTotal) * 100)
        : null;
    const lexTotals = lexTotalRows[0] ?? { tier1: 0, total: 0 };

    // Unit band progress (A0 / A1 / A2) on Tier-1 core lexemes
    const unitBandById = new Map<string, "A0" | "A1" | "A2">();
    const bandBuckets: Record<
      "A0" | "A1" | "A2",
      { totalUnits: number; totalTier1: number; mastered: number; fullFourMastered: number }
    > = {
      A0: { totalUnits: 0, totalTier1: 0, mastered: 0, fullFourMastered: 0 },
      A1: { totalUnits: 0, totalTier1: 0, mastered: 0, fullFourMastered: 0 },
      A2: { totalUnits: 0, totalTier1: 0, mastered: 0, fullFourMastered: 0 },
    };

    for (const u of unitRows) {
      const band = mapCefrBand(u.cefrBand);
      if (!band) continue;
      unitBandById.set(u.id, band);
      bandBuckets[band].totalUnits += 1;
    }

    for (const lex of tier1Lexemes) {
      if (!lex.unitId) continue;
      const band = unitBandById.get(lex.unitId);
      if (!band) continue;
      bandBuckets[band].totalTier1 += 1;
      const status = statusByLex.get(lex.id);
      if (status?.coreThreeMastered) bandBuckets[band].mastered += 1;
      if (status?.fullFourMastered) bandBuckets[band].fullFourMastered += 1;
    }

    const unitBands = (["A0", "A1", "A2"] as const).map((band) => {
      const b = bandBuckets[band];
      return {
        band,
        totalUnits: b.totalUnits,
        totalTier1: b.totalTier1,
        mastered: b.mastered,
        fullFourMastered: b.fullFourMastered,
        pct: b.totalTier1 > 0 ? Math.min(100, Math.round((b.mastered / b.totalTier1) * 100)) : 0,
      };
    });

    // Compute forgiving "never miss twice" streak across all recorded activity dates (no 84-day cap)
    const activeDates = new Set(streakDateRows.map((r) => r.date));
    const streakMeta = computeForgivingStreak(activeDates, todayIso);
    const streak = streakMeta.streak;

    // Honest A1 / A2 forecast from last 14 days
    const recent14 = heatmapRows.filter((r) => r.date >= start14 && r.cards > 0);
    const activeDaysLast14 = recent14.length;
    const totalCardsLast14 = recent14.reduce((acc, r) => acc + r.cards, 0);
    const avgCardsPerActiveDay =
      activeDaysLast14 > 0 ? Number((totalCardsLast14 / activeDaysLast14).toFixed(1)) : 0;
    const masteredPerDay = Number((tier1MasteredLast14 / 14).toFixed(2));

    const remainingA1 = Math.max(
      0,
      bandBuckets.A0.totalTier1 -
        bandBuckets.A0.mastered +
        (bandBuckets.A1.totalTier1 - bandBuckets.A1.mastered)
    );
    const remainingA2 = Math.max(
      0,
      remainingA1 + (bandBuckets.A2.totalTier1 - bandBuckets.A2.mastered)
    );

    const canForecast = activeDaysLast14 >= 3 && masteredPerDay >= 0.15;
    const cefrForecast = {
      activeDaysLast14,
      avgCardsPerActiveDay,
      masteredPerDay,
      remainingA1,
      remainingA2,
      etaDaysA1: remainingA1 === 0 ? 0 : canForecast ? Math.ceil(remainingA1 / masteredPerDay) : null,
      etaDaysA2: remainingA2 === 0 ? 0 : canForecast ? Math.ceil(remainingA2 / masteredPerDay) : null,
    };

    // Merge userErrorMastery + errorEvents into rule-by-rule mastery matrix & 30d breakdown
    const allErrorEventMeta = errorEventAggRows;
    const errorBreakdown = errorEventAggRows
      .filter((row) => row.recentCount30d > 0)
      .map((row) => ({
        errorTag: row.errorTag,
        count: row.recentCount30d,
        sampleExplanation: row.recentSampleExplanation30d ?? row.sampleExplanation,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
    const eventMetaByTag = new Map(allErrorEventMeta.map((row) => [row.errorTag, row]));
    const masteryByTag = new Map(errorMasteryRows.map((row) => [row.errorTag, row]));
    const allTags = new Set<string>([
      ...errorMasteryRows.map((r) => r.errorTag),
      ...allErrorEventMeta.map((r) => r.errorTag),
    ]);

    const statusRank = { active: 0, shaky: 1, cured: 2 } as const;
    const ruleMatrix = Array.from(allTags)
      .map((errorTag) => {
        const mastery = masteryByTag.get(errorTag);
        const eventMeta = eventMetaByTag.get(errorTag);
        const totalMisses = mastery?.totalMisses ?? eventMeta?.count ?? 0;
        const recoveryStreak = mastery?.recoveryStreak ?? 0;
        const distinctDaysCorrect = mastery?.distinctDaysCorrect ?? 0;
        const lastCorrectDate = mastery?.lastCorrectDate ?? null;
        const productiveCorrectCount = mastery?.productiveCorrectCount ?? 0;
        const cured = mastery?.cured ?? false;
        const status: "cured" | "shaky" | "active" = cured
          ? "cured"
          : recoveryStreak > 0
            ? "shaky"
            : "active";
        const statusLabel = formatErrorMasteryStatus({
          cured,
          recoveryStreak,
          distinctDaysCorrect,
          productiveCorrectCount,
        });
        const lastSeenDate = mastery?.lastSeenAt ?? eventMeta?.lastSeenAt ?? null;
        return {
          errorTag,
          label: friendlyErrorTag(errorTag, dialectId),
          totalMisses,
          recoveryStreak,
          distinctDaysCorrect,
          lastCorrectDate,
          productiveCorrectCount,
          cured,
          status,
          statusLabel,
          lastSeenAt: lastSeenDate ? new Date(lastSeenDate).toISOString() : null,
          sampleExplanation:
            eventMeta?.sampleExplanation ??
            "Tracked automatically during drills — 3 clean recoveries across 2 days (including 1 build item) cures this pattern.",
        };
      })
      .sort((a, b) => {
        if (statusRank[a.status] !== statusRank[b.status]) {
          return statusRank[a.status] - statusRank[b.status];
        }
        return b.totalMisses - a.totalMisses;
      });

    const activeErrorCount = ruleMatrix.filter((r) => !r.cured).length;
    const curedErrorCount = ruleMatrix.filter((r) => r.cured).length;

    // 8-week plain-script fluency trend
    const trendByWeek = new Map(plainTrendRows.map((r) => [r.weekStart, r]));
    const currentMonday = new Date(`${utcMondayIso(today)}T00:00:00.000Z`);
    const plainScriptTrend = Array.from({ length: 8 }, (_, idx) => {
      const weekDate = new Date(currentMonday.getTime() - (7 - idx) * 7 * 24 * 60 * 60 * 1000);
      const weekStart = weekDate.toISOString().slice(0, 10);
      const row = trendByWeek.get(weekStart);
      const plainCount = row?.plainCount ?? 0;
      const totalReviews = row?.totalReviews ?? 0;
      const plainPct = totalReviews > 0 ? Math.round((plainCount / totalReviews) * 100) : 0;
      return {
        weekStart,
        label: `${weekStart.slice(5, 7)}/${weekStart.slice(8, 10)}`,
        plainCount,
        totalReviews,
        plainPct,
      };
    });

    // Grammar, passage, voice signals -> canonical 5-axis readiness
    const grammarTotal = reviewAgg?.grammarTotal ?? 0;
    const grammarAccuracyPct =
      grammarTotal > 0
        ? Math.round(((reviewAgg?.grammarCorrect ?? 0) / grammarTotal) * 100)
        : null;
    const pAgg = passageAggRows[0];
    const completedPlain = pAgg?.completedPlain ?? 0;
    const totalReads = pAgg?.totalReads ?? 0;
    const totalPassages = passageTotalRows[0]?.total ?? 0;
    const vAgg = voiceAggRows[0];
    const voiceCount = vAgg?.count ?? 0;
    const voiceTotalMinutes = roundOneDecimal((vAgg?.totalDurationSec ?? 0) / 60);
    const avgFluencyScore =
      vAgg?.avgFluencyScore != null ? Math.round(vAgg.avgFluencyScore) : null;
    const avgPurityScore = vAgg?.avgPurityScore != null ? Math.round(vAgg.avgPurityScore) : null;
    const avgVocabReuseScore =
      vAgg?.avgVocabReuseScore != null ? Math.round(vAgg.avgVocabReuseScore) : null;

    // Review-log skill breakdown (recognition, production, reading_plain, listening)
    const skillAggMap: Record<
      CanonicalSkill,
      { total: number; correct: number; avgResponseMs: number }
    > = {
      recognition: {
        total: reviewAgg?.recognitionTotal ?? 0,
        correct: reviewAgg?.recognitionCorrect ?? 0,
        avgResponseMs: reviewAgg?.recognitionAvgResponseMs ?? 0,
      },
      production: {
        total: reviewAgg?.productionTotal ?? 0,
        correct: reviewAgg?.productionCorrect ?? 0,
        avgResponseMs: reviewAgg?.productionAvgResponseMs ?? 0,
      },
      reading_plain: {
        total: reviewAgg?.readingPlainTotal ?? 0,
        correct: reviewAgg?.readingPlainCorrect ?? 0,
        avgResponseMs: reviewAgg?.readingPlainAvgResponseMs ?? 0,
      },
      listening: {
        total: reviewAgg?.listeningTotal ?? 0,
        correct: reviewAgg?.listeningCorrect ?? 0,
        avgResponseMs: reviewAgg?.listeningAvgResponseMs ?? 0,
      },
    };
    const skillBreakdown = CANONICAL_SKILLS.map((skill) => {
      const row = skillAggMap[skill];
      const total = row.total;
      const correct = row.correct;
      const accuracyPct = total > 0 ? Math.round((correct / total) * 100) : 0;
      const avgResponseMs = row.avgResponseMs;
      return {
        skill,
        total,
        correct,
        accuracyPct,
        avgResponseMs,
      };
    });

    // Cross-language time spent (dailyActivity.minutesStudied + voiceSessions.durationSec / 60)
    const langMap = new Map<
      string,
      { studyMinutes: number; voiceMinutes: number; lastActiveDate: string | null }
    >();
    for (const row of crossLangStudyRows) {
      langMap.set(row.dialectId, {
        studyMinutes: Math.max(0, Number(row.studyMinutes) || 0),
        voiceMinutes: 0,
        lastActiveDate: row.lastActiveDate ?? null,
      });
    }
    for (const row of crossLangVoiceRows) {
      const voiceMinutes = Math.max(0, (Number(row.voiceSeconds) || 0) / 60);
      const existing = langMap.get(row.dialectId);
      if (existing) {
        existing.voiceMinutes += voiceMinutes;
        if (
          row.lastCallDate &&
          (!existing.lastActiveDate || row.lastCallDate > existing.lastActiveDate)
        ) {
          existing.lastActiveDate = row.lastCallDate;
        }
      } else {
        langMap.set(row.dialectId, {
          studyMinutes: 0,
          voiceMinutes,
          lastActiveDate: row.lastCallDate ?? null,
        });
      }
    }
    const timeByLanguage = Array.from(langMap.entries())
      .map(([id, entry]) => {
        const studyMinutes = roundOneDecimal(entry.studyMinutes);
        const voiceMinutes = roundOneDecimal(entry.voiceMinutes);
        const totalMinutes = roundOneDecimal(entry.studyMinutes + entry.voiceMinutes);
        return {
          dialectId: id,
          totalMinutes,
          studyMinutes,
          voiceMinutes,
          lastActiveDate: entry.lastActiveDate,
        };
      })
      .sort((a, b) => {
        if (b.totalMinutes !== a.totalMinutes) return b.totalMinutes - a.totalMinutes;
        if (a.lastActiveDate !== b.lastActiveDate) {
          return (b.lastActiveDate ?? "").localeCompare(a.lastActiveDate ?? "");
        }
        return a.dialectId === dialectId ? -1 : b.dialectId === dialectId ? 1 : 0;
      });

    // Forecast overdue / due-today counts for Focus Next recommendations
    let overdueCount = 0;
    let dueTodayCount = 0;
    for (const row of forecastRows) {
      if (row.day < todayIso) overdueCount += row.count;
      else if (row.day === todayIso) dueTodayCount += row.count;
    }

    const activePack = getPackForTrack(dialectId);
    const topActiveRule = ruleMatrix.find((r) => !r.cured) ?? null;
    const focusRecommendations = computeFocusRecommendations({
      skillBreakdown,
      overdueCount,
      dueTodayCount,
      topActiveRule,
      hasHarakatFading: activePack.features.hasHarakatFading,
      completedPlain,
      totalPassages,
      plainStage,
      totalCards,
      remainingA1,
      voiceCount,
      avgFluencyScore,
    });

    const morphologyTotal = morphTotalRows[0]?.total ?? 0;
    const morphologyCompleted = reviewAgg?.morphologyCompleted ?? 0;

    const axisReadiness = computeAxisReadiness({
      cards: lexemeUserCards,
      passagesCompleted: completedPlain,
      passagesTotal: totalPassages,
      grammarAccuracyPct,
      morphologyCompleted,
      morphologyTotal,
      activeErrorCount,
      curedErrorCount,
      voiceSessionsCount: voiceCount,
      avgFluencyScore,
      avgPurityScore,
      avgVocabReuseScore,
      targetLexemeCount: lexTotals.tier1 > 0 ? lexTotals.tier1 : undefined,
      now: today,
    });

    // AI cache hit rate across non-live calls today
    const cappedUsageTotal =
      quota.usage.flashCalls +
      quota.usage.decisionCalls +
      quota.usage.ttsLiteCalls +
      quota.usage.ttsFlashCalls +
      quota.usage.cachedHits;
    const cacheHitRatePct =
      cappedUsageTotal > 0 ? Math.round((quota.usage.cachedHits / cappedUsageTotal) * 100) : 0;

    return NextResponse.json({
      dialectId,
      streak,
      streakMeta,
      cards: {
        totalCards,
        uniqueLexemes: cardsByLex.size,
        /** totalMastered: coreThreeMastered across all tiers (matches curriculum.summary.totalMasteredAllTiers). */
        mastered,
        totalMastered: mastered,
        fullFourMastered,
        /** coreThreeMastered restricted to a1Tier === 1 (matches curriculum.summary.masteredCount). */
        tier1Mastered,
        learning,
        plainStage,
        partialStage,
        fullStage,
        totalCorrect,
        totalWrong,
        avgStability,
        trackMastery,
        trackSeen,
      },
      lexTotals,
      retentionPct,
      spacedRetentionPct,
      spacedRetentionTotal,
      masteryBuckets,
      axisReadiness,
      unitBands,
      cefrForecast,
      ruleMatrix,
      plainScriptTrend,
      voiceStats: {
        count: voiceCount,
        totalMinutes: voiceTotalMinutes,
        avgFluencyScore,
        avgPurityScore,
        avgVocabReuseScore,
        recent: recentVoiceRows.map((row) => ({
          ...row,
          completedAt: row.completedAt.toISOString(),
        })),
      },
      skillBreakdown,
      focusRecommendations,
      timeByLanguage,
      passageStats: {
        completedPlain,
        totalReads,
        totalPassages,
      },
      forecast: forecastRows,
      heatmap: heatmapRows,
      errorBreakdown,
      recentSessions,
      eitTrend: extractEitTrendPoints(eitSessionRows),
      syncHistory,
      aiQuota: {
        ...quota,
        cacheHitRatePct,
      },
    });
  } catch (err) {
    console.error("stats GET error:", err);
    return NextResponse.json({ error: "Failed to load stats." }, { status: 500 });
  }
}
