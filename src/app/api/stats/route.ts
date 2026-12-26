import { NextResponse } from "next/server";
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import { resolveGeminiKey } from "@/lib/ai/byok";
import { getQuotaStatus } from "@/lib/ai/models";
import {
  computeAxisReadiness,
  getLexemeTrackStatus,
  type FsrsSnapshot,
} from "@/lib/engine/adaptive-policy";

const ERROR_TAG_LABELS: Record<string, string> = {
  negation_sh_drop: "Negation Wrap (-ش)",
  dialect_leak: "Cross-Dialect Leak",
  fusha_leak: "Fusha / Formal Leak",
  gender_flip: "Gender / Pronoun Suffix",
  guttural_mix: "Throat Consonants (ع / ح / خ)",
  emphatic_mix: "Emphatic Letters (ص / ط / ض)",
  vowel_length: "Vowel Length & Color",
  shadda_miss: "Shadda (Doubled Letter)",
  prefix_verb: "Verb Prefix (b- / n-)",
  suffix_pronoun: "Attached Pronoun Suffix",
  word_order: "Word Order (RTL)",
  vocab_recall: "Vocabulary Recall",
  other: "Other Pattern",
};

const GRAMMAR_EXERCISE_TYPES = [
  "verb_drill",
  "morphology_snap",
  "clitic_surgery",
  "contrast_pick",
  "register_swap",
  "cloze",
  "tile_build",
];

function labelForErrorTag(tag: string): string {
  return (
    ERROR_TAG_LABELS[tag] ??
    tag
      .split("_")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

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
    const dialectParam = searchParams.get("dialect");
    const dialectId =
      dialectParam === "algerian" || dialectParam === "shami"
        ? dialectParam
        : prefs.activeDialect === "algerian"
          ? "algerian"
          : "shami";

    const db = getDb();
    const today = new Date();
    const start84 = new Date(today.getTime() - 83 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const start14 = new Date(today.getTime() - 13 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const cutoff14Ms = today.getTime() - 14 * 24 * 60 * 60 * 1000;

    const [
      userCards,
      unitRows,
      tier1Lexemes,
      lexTotalRows,
      forecastRows,
      heatmapRows,
      errorBreakdown,
      allErrorEventMeta,
      errorMasteryRows,
      plainTrendRows,
      grammarAccRows,
      voiceAggRows,
      recentVoiceRows,
      passageAggRows,
      passageTotalRows,
      recentSessions,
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
            eq(schema.userFsrsCards.dialectId, dialectId)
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
          errorTag: schema.errorEvents.errorTag,
          count: sql<number>`count(*)::int`,
          sampleExplanation: sql<string>`max(${schema.errorEvents.explanation})`,
        })
        .from(schema.errorEvents)
        .where(
          and(
            eq(schema.errorEvents.userId, user.id),
            eq(schema.errorEvents.dialectId, dialectId),
            sql`${schema.errorEvents.createdAt} > now() - interval '30 days'`
          )
        )
        .groupBy(schema.errorEvents.errorTag)
        .orderBy(desc(sql`count(*)`))
        .limit(8),
      db
        .select({
          errorTag: schema.errorEvents.errorTag,
          count: sql<number>`count(*)::int`,
          sampleExplanation: sql<string>`max(${schema.errorEvents.explanation})`,
          lastSeenAt: sql<Date>`max(${schema.errorEvents.createdAt})`,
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
          total: sql<number>`count(*)::int`,
          correct: sql<number>`count(*) filter (where ${schema.reviewLogs.wasCorrect} = true)::int`,
        })
        .from(schema.reviewLogs)
        .where(
          and(
            eq(schema.reviewLogs.userId, user.id),
            eq(schema.reviewLogs.dialectId, dialectId),
            inArray(schema.reviewLogs.exerciseType, GRAMMAR_EXERCISE_TYPES)
          )
        ),
      db
        .select({
          count: sql<number>`count(*)::int`,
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

    for (const c of userCards) {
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

    for (const [lexId, list] of cardsByLex.entries()) {
      const status = getLexemeTrackStatus(list);
      statusByLex.set(lexId, status);

      if (status.recognition) trackMastery.recognition += 1;
      if (status.production) trackMastery.production += 1;
      if (status.reading_plain) trackMastery.reading_plain += 1;
      if (status.listening) trackMastery.listening += 1;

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

    // Compute active streak from heatmap
    const activeDates = new Set(heatmapRows.filter((r) => r.cards > 0).map((r) => r.date));
    let streak = 0;
    for (let i = 0; i < 84; i += 1) {
      const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      if (activeDates.has(d)) streak += 1;
      else if (i > 0) break;
    }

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

    // Merge userErrorMastery + errorEvents into rule-by-rule mastery matrix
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
        const cured = mastery?.cured ?? false;
        const status: "cured" | "shaky" | "active" = cured
          ? "cured"
          : recoveryStreak > 0
            ? "shaky"
            : "active";
        const lastSeenDate = mastery?.lastSeenAt ?? eventMeta?.lastSeenAt ?? null;
        return {
          errorTag,
          label: labelForErrorTag(errorTag),
          totalMisses,
          recoveryStreak,
          cured,
          status,
          lastSeenAt: lastSeenDate ? new Date(lastSeenDate).toISOString() : null,
          sampleExplanation:
            eventMeta?.sampleExplanation ??
            "Tracked automatically during drills — 3 clean recoveries cures this pattern.",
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
    const gAgg = grammarAccRows[0];
    const grammarAccuracyPct =
      gAgg && gAgg.total > 0 ? Math.round((gAgg.correct / gAgg.total) * 100) : null;
    const pAgg = passageAggRows[0];
    const completedPlain = pAgg?.completedPlain ?? 0;
    const totalReads = pAgg?.totalReads ?? 0;
    const totalPassages = passageTotalRows[0]?.total ?? 0;
    const vAgg = voiceAggRows[0];
    const voiceCount = vAgg?.count ?? 0;
    const avgFluencyScore =
      vAgg?.avgFluencyScore != null ? Math.round(vAgg.avgFluencyScore) : null;
    const avgPurityScore = vAgg?.avgPurityScore != null ? Math.round(vAgg.avgPurityScore) : null;
    const avgVocabReuseScore =
      vAgg?.avgVocabReuseScore != null ? Math.round(vAgg.avgVocabReuseScore) : null;

    const axisReadiness = computeAxisReadiness({
      cards: userCards,
      passagesCompleted: completedPlain,
      passagesTotal: totalPassages,
      grammarAccuracyPct,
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
      axisReadiness,
      unitBands,
      cefrForecast,
      ruleMatrix,
      plainScriptTrend,
      voiceStats: {
        count: voiceCount,
        avgFluencyScore,
        avgPurityScore,
        avgVocabReuseScore,
        recent: recentVoiceRows.map((row) => ({
          ...row,
          completedAt: row.completedAt.toISOString(),
        })),
      },
      passageStats: {
        completedPlain,
        totalReads,
        totalPassages,
      },
      forecast: forecastRows,
      heatmap: heatmapRows,
      errorBreakdown,
      recentSessions,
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
