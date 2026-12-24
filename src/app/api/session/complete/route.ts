import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { todayIsoDate } from "@/lib/ai/models";
import { getStagePassThreshold } from "@/lib/engine/adaptive-policy";

const completeSchema = z.object({
  sessionId: z.string().uuid().nullable().optional(),
  dialectId: z.enum(["shami", "algerian"]),
  mode: z.string(),
  skillId: z.string().nullable().optional(),
  unitId: z.string().nullable().optional(),
  stageNumber: z.number().int().min(1).max(6).optional(),
  cardsSeen: z.number().int().min(0),
  cardsCorrect: z.number().int().min(0),
  avgResponseMs: z.number().int().min(0).default(0),
  wpm: z.number().min(0).max(400).nullable().optional(),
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
    const accuracyPct = p.cardsSeen > 0 ? Math.round((p.cardsCorrect / p.cardsSeen) * 100) : 0;
    const requiredAccuracyPct = getStagePassThreshold(p.stageNumber ?? 1, p.mode);
    const passed = accuracyPct >= requiredAccuracyPct;
    const db = getDb();

    if (p.sessionId) {
      await db
        .update(schema.learningSessions)
        .set({
          completedAt: new Date(),
          cardsSeen: p.cardsSeen,
          cardsCorrect: p.cardsCorrect,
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
    if (p.mode === "lesson" && p.skillId && passed) {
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

        const completedStage = p.stageNumber ?? 1;
        const nextStageCompleted = Math.min(
          effectiveStageCount,
          Math.max(existing?.stageCompleted ?? 0, completedStage)
        );
        const crownLevel =
          nextStageCompleted >= effectiveStageCount
            ? 3
            : nextStageCompleted >= 3
              ? 2
              : 1;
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
        skillUnlocked = nextStageCompleted > (existing?.stageCompleted ?? 0);
      }
    }

    // Strict 85% unvoweled Test-Out gate!
    if (p.mode === "placement" && p.unitId && passed) {
      const unitSkills = await db
        .select()
        .from(schema.skills)
        .where(eq(schema.skills.unitId, p.unitId));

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
    });
  } catch (err) {
    console.error("session/complete error:", err);
    return NextResponse.json({ error: "Failed to save session." }, { status: 500 });
  }
}
