import { NextResponse } from "next/server";
import { and, asc, desc, eq, lte, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import { getPackForTrack, resolveTrackId } from "@/lib/languages/registry";
import { computeForgivingStreak, resolveRequestIsoDate } from "@/lib/date";
import {
  computeUnitUnlockMap,
  getLexemeTrackStatus,
  type FsrsSnapshot,
} from "@/lib/engine/adaptive-policy";

export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const prefs = await ensureUserPreferences(user.id);
    const dialectId = resolveTrackId(searchParams.get("dialect"), prefs.activeDialect);
    const pack = getPackForTrack(dialectId);
    const hasHarakatFading = pack.features.hasHarakatFading;

    const db = getDb();
    const now = new Date();
    const today = resolveRequestIsoDate(req, now);

    const [
      unitRows,
      skillRows,
      grammarRows,
      progressRows,
      scenarioRows,
      lexCounts,
      tier1LexBySkill,
      verbCountRows,
      morphCountRows,
      passageCountRows,
      dueRows,
      allUserCards,
      dailyRows,
      streakDateRows,
      activeErrorRows,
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
        .where(
          and(
            eq(schema.lexemes.dialectId, dialectId),
            ne(schema.lexemes.source, "ai_saved")
          )
        )
        .groupBy(schema.lexemes.a1Tier, schema.lexemes.source),
      db
        .select({
          id: schema.lexemes.id,
          unitId: schema.lexemes.unitId,
          skillId: schema.lexemes.skillId,
          a1Tier: schema.lexemes.a1Tier,
        })
        .from(schema.lexemes)
        .where(and(eq(schema.lexemes.dialectId, dialectId), eq(schema.lexemes.a1Tier, 1))),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.verbParadigms)
        .where(eq(schema.verbParadigms.dialectId, dialectId)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.morphologyDrills)
        .where(eq(schema.morphologyDrills.dialectId, dialectId)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.readingPassages)
        .where(eq(schema.readingPassages.dialectId, dialectId)),
      // Include ALL due cards (lexeme + non-lexeme drill/pattern/scenario) to match
      // stats/route.ts forecastRows semantics so Today's due badge never drops due drills.
      db
        .select({
          lexemeId: schema.userFsrsCards.lexemeId,
          cardKind: schema.userFsrsCards.cardKind,
          cardKey: schema.userFsrsCards.cardKey,
        })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, dialectId),
            lte(schema.userFsrsCards.dueAt, now),
            sql`${schema.userFsrsCards.reps} >= 1`
          )
        ),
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
        .select()
        .from(schema.userErrorMastery)
        .where(
          and(
            eq(schema.userErrorMastery.userId, user.id),
            eq(schema.userErrorMastery.dialectId, dialectId),
            eq(schema.userErrorMastery.cured, false)
          )
        )
        .orderBy(desc(schema.userErrorMastery.totalMisses)),
      db.select({ count: sql<number>`count(*)::int` }).from(schema.contrastPairs),
    ]);

    const a1UnitIds = new Set(unitRows.filter((u) => u.unitNumber <= 15).map((u) => u.id));
    const a1SkillIds = new Set(
      skillRows.filter((s) => a1UnitIds.has(s.unitId)).map((s) => s.id)
    );
    const tier1Ids = new Set(tier1LexBySkill.map((l) => l.id));
    const a1Tier1Ids = new Set(
      tier1LexBySkill
        .filter((l) => l.unitId != null && a1UnitIds.has(l.unitId))
        .map((l) => l.id)
    );
    const cardsByLex = new Map<string, FsrsSnapshot[]>();
    const plainReadyLexIds = new Set<string>();
    for (const c of allUserCards) {
      if (!c.lexemeId) continue;
      const list = cardsByLex.get(c.lexemeId) ?? [];
      list.push({ ...c, lexemeId: c.lexemeId });
      cardsByLex.set(c.lexemeId, list);
      if (c.harakatStage >= 2) plainReadyLexIds.add(c.lexemeId);
    }

    const trackMastery = { recognition: 0, production: 0, reading_plain: 0, listening: 0 };
    let trueMasteredCount = 0;
    let tier1MasteredCount = 0;
    let a1Tier1MasteredCount = 0;
    let fullFourMasteredCount = 0;
    let tier1FullFourMasteredCount = 0;
    for (const [lexId, list] of cardsByLex.entries()) {
      const status = getLexemeTrackStatus(list);
      if (status.recognition) trackMastery.recognition += 1;
      if (status.production) trackMastery.production += 1;
      if (status.reading_plain) trackMastery.reading_plain += 1;
      if (status.listening) trackMastery.listening += 1;
      const isMasteredForTrack = hasHarakatFading
        ? status.coreThreeMastered
        : status.recognition && status.production;
      if (isMasteredForTrack) {
        trueMasteredCount += 1;
        if (tier1Ids.has(lexId)) {
          tier1MasteredCount += 1;
          if (a1Tier1Ids.has(lexId)) a1Tier1MasteredCount += 1;
        }
      }
      if (hasHarakatFading && status.fullFourMastered) {
        fullFourMasteredCount += 1;
        if (tier1Ids.has(lexId)) tier1FullFourMasteredCount += 1;
      }
    }

    const introducedBySkill = new Map<string, number>();
    const totalBySkill = new Map<string, number>();
    for (const lex of tier1LexBySkill) {
      if (!lex.skillId) continue;
      totalBySkill.set(lex.skillId, (totalBySkill.get(lex.skillId) ?? 0) + 1);
      if (cardsByLex.has(lex.id)) {
        introducedBySkill.set(lex.skillId, (introducedBySkill.get(lex.skillId) ?? 0) + 1);
      }
    }

    const progressMap = new Map(progressRows.map((p) => [p.skillId, p]));
    const grammarMap = new Map(grammarRows.map((g) => [g.id, g]));

    let tier1Total = 0;
    let tier2Total = 0;
    let nateqPoolTotal = 0;
    let totalLexemes = 0;
    for (const row of lexCounts) {
      totalLexemes += row.count;
      if (row.tier === 1) tier1Total += row.count;
      if (row.tier === 2) tier2Total += row.count;
      if (row.source === "nateq") nateqPoolTotal += row.count;
    }

    // Respect declared stageCount instead of forcing Math.max(5, s.stageCount) on starter packs.
    const totalStages = skillRows.reduce((acc, s) => acc + Math.max(1, s.stageCount), 0);
    const completedStages = skillRows.reduce(
      (acc, s) => acc + Math.min(Math.max(1, s.stageCount), progressMap.get(s.id)?.stageCompleted ?? 0),
      0
    );
    const a1Skills = skillRows.filter((s) => a1SkillIds.has(s.id));
    const a1TotalStages = a1Skills.reduce((acc, s) => acc + Math.max(1, s.stageCount), 0);
    const a1CompletedStages = a1Skills.reduce(
      (acc, s) => acc + Math.min(Math.max(1, s.stageCount), progressMap.get(s.id)?.stageCompleted ?? 0),
      0
    );

    const rawUnits = unitRows.map((u) => {
      const unitSkills = skillRows
        .filter((s) => s.unitId === u.id)
        .map((s) => {
          const p = progressMap.get(s.id);
          const effectiveStageCount = Math.max(1, s.stageCount);
          const skillTotal = totalBySkill.get(s.id) ?? s.targetLexemeCount;
          const skillIntroduced = introducedBySkill.get(s.id) ?? 0;
          return {
            ...s,
            stageCount: effectiveStageCount,
            stageCompleted: p?.stageCompleted ?? 0,
            bestAccuracy: p?.bestAccuracy ?? 0,
            crownLevel: p?.crownLevel ?? 0,
            testedOut: p?.testedOut ?? false,
            lastPracticedAt: p?.lastPracticedAt ?? null,
            introducedCount: skillIntroduced,
            tier1Count: skillTotal,
            grammarNote: s.grammarNoteId ? grammarMap.get(s.grammarNoteId) ?? null : null,
          };
        });
      const uTotal = unitSkills.reduce((a, b) => a + b.stageCount, 0);
      const uDone = unitSkills.reduce((a, b) => a + Math.min(b.stageCount, b.stageCompleted), 0);
      const testedOutCount = unitSkills.filter((s) => s.testedOut).length;
      const grammarNote = grammarRows.find((g) => g.unitId === u.id) ?? null;

      return {
        ...u,
        grammarNote,
        skills: unitSkills,
        progressPct: uTotal > 0 ? Math.round((uDone / uTotal) * 100) : 0,
        testedOutCount,
        skillCount: unitSkills.length,
      };
    });

    const unlockMap = computeUnitUnlockMap(rawUnits);
    const units = rawUnits.map((u) => ({
      ...u,
      unlocked: unlockMap.get(u.id) ?? false,
    }));

    const dueLexemeCount = new Set(
      dueRows
        .filter((r) => r.cardKind === "lexeme")
        .map((r) => r.lexemeId)
        .filter((id): id is string => typeof id === "string")
    ).size;
    const dueNonLexemeCount = new Set(
      dueRows
        .filter((r) => r.cardKind !== "lexeme")
        .map((r) => r.cardKey ?? r.lexemeId)
        .filter((id): id is string => typeof id === "string")
    ).size;
    const dueCount = dueLexemeCount + dueNonLexemeCount;
    const todayStats = dailyRows[0];
    const streakMeta = computeForgivingStreak(
      streakDateRows.map((r) => r.date),
      today
    );
    const a1Tier1Total = a1Tier1Ids.size;
    const a1Readiness =
      a1TotalStages > 0 && a1Tier1Total > 0
        ? Math.min(
            100,
            Math.round(
              (a1CompletedStages / a1TotalStages) * 50 +
                (a1Tier1MasteredCount / a1Tier1Total) * 50
            )
          )
        : 0;
    const a2Readiness =
      totalStages > 0 && tier1Total > 0
        ? Math.min(
            100,
            Math.round((completedStages / totalStages) * 50 + (tier1MasteredCount / tier1Total) * 50)
          )
        : 0;

    return NextResponse.json({
      dialectId,
      prefs,
      units,
      grammarNotes: grammarRows,
      scenarios: scenarioRows,
      activeErrors: activeErrorRows,
      summary: {
        totalUnits: unitRows.length,
        totalSkills: skillRows.length,
        totalStages,
        completedStages,
        tier1Lexemes: tier1Total,
        tier1Count: tier1Total,
        tier2Lexemes: tier2Total,
        totalLexemes,
        nateqPoolTotal,
        verbCount: verbCountRows[0]?.count ?? 0,
        morphCount: morphCountRows[0]?.count ?? 0,
        passageCount: passageCountRows[0]?.count ?? 0,
        contrastCount: contrastCountRows[0]?.count ?? 0,
        dueCount,
        dueLexemeCount,
        dueNonLexemeCount,
        dueCardCount: dueRows.length,
        recentMistakesCount: activeErrorRows.reduce((acc, e) => acc + e.totalMisses, 0),
        activeErrorTagsCount: activeErrorRows.length,
        seenCount: cardsByLex.size,
        masteredCount: tier1MasteredCount,
        coreThreeMastered: tier1MasteredCount,
        fullFourMastered: tier1FullFourMasteredCount,
        fullFourMasteredAllTiers: fullFourMasteredCount,
        totalMasteredAllTiers: trueMasteredCount,
        plainReadyCount: plainReadyLexIds.size,
        trackMastery,
        a1ReadinessPct: a1Readiness,
        a1MasteredCount: a1Tier1MasteredCount,
        a1Tier1Count: a1Tier1Total,
        a2ReadinessPct: a2Readiness,
        todayCards: (todayStats?.cardsReviewed ?? 0) + (todayStats?.newCardsLearned ?? 0),
        todayGoal: prefs.dailyGoalCards,
        streak: streakMeta.streak,
        streakMeta,
      },
    });
  } catch (err) {
    console.error("curriculum GET error:", err);
    return NextResponse.json({ error: "Failed to load curriculum." }, { status: 500 });
  }
}
