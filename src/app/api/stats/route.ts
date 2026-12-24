import { NextResponse } from "next/server";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import { getQuotaStatus } from "@/lib/ai/models";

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

    const [
      cardStats,
      forecastRows,
      heatmapRows,
      errorBreakdown,
      recentSessions,
      syncHistory,
      lexTotalRows,
      quota,
    ] = await Promise.all([
      db
        .select({
          totalCards: sql<number>`count(*)::int`,
          uniqueLexemes: sql<number>`count(distinct ${schema.userFsrsCards.lexemeId})::int`,
          mastered: sql<number>`count(distinct ${schema.userFsrsCards.lexemeId}) filter (where ${schema.userFsrsCards.stability} >= 7 and ${schema.userFsrsCards.reps} >= 3)::int`,
          learning: sql<number>`count(distinct ${schema.userFsrsCards.lexemeId}) filter (where ${schema.userFsrsCards.reps} > 0 and ${schema.userFsrsCards.stability} < 7)::int`,
          plainStage: sql<number>`count(*) filter (where ${schema.userFsrsCards.harakatStage} >= 2)::int`,
          partialStage: sql<number>`count(*) filter (where ${schema.userFsrsCards.harakatStage} = 1)::int`,
          fullStage: sql<number>`count(*) filter (where ${schema.userFsrsCards.harakatStage} = 0)::int`,
          totalCorrect: sql<number>`coalesce(sum(${schema.userFsrsCards.totalCorrect}), 0)::int`,
          totalWrong: sql<number>`coalesce(sum(${schema.userFsrsCards.totalWrong}), 0)::int`,
          avgStability: sql<number>`coalesce(avg(${schema.userFsrsCards.stability}), 0)::real`,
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
          day: sql<string>`to_char(${schema.userFsrsCards.dueAt} at time zone 'UTC', 'YYYY-MM-DD')`,
          count: sql<number>`count(*)::int`,
        })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, dialectId),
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
      db
        .select({
          tier1: sql<number>`count(*) filter (where ${schema.lexemes.a1Tier} = 1)::int`,
          total: sql<number>`count(*)::int`,
        })
        .from(schema.lexemes)
        .where(eq(schema.lexemes.dialectId, dialectId)),
      getQuotaStatus(),
    ]);

    // Compute active streak from heatmap
    const activeDates = new Set(heatmapRows.filter((r) => r.cards > 0).map((r) => r.date));
    let streak = 0;
    for (let i = 0; i < 84; i += 1) {
      const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      if (activeDates.has(d)) streak += 1;
      else if (i > 0) break;
    }

    const cs = cardStats[0];
    const totalAttempts = (cs?.totalCorrect ?? 0) + (cs?.totalWrong ?? 0);
    const retentionPct = totalAttempts > 0 ? Math.round(((cs?.totalCorrect ?? 0) / totalAttempts) * 100) : 0;

    return NextResponse.json({
      dialectId,
      streak,
      cards: cs ?? {
        totalCards: 0,
        uniqueLexemes: 0,
        mastered: 0,
        learning: 0,
        plainStage: 0,
        partialStage: 0,
        fullStage: 0,
        totalCorrect: 0,
        totalWrong: 0,
        avgStability: 0,
      },
      lexTotals: lexTotalRows[0] ?? { tier1: 0, total: 0 },
      retentionPct,
      forecast: forecastRows,
      heatmap: heatmapRows,
      errorBreakdown,
      recentSessions,
      syncHistory,
      aiQuota: quota,
    });
  } catch (err) {
    console.error("stats GET error:", err);
    return NextResponse.json({ error: "Failed to load stats." }, { status: 500 });
  }
}
