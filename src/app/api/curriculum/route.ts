import { NextResponse } from "next/server";
import { and, asc, eq, lte, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import { todayIsoDate } from "@/lib/ai/models";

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
    const now = new Date();
    const today = todayIsoDate();

    const [
      unitRows,
      skillRows,
      grammarRows,
      progressRows,
      scenarioRows,
      lexCounts,
      verbCountRows,
      dueCountRows,
      masteredRows,
      dailyRows,
      mistakeCountRows,
      contrastCountRows,
    ] = await Promise.all([
      db
        .select()
        .from(schema.units)
        .where(eq(schema.units.dialectId, dialectId))
        .orderBy(asc(schema.units.unitNumber)),
      db
        .select()
        .from(schema.skills)
        .where(eq(schema.skills.dialectId, dialectId))
        .orderBy(asc(schema.skills.sortOrder)),
      db
        .select()
        .from(schema.grammarNotes)
        .where(eq(schema.grammarNotes.dialectId, dialectId))
        .orderBy(asc(schema.grammarNotes.sortOrder)),
      db
        .select()
        .from(schema.userSkillProgress)
        .where(
          and(
            eq(schema.userSkillProgress.userId, user.id),
            eq(schema.userSkillProgress.dialectId, dialectId)
          )
        ),
      db
        .select({
          id: schema.scenarios.id,
          unitId: schema.scenarios.unitId,
          slug: schema.scenarios.slug,
          title: schema.scenarios.title,
          setting: schema.scenarios.setting,
          difficulty: schema.scenarios.difficulty,
          objective: schema.scenarios.objective,
          roleplayPrompt: schema.scenarios.roleplayPrompt,
          turnCount: sql<number>`jsonb_array_length(${schema.scenarios.turns})::int`,
        })
        .from(schema.scenarios)
        .where(eq(schema.scenarios.dialectId, dialectId))
        .orderBy(asc(schema.scenarios.sortOrder)),
      db
        .select({
          tier: schema.lexemes.a1Tier,
          source: schema.lexemes.source,
          count: sql<number>`count(*)::int`,
        })
        .from(schema.lexemes)
        .where(eq(schema.lexemes.dialectId, dialectId))
        .groupBy(schema.lexemes.a1Tier, schema.lexemes.source),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.verbParadigms)
        .where(eq(schema.verbParadigms.dialectId, dialectId)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, dialectId),
            lte(schema.userFsrsCards.dueAt, now)
          )
        ),
      db
        .select({
          seen: sql<number>`count(distinct ${schema.userFsrsCards.lexemeId})::int`,
          mastered: sql<number>`count(distinct ${schema.userFsrsCards.lexemeId}) filter (where ${schema.userFsrsCards.stability} >= 7 and ${schema.userFsrsCards.reps} >= 3)::int`,
          plainReady: sql<number>`count(*) filter (where ${schema.userFsrsCards.harakatStage} >= 2)::int`,
        })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, dialectId)
          )
        ),
      db
        .select()
        .from(schema.dailyActivity)
        .where(
          and(
            eq(schema.dailyActivity.userId, user.id),
            eq(schema.dailyActivity.dialectId, dialectId),
            eq(schema.dailyActivity.date, today)
          )
        )
        .limit(1),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.errorEvents)
        .where(
          and(
            eq(schema.errorEvents.userId, user.id),
            eq(schema.errorEvents.dialectId, dialectId),
            sql`${schema.errorEvents.createdAt} > now() - interval '14 days'`
          )
        ),
      db.select({ count: sql<number>`count(*)::int` }).from(schema.contrastPairs),
    ]);

    const progressMap = new Map(progressRows.map((p) => [p.skillId, p]));
    const grammarMap = new Map(grammarRows.map((g) => [g.id, g]));

    let tier1Total = 0;
    let nateqPoolTotal = 0;
    let totalLexemes = 0;
    for (const row of lexCounts) {
      totalLexemes += row.count;
      if (row.tier === 1) tier1Total += row.count;
      if (row.source === "nateq") nateqPoolTotal += row.count;
    }

    const totalStages = skillRows.reduce((acc, s) => acc + s.stageCount, 0);
    const completedStages = skillRows.reduce(
      (acc, s) => acc + Math.min(s.stageCount, progressMap.get(s.id)?.stageCompleted ?? 0),
      0
    );

    const units = unitRows.map((u) => {
      const unitSkills = skillRows
        .filter((s) => s.unitId === u.id)
        .map((s) => {
          const p = progressMap.get(s.id);
          return {
            ...s,
            stageCompleted: p?.stageCompleted ?? 0,
            bestAccuracy: p?.bestAccuracy ?? 0,
            crownLevel: p?.crownLevel ?? 0,
            testedOut: p?.testedOut ?? false,
            lastPracticedAt: p?.lastPracticedAt ?? null,
            grammarNote: s.grammarNoteId ? grammarMap.get(s.grammarNoteId) ?? null : null,
          };
        });
      const uTotal = unitSkills.reduce((a, b) => a + b.stageCount, 0);
      const uDone = unitSkills.reduce((a, b) => a + Math.min(b.stageCount, b.stageCompleted), 0);
      const grammarNote = grammarRows.find((g) => g.unitId === u.id) ?? null;

      return {
        ...u,
        grammarNote,
        skills: unitSkills,
        progressPct: uTotal > 0 ? Math.round((uDone / uTotal) * 100) : 0,
      };
    });

    const todayStats = dailyRows[0];
    const masteredStats = masteredRows[0];
    const a1Readiness =
      totalStages > 0 && tier1Total > 0
        ? Math.min(
            100,
            Math.round(
              (completedStages / totalStages) * 55 +
                (Math.min(masteredStats?.mastered ?? 0, tier1Total) / tier1Total) * 45
            )
          )
        : 0;

    return NextResponse.json({
      dialectId,
      prefs,
      units,
      grammarNotes: grammarRows,
      scenarios: scenarioRows,
      summary: {
        totalUnits: unitRows.length,
        totalSkills: skillRows.length,
        totalStages,
        completedStages,
        tier1Lexemes: tier1Total,
        totalLexemes,
        nateqPoolTotal,
        verbCount: verbCountRows[0]?.count ?? 0,
        contrastCount: contrastCountRows[0]?.count ?? 0,
        dueCount: dueCountRows[0]?.count ?? 0,
        recentMistakesCount: mistakeCountRows[0]?.count ?? 0,
        seenCount: masteredStats?.seen ?? 0,
        masteredCount: masteredStats?.mastered ?? 0,
        plainReadyCount: masteredStats?.plainReady ?? 0,
        a1ReadinessPct: a1Readiness,
        todayCards: (todayStats?.cardsReviewed ?? 0) + (todayStats?.newCardsLearned ?? 0),
        todayGoal: prefs.dailyGoalCards,
      },
    });
  } catch (err) {
    console.error("curriculum GET error:", err);
    return NextResponse.json({ error: "Failed to load curriculum." }, { status: 500 });
  }
}
