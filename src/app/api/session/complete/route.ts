import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { trackIdSchema } from "@/lib/languages/registry";
import { todayIsoDate } from "@/lib/ai/models";
import { getStagePassThreshold } from "@/lib/engine/adaptive-policy";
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

    // Strict 85% unvoweled Test-Out gate — also seeds baseline FSRS recognition cards!
    if (p.mode === "placement" && p.unitId && passed) {
      const [unitSkills, unitLexemes] = await Promise.all([
        db.select().from(schema.skills).where(eq(schema.skills.unitId, p.unitId)),
        db
          .select({ id: schema.lexemes.id })
          .from(schema.lexemes)
          .where(and(eq(schema.lexemes.unitId, p.unitId), eq(schema.lexemes.a1Tier, 1))),
      ]);

      for (const s of unitSkills) {
        const effectiveStageCount = Math.max(5, s.stageCount);
        await db
          .insert(schema.userSkillProgress)
          .values({
            userId: user.id,
            skillId: s.id,
            dialectId: p.dialectId,
            stageCompleted: effectiveStageCount,
            bestAccuracy: accuracyPct,
            crownLevel: 3,
            testedOut: true,
            lastPracticedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [schema.userSkillProgress.userId, schema.userSkillProgress.skillId],
            set: {
              stageCompleted: effectiveStageCount,
              bestAccuracy: sql`greatest(${schema.userSkillProgress.bestAccuracy}, ${accuracyPct})`,
              crownLevel: 3,
              testedOut: true,
              lastPracticedAt: new Date(),
            },
          });
      }

      if (unitLexemes.length > 0) {
        const now = new Date();
        const seeded = await scheduleFsrsReview({ grade: Rating.Good, now });
        const seededSkills = ["recognition", "production", "reading_plain"] as const;
        await db
          .insert(schema.userFsrsCards)
          .values(
            unitLexemes.flatMap((lex) =>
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
      skillUnlocked = true;
    }

    await db
      .insert(schema.dailyActivity)
      .values({
        userId: user.id,
        dialectId: p.dialectId,
        date: todayIsoDate(),
        lessonsCompleted: passed ? 1 : 0,
      })
      .onConflictDoUpdate({
        target: [
          schema.dailyActivity.userId,
          schema.dailyActivity.dialectId,
          schema.dailyActivity.date,
        ],
        set: {
          lessonsCompleted: sql`${schema.dailyActivity.lessonsCompleted} + ${passed ? 1 : 0}`,
        },
      });

    return NextResponse.json({
      ok: true,
      accuracyPct,
      requiredAccuracyPct,
      passed,
      skillUnlocked,
      waveSavedOnly,
    });
  } catch (err) {
    console.error("session/complete error:", err);
    return NextResponse.json({ error: "Failed to save session." }, { status: 500 });
  }
}
