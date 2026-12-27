import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { trackIdSchema } from "@/lib/languages/registry";
import { todayIsoDate } from "@/lib/ai/models";
import {
  evaluatePlacementSkillResults,
  getStagePassThreshold,
  type PlacementAttempt,
} from "@/lib/engine/adaptive-policy";
import { Rating, scheduleFsrsReview } from "@/lib/fsrs/scheduler";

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
        wasCorrect: z.boolean(),
      })
    )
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
    const boundedCorrect = Math.min(p.cardsCorrect, p.cardsSeen);
    const accuracyPct = p.cardsSeen > 0 ? Math.round((boundedCorrect / p.cardsSeen) * 100) : 0;
    const requiredAccuracyPct = getStagePassThreshold(p.stageNumber ?? 1, p.mode);
    const passed = accuracyPct >= requiredAccuracyPct;
    const db = getDb();

    if (p.sessionId) {
      await db
        .update(schema.learningSessions)
        .set({
          completedAt: new Date(),
          cardsSeen: p.cardsSeen,
          cardsCorrect: boundedCorrect,
          accuracyPct,
          avgResponseMs: p.avgResponseMs,
          wpm: p.wpm ?? null,
        })
        .where(
          and(
            eq(schema.learningSessions.id, p.sessionId),
            eq(schema.learningSessions.userId, user.id)
          )
        );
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
          const effectiveStageCount = Math.max(5, skill.stageCount);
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
      const [unitSkills, unitLexemes, sessionRows] = await Promise.all([
        db.select().from(schema.skills).where(eq(schema.skills.unitId, p.unitId)),
        db
          .select({ id: schema.lexemes.id, skillId: schema.lexemes.skillId })
          .from(schema.lexemes)
          .where(eq(schema.lexemes.unitId, p.unitId)),
        p.sessionId
          ? db
              .select({
                startedAt: schema.learningSessions.startedAt,
                summary: schema.learningSessions.summary,
              })
              .from(schema.learningSessions)
              .where(
                and(
                  eq(schema.learningSessions.id, p.sessionId),
                  eq(schema.learningSessions.userId, user.id)
                )
              )
              .limit(1)
          : Promise.resolve([]),
      ]);

      const unitLexemeIds = new Set(unitLexemes.map((l) => l.id));
      const lexemeToSkillId = new Map(unitLexemes.map((l) => [l.id, l.skillId]));

      const sessionRow = sessionRows[0];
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
      if (p.attempts && p.attempts.length > 0) {
        attempts = p.attempts.map((a) => ({
          lexemeId: a.lexemeId ?? null,
          skillId:
            a.skillId ??
            (a.lexemeId
              ? (planLexemeToSkill.get(a.lexemeId) ?? lexemeToSkillId.get(a.lexemeId) ?? null)
              : null),
          wasCorrect: a.wasCorrect,
        }));
      } else if (sessionRow?.startedAt) {
        const logs = await db
          .select({
            lexemeId: schema.reviewLogs.lexemeId,
            wasCorrect: schema.reviewLogs.wasCorrect,
          })
          .from(schema.reviewLogs)
          .where(
            and(
              eq(schema.reviewLogs.userId, user.id),
              eq(schema.reviewLogs.dialectId, p.dialectId),
              gte(schema.reviewLogs.createdAt, sessionRow.startedAt)
            )
          );

        attempts = logs
          .filter(
            (log) =>
              planLexemeToSkill.size === 0
                ? unitLexemeIds.has(log.lexemeId)
                : planLexemeToSkill.has(log.lexemeId)
          )
          .map((log) => ({
            lexemeId: log.lexemeId,
            skillId:
              planLexemeToSkill.get(log.lexemeId) ?? lexemeToSkillId.get(log.lexemeId) ?? null,
            wasCorrect: log.wasCorrect,
          }));
      }

      const evaluation = evaluatePlacementSkillResults({
        unitSkills: unitSkills.map((s) => ({ id: s.id, stageCount: s.stageCount })),
        attempts,
        overallAccuracyPct: accuracyPct,
        requiredOverallPct: requiredAccuracyPct,
      });

      const passedSkillSet = new Set(evaluation.passedSkillIds);
      const passedSkills = unitSkills.filter((s) => passedSkillSet.has(s.id));
      for (const s of passedSkills) {
        const skillOutcome = evaluation.skillOutcomes.find((o) => o.skillId === s.id);
        const skillAccuracy = skillOutcome?.accuracyPct ?? accuracyPct;
        const effectiveStageCount = Math.max(5, s.stageCount);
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
          const seededSkills = ["recognition", "production", "reading_plain"] as const;
          await db
            .insert(schema.userFsrsCards)
            .values(
              validSeedIds.flatMap((lex) =>
                seededSkills.map((skill) => ({
                  userId: user.id,
                  dialectId: p.dialectId,
                  lexemeId: lex.id,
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
                }))
              )
            )
            .onConflictDoNothing();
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
      ...(placementResult ? { placementResult } : {}),
    });
  } catch (err) {
    console.error("session/complete error:", err);
    return NextResponse.json({ error: "Failed to save session." }, { status: 500 });
  }
}
