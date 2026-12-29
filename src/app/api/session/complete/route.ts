import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { getPackForTrack, trackIdSchema } from "@/lib/languages/registry";
import { todayIsoDate } from "@/lib/ai/models";
import {
  evaluatePlacementSkillResults,
  getStagePassThreshold,
  type PlacementAttempt,
} from "@/lib/engine/adaptive-policy";
import {
  computeEffectiveFsrsRating,
  extractHintLevelFromLog,
  extractSessionIdFromLog,
  fsrsCardKeySchema,
  fsrsCardKindSchema,
  isRetryLog,
  Rating,
  resolveCardRef,
  scheduleFsrsReview,
  toPolymorphicCardColumns,
  type FsrsCardRef,
  type FSRSCardSkill,
} from "@/lib/fsrs/scheduler";

const completeSchema = z.object({
  sessionId: z.string().uuid().nullable().optional(),
  dialectId: trackIdSchema,
  mode: z.string(),
  skillId: z.string().nullable().optional(),
  unitId: z.string().nullable().optional(),
  stageNumber: z.number().int().min(1).max(6).optional(),
  cardsSeen: z.number().int().min(0),
  cardsCorrect: z.number().int().min(0),
  avgResponseMs: z.number().int().min(0).default(0),
  wpm: z.number().min(0).max(400).nullable().optional(),
  /** False when a Stage 1 micro-wave finished but more waves remain in the skill */
  waveCompletesStage1: z.boolean().optional(),
  /** Optional explicit per-item attempts for placement / test-out grading */
  attempts: z
    .array(
      z.object({
        skillId: z.string().nullable().optional(),
        lexemeId: z.string().nullable().optional(),
        cardKind: fsrsCardKindSchema.optional(),
        cardSubtype: z.string().min(1).max(40).optional(),
        cardKey: fsrsCardKeySchema.optional(),
        fsrsSkill: z.enum(["recognition", "production", "reading_plain", "listening"]).optional(),
        hintLevelUsed: z.number().int().min(0).max(3).optional(),
        wasCorrect: z.boolean(),
      })
    )
    .optional(),
  /** Optional non-lexeme drill/pattern/scenario results to schedule atomically in FSRS. */
  drillResults: z
    .array(
      z.object({
        cardKind: z.enum(["drill", "pattern", "scenario"]).optional(),
        cardSubtype: z.string().min(1).max(40).optional(),
        cardKey: fsrsCardKeySchema.optional(),
        refId: z.string().min(1).max(140).optional(),
        exerciseKind: z.string().min(1).max(40).optional(),
        fsrsSkill: z.enum(["recognition", "production", "reading_plain", "listening"]).optional(),
        hintLevelUsed: z.number().int().min(0).max(3).optional(),
        responseMs: z.number().int().min(0).max(300000).optional(),
        wasCorrect: z.boolean(),
      })
    )
    .max(100)
    .optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = completeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid completion payload." }, { status: 400 });
    }

    const p = parsed.data;

    // Validate any explicit non-lexeme drillResults up front before touching the DB.
    const resolvedDrills: Array<{
      cardRef: FsrsCardRef;
      skill: FSRSCardSkill;
      wasCorrect: boolean;
      hintLevelUsed: number;
      responseMs: number;
    }> = [];
    if (p.drillResults && p.drillResults.length > 0) {
      for (const item of p.drillResults) {
        const refRes = resolveCardRef({
          exerciseKind: item.exerciseKind,
          lexemeId: item.refId ?? null,
          cardKind: item.cardKind,
          cardSubtype: item.cardSubtype,
          cardKey: item.cardKey,
          hasLexemeRow: false,
        });
        if (!refRes.ok) {
          return NextResponse.json(
            { error: `Invalid drillResults entry: ${refRes.message}` },
            { status: 400 }
          );
        }
        if (refRes.cardRef.cardKind === "lexeme") {
          return NextResponse.json(
            { error: "drillResults entries must reference non-lexeme cards (drill, pattern, or scenario)." },
            { status: 400 }
          );
        }
        resolvedDrills.push({
          cardRef: refRes.cardRef,
          skill: item.fsrsSkill ?? "production",
          wasCorrect: item.wasCorrect,
          hintLevelUsed: item.hintLevelUsed ?? 0,
          responseMs: item.responseMs ?? 4000,
        });
      }
    }

    const requiredAccuracyPct = getStagePassThreshold(p.stageNumber ?? 1, p.mode);
    const db = getDb();

    let existingSession: {
      id: string;
      startedAt: Date;
      completedAt: Date | null;
      accuracyPct: number;
      summary: Record<string, unknown> | null;
    } | null = null;

    if (p.sessionId) {
      const [found] = await db
        .select({
          id: schema.learningSessions.id,
          startedAt: schema.learningSessions.startedAt,
          completedAt: schema.learningSessions.completedAt,
          accuracyPct: schema.learningSessions.accuracyPct,
          summary: schema.learningSessions.summary,
        })
        .from(schema.learningSessions)
        .where(
          and(
            eq(schema.learningSessions.id, p.sessionId),
            eq(schema.learningSessions.userId, user.id)
          )
        )
        .limit(1);

      if (!found) {
        return NextResponse.json({ error: "Session not found." }, { status: 404 });
      }
      if (found.completedAt) {
        const savedAccuracyPct = Math.round(found.accuracyPct ?? 0);
        return NextResponse.json({
          ok: true,
          alreadyCompleted: true,
          accuracyPct: savedAccuracyPct,
          requiredAccuracyPct,
          passed: savedAccuracyPct >= requiredAccuracyPct,
          skillUnlocked: false,
          waveSavedOnly: false,
        });
      }
      existingSession = found;
    }

    let effectiveCardsSeen = p.cardsSeen;
    let effectiveCardsCorrect = Math.min(p.cardsCorrect, p.cardsSeen);

    // For lesson sessions, derive/bound counts against server reviewLogs when present
    // so clients cannot arbitrarily forge completion accuracy.
    if (p.mode === "lesson" && existingSession) {
      const lessonLogs = await db
        .select({
          wasCorrect: schema.reviewLogs.wasCorrect,
          fsrsLog: schema.reviewLogs.fsrsLog,
        })
        .from(schema.reviewLogs)
        .where(
          and(
            eq(schema.reviewLogs.userId, user.id),
            eq(schema.reviewLogs.dialectId, p.dialectId),
            gte(schema.reviewLogs.createdAt, existingSession.startedAt)
          )
        );
      const bySessionId = lessonLogs.filter(
        (log) => extractSessionIdFromLog(log.fsrsLog) === existingSession.id
      );
      const sourceLogs = bySessionId.length > 0 ? bySessionId : lessonLogs;
      const filteredLogs = sourceLogs.filter((log) => !isRetryLog(log.fsrsLog));

      if (filteredLogs.length > 0) {
        effectiveCardsSeen = filteredLogs.length;
        effectiveCardsCorrect = filteredLogs.filter(
          (log) => log.wasCorrect && extractHintLevelFromLog(log.fsrsLog) < 3
        ).length;
      }
    }

    const boundedCorrect = Math.min(effectiveCardsCorrect, effectiveCardsSeen);
    const accuracyPct =
      effectiveCardsSeen > 0 ? Math.round((boundedCorrect / effectiveCardsSeen) * 100) : 0;
    const passed = accuracyPct >= requiredAccuracyPct;

    // Atomically claim the session before mutating skill progress or dailyActivity.
    // Prevents concurrent completion calls from double-incrementing lessonsCompleted.
    if (p.sessionId && existingSession) {
      const claimed = await db
        .update(schema.learningSessions)
        .set({
          completedAt: new Date(),
          cardsSeen: effectiveCardsSeen,
          cardsCorrect: boundedCorrect,
          accuracyPct,
          avgResponseMs: p.avgResponseMs,
          wpm: p.wpm ?? null,
        })
        .where(
          and(
            eq(schema.learningSessions.id, p.sessionId),
            eq(schema.learningSessions.userId, user.id),
            isNull(schema.learningSessions.completedAt)
          )
        )
        .returning({ id: schema.learningSessions.id });

      if (!claimed[0]) {
        const [reloaded] = await db
          .select({ accuracyPct: schema.learningSessions.accuracyPct })
          .from(schema.learningSessions)
          .where(
            and(
              eq(schema.learningSessions.id, p.sessionId),
              eq(schema.learningSessions.userId, user.id)
            )
          )
          .limit(1);
        const savedAccuracyPct = Math.round(reloaded?.accuracyPct ?? 0);
        return NextResponse.json({
          ok: true,
          alreadyCompleted: true,
          accuracyPct: savedAccuracyPct,
          requiredAccuracyPct,
          passed: savedAccuracyPct >= requiredAccuracyPct,
          skillUnlocked: false,
          waveSavedOnly: false,
        });
      }
    }

    let skillUnlocked = false;
    let waveSavedOnly = false;
    let finalPassed = passed;
    let placementResult: {
      allSkillsPassed: boolean;
      passedSkillIds: string[];
      failedSkillIds: string[];
      untestedSkillIds: string[];
      skillOutcomes: Array<{
        skillId: string;
        testedCount: number;
        correctCount: number;
        accuracyPct: number;
        passed: boolean;
        reason: "passed" | "untested" | "low_coverage" | "low_accuracy";
      }>;
      seededLexemeCount: number;
    } | null = null;

    if (p.mode === "lesson" && p.skillId && passed) {
      const completedStage = p.stageNumber ?? 1;
      // Multi-wave Stage 1: don't unlock Stage 2 until ALL words in the skill have been introduced!
      if (completedStage === 1 && p.waveCompletesStage1 === false) {
        waveSavedOnly = true;
      } else {
        const [skill] = await db
          .select()
          .from(schema.skills)
          .where(eq(schema.skills.id, p.skillId))
          .limit(1);

        if (skill) {
          const effectiveStageCount = Math.max(1, skill.stageCount);
          const [existing] = await db
            .select()
            .from(schema.userSkillProgress)
            .where(
              and(
                eq(schema.userSkillProgress.userId, user.id),
                eq(schema.userSkillProgress.skillId, p.skillId)
              )
            )
            .limit(1);

          // Server-side guard: prevent jumping past nextStage without clearing previous stage
          const currentCompleted = existing?.stageCompleted ?? 0;
          const canAdvance = completedStage <= currentCompleted + 1 || Boolean(existing?.testedOut);
          const nextStageCompleted = canAdvance
            ? Math.min(effectiveStageCount, Math.max(currentCompleted, completedStage))
            : currentCompleted;

          const crownLevel =
            nextStageCompleted >= effectiveStageCount
              ? 3
              : nextStageCompleted >= 3
                ? 2
                : nextStageCompleted >= 1
                  ? 1
                  : 0;
          const bestAccuracy = Math.max(existing?.bestAccuracy ?? 0, accuracyPct);

          if (existing) {
            await db
              .update(schema.userSkillProgress)
              .set({
                stageCompleted: nextStageCompleted,
                bestAccuracy,
                crownLevel,
                lastPracticedAt: new Date(),
              })
              .where(eq(schema.userSkillProgress.id, existing.id));
          } else {
            await db.insert(schema.userSkillProgress).values({
              userId: user.id,
              skillId: p.skillId,
              dialectId: p.dialectId,
              stageCompleted: nextStageCompleted,
              bestAccuracy,
              crownLevel,
              lastPracticedAt: new Date(),
            });
          }
          skillUnlocked = nextStageCompleted > currentCompleted;
        }
      }
    }

    // Per-skill Test-Out credit & honest FSRS seeding (never mark untested/failed skills done!)
    if (p.mode === "placement" && p.unitId) {
      const [unitSkills, unitLexemes] = await Promise.all([
        db.select().from(schema.skills).where(eq(schema.skills.unitId, p.unitId)),
        db
          .select({ id: schema.lexemes.id, skillId: schema.lexemes.skillId })
          .from(schema.lexemes)
          .where(eq(schema.lexemes.unitId, p.unitId)),
      ]);

      const unitLexemeIds = new Set(unitLexemes.map((l) => l.id));
      const lexemeToSkillId = new Map(unitLexemes.map((l) => [l.id, l.skillId]));

      const sessionRow = existingSession;
      const rawPlan = (
        sessionRow?.summary as
          | {
              placementPlan?: {
                unitId?: string;
                items?: Array<{ lexemeId?: string; skillId?: string | null }>;
              };
            }
          | null
          | undefined
      )?.placementPlan;
      const planLexemeToSkill = new Map<string, string | null>();
      if (rawPlan?.items && (!rawPlan.unitId || rawPlan.unitId === p.unitId)) {
        for (const item of rawPlan.items) {
          if (item.lexemeId && !planLexemeToSkill.has(item.lexemeId)) {
            planLexemeToSkill.set(item.lexemeId, item.skillId ?? null);
          }
        }
      }

      let attempts: PlacementAttempt[] = [];
      const testedSkillsByLexeme = new Map<string, Set<FSRSCardSkill>>();
      const pack = getPackForTrack(p.dialectId);
      const allowReadingPlain = pack.features.hasHarakatFading;

      const recordTestedSkill = (lexemeId: string | null | undefined, fsrsSkill: string | null | undefined) => {
        if (!lexemeId || !fsrsSkill) return;
        if (fsrsSkill === "reading_plain" && !allowReadingPlain) return;
        if (
          fsrsSkill !== "recognition" &&
          fsrsSkill !== "production" &&
          fsrsSkill !== "reading_plain" &&
          fsrsSkill !== "listening"
        ) {
          return;
        }
        const bucket = testedSkillsByLexeme.get(lexemeId) ?? new Set<FSRSCardSkill>();
        bucket.add(fsrsSkill);
        testedSkillsByLexeme.set(lexemeId, bucket);
      };

      // Prefer authoritative server-side reviewLogs whenever sessionId is present and matching logs exist
      let usedServerLogs = false;
      if (p.sessionId) {
        const logs = await db
          .select({
            lexemeId: schema.reviewLogs.lexemeId,
            skill: schema.reviewLogs.skill,
            wasCorrect: schema.reviewLogs.wasCorrect,
            fsrsLog: schema.reviewLogs.fsrsLog,
          })
          .from(schema.reviewLogs)
          .where(
            sessionRow?.startedAt
              ? and(
                  eq(schema.reviewLogs.userId, user.id),
                  eq(schema.reviewLogs.dialectId, p.dialectId),
                  gte(schema.reviewLogs.createdAt, sessionRow.startedAt)
                )
              : and(
                  eq(schema.reviewLogs.userId, user.id),
                  eq(schema.reviewLogs.dialectId, p.dialectId)
                )
          );

        const bySessionId = logs.filter(
          (log) => extractSessionIdFromLog(log.fsrsLog) === p.sessionId
        );
        const sourceLogs = bySessionId.length > 0 ? bySessionId : sessionRow?.startedAt ? logs : [];
        const filteredLogs = sourceLogs.filter(
          (log): log is typeof log & { lexemeId: string } =>
            typeof log.lexemeId === "string" &&
            log.lexemeId.length > 0 &&
            !isRetryLog(log.fsrsLog) &&
            extractHintLevelFromLog(log.fsrsLog) < 2 &&
            (planLexemeToSkill.size === 0
              ? unitLexemeIds.has(log.lexemeId)
              : planLexemeToSkill.has(log.lexemeId))
        );

        if (filteredLogs.length > 0) {
          usedServerLogs = true;
          attempts = filteredLogs.map((log) => {
            if (log.wasCorrect) recordTestedSkill(log.lexemeId, log.skill);
            return {
              lexemeId: log.lexemeId,
              skillId:
                planLexemeToSkill.get(log.lexemeId) ?? lexemeToSkillId.get(log.lexemeId) ?? null,
              wasCorrect: log.wasCorrect,
              hintLevelUsed: extractHintLevelFromLog(log.fsrsLog),
            };
          });
        }
      }

      if (!usedServerLogs && p.attempts && p.attempts.length > 0) {
        attempts = p.attempts
          .filter((a) => (a.hintLevelUsed ?? 0) < 2)
          .map((a) => {
            if (a.wasCorrect) recordTestedSkill(a.lexemeId, a.fsrsSkill ?? "recognition");
            return {
              lexemeId: a.lexemeId ?? null,
              skillId:
                a.skillId ??
                (a.lexemeId
                  ? (planLexemeToSkill.get(a.lexemeId) ?? lexemeToSkillId.get(a.lexemeId) ?? null)
                  : null),
              wasCorrect: a.wasCorrect,
              hintLevelUsed: a.hintLevelUsed ?? 0,
            };
          });
      }

      const evaluation = evaluatePlacementSkillResults({
        unitSkills: unitSkills.map((s) => ({ id: s.id, stageCount: s.stageCount })),
        attempts,
        overallAccuracyPct: usedServerLogs ? undefined : accuracyPct,
        requiredOverallPct: requiredAccuracyPct,
      });

      const passedSkillSet = new Set(evaluation.passedSkillIds);
      const passedSkills = unitSkills.filter((s) => passedSkillSet.has(s.id));
      for (const s of passedSkills) {
        const skillOutcome = evaluation.skillOutcomes.find((o) => o.skillId === s.id);
        const skillAccuracy = skillOutcome?.accuracyPct ?? accuracyPct;
        const effectiveStageCount = Math.max(1, s.stageCount);
        await db
          .insert(schema.userSkillProgress)
          .values({
            userId: user.id,
            skillId: s.id,
            dialectId: p.dialectId,
            stageCompleted: effectiveStageCount,
            bestAccuracy: skillAccuracy,
            crownLevel: 3,
            testedOut: true,
            lastPracticedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [schema.userSkillProgress.userId, schema.userSkillProgress.skillId],
            set: {
              stageCompleted: effectiveStageCount,
              bestAccuracy: sql`greatest(${schema.userSkillProgress.bestAccuracy}, ${skillAccuracy})`,
              crownLevel: 3,
              testedOut: true,
              lastPracticedAt: new Date(),
            },
          });
      }

      const seedLexemeIds = evaluation.correctLexemeIds.filter((id) => unitLexemeIds.has(id));
      if (seedLexemeIds.length > 0) {
        const validSeedIds = await db
          .select({ id: schema.lexemes.id })
          .from(schema.lexemes)
          .where(inArray(schema.lexemes.id, seedLexemeIds));

        if (validSeedIds.length > 0) {
          const now = new Date();
          const seeded = await scheduleFsrsReview({ grade: Rating.Good, now });
          const seedRows = validSeedIds.flatMap((lex) => {
            const tested = testedSkillsByLexeme.get(lex.id);
            const skillsToSeed: FSRSCardSkill[] =
              tested && tested.size > 0 ? Array.from(tested) : ["recognition"];
            return skillsToSeed
              .filter((skill) => skill !== "reading_plain" || allowReadingPlain)
              .map((skill) => ({
                userId: user.id,
                dialectId: p.dialectId,
                lexemeId: lex.id,
                cardKind: "lexeme" as const,
                cardKey: lex.id,
                skill,
                state: seeded.state,
                dueAt: seeded.dueAt,
                stability: seeded.stability,
                difficulty: seeded.difficulty,
                elapsedDays: seeded.elapsedDays,
                scheduledDays: seeded.scheduledDays,
                learningSteps: seeded.learningSteps,
                reps: seeded.reps,
                lapses: seeded.lapses,
                lastReviewAt: seeded.lastReviewAt,
                harakatStage: seeded.harakatStage,
                correctStreak: 1,
                totalCorrect: 1,
                totalWrong: 0,
                rawCard: seeded.rawCard,
              }));
          });
          if (seedRows.length > 0) {
            await db.insert(schema.userFsrsCards).values(seedRows).onConflictDoNothing();
          }
        }
      }

      finalPassed = evaluation.overallPassed;
      skillUnlocked = evaluation.passedSkillIds.length > 0;
      placementResult = {
        allSkillsPassed: evaluation.allSkillsPassed,
        passedSkillIds: evaluation.passedSkillIds,
        failedSkillIds: evaluation.failedSkillIds,
        untestedSkillIds: evaluation.untestedSkillIds,
        skillOutcomes: evaluation.skillOutcomes,
        seededLexemeCount: seedLexemeIds.length,
      };
    }

    let drillsScheduled = 0;
    if (resolvedDrills.length > 0) {
      const now = new Date();
      for (const drill of resolvedDrills) {
        const cardCols = toPolymorphicCardColumns(drill.cardRef);
        const [existing] = await db
          .select({
            id: schema.userFsrsCards.id,
            reps: schema.userFsrsCards.reps,
            rawCard: schema.userFsrsCards.rawCard,
            harakatStage: schema.userFsrsCards.harakatStage,
            correctStreak: schema.userFsrsCards.correctStreak,
            totalCorrect: schema.userFsrsCards.totalCorrect,
            totalWrong: schema.userFsrsCards.totalWrong,
          })
          .from(schema.userFsrsCards)
          .where(
            and(
              eq(schema.userFsrsCards.userId, user.id),
              eq(schema.userFsrsCards.dialectId, p.dialectId),
              eq(schema.userFsrsCards.cardKey, cardCols.cardKey),
              eq(schema.userFsrsCards.skill, drill.skill)
            )
          )
          .limit(1);

        const grade = computeEffectiveFsrsRating({
          wasCorrect: drill.wasCorrect,
          hintLevel: drill.hintLevelUsed,
          responseMs: drill.responseMs,
          reps: existing?.reps ?? 0,
        });
        const cleanCorrect = drill.wasCorrect && drill.hintLevelUsed < 3;
        const fsrsResult = await scheduleFsrsReview({
          existingRawCard: existing?.reps ? existing.rawCard ?? null : null,
          previousHarakatStage: existing?.harakatStage ?? 0,
          grade,
          now,
        });

        await db
          .insert(schema.userFsrsCards)
          .values({
            userId: user.id,
            dialectId: p.dialectId,
            lexemeId: null,
            cardKind: cardCols.cardKind,
            cardKey: cardCols.cardKey,
            skill: drill.skill,
            state: fsrsResult.state,
            dueAt: fsrsResult.dueAt,
            stability: fsrsResult.stability,
            difficulty: fsrsResult.difficulty,
            elapsedDays: fsrsResult.elapsedDays,
            scheduledDays: fsrsResult.scheduledDays,
            learningSteps: fsrsResult.learningSteps,
            reps: fsrsResult.reps,
            lapses: fsrsResult.lapses,
            lastReviewAt: fsrsResult.lastReviewAt,
            harakatStage: fsrsResult.harakatStage,
            correctStreak: cleanCorrect ? (existing?.correctStreak ?? 0) + 1 : 0,
            totalCorrect: (existing?.totalCorrect ?? 0) + (cleanCorrect ? 1 : 0),
            totalWrong: (existing?.totalWrong ?? 0) + (cleanCorrect ? 0 : 1),
            rawCard: fsrsResult.rawCard,
          })
          .onConflictDoUpdate({
            target: [
              schema.userFsrsCards.userId,
              schema.userFsrsCards.dialectId,
              schema.userFsrsCards.cardKey,
              schema.userFsrsCards.skill,
            ],
            set: {
              cardKind: cardCols.cardKind,
              state: fsrsResult.state,
              dueAt: fsrsResult.dueAt,
              stability: fsrsResult.stability,
              difficulty: fsrsResult.difficulty,
              elapsedDays: fsrsResult.elapsedDays,
              scheduledDays: fsrsResult.scheduledDays,
              learningSteps: fsrsResult.learningSteps,
              reps: fsrsResult.reps,
              lapses: fsrsResult.lapses,
              lastReviewAt: fsrsResult.lastReviewAt,
              harakatStage: fsrsResult.harakatStage,
              correctStreak: cleanCorrect
                ? sql`${schema.userFsrsCards.correctStreak} + 1`
                : 0,
              totalCorrect: sql`${schema.userFsrsCards.totalCorrect} + ${cleanCorrect ? 1 : 0}`,
              totalWrong: sql`${schema.userFsrsCards.totalWrong} + ${cleanCorrect ? 0 : 1}`,
              rawCard: fsrsResult.rawCard,
            },
          });
        drillsScheduled += 1;
      }
    }

    await db
      .insert(schema.dailyActivity)
      .values({
        userId: user.id,
        dialectId: p.dialectId,
        date: todayIsoDate(),
        lessonsCompleted: finalPassed ? 1 : 0,
      })
      .onConflictDoUpdate({
        target: [
          schema.dailyActivity.userId,
          schema.dailyActivity.dialectId,
          schema.dailyActivity.date,
        ],
        set: {
          lessonsCompleted: sql`${schema.dailyActivity.lessonsCompleted} + ${finalPassed ? 1 : 0}`,
        },
      });

    return NextResponse.json({
      ok: true,
      accuracyPct,
      requiredAccuracyPct,
      passed: finalPassed,
      skillUnlocked,
      waveSavedOnly,
      ...(drillsScheduled > 0 ? { drillsScheduled } : {}),
      ...(placementResult ? { placementResult } : {}),
    });
  } catch (err) {
    console.error("session/complete error:", err);
    return NextResponse.json({ error: "Failed to save session." }, { status: 500 });
  }
}
