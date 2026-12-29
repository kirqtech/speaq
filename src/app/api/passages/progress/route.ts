import { NextResponse } from "next/server";
import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { todayIsoDate } from "@/lib/ai/models";
import { trackIdSchema } from "@/lib/languages/registry";
import { checkRateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  passageId: z.string().min(1),
  dialectId: trackIdSchema,
  scorePct: z.number().min(0).max(100),
  wasPlain: z.boolean().default(false),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = checkRateLimit(`passages:progress:${user.id}`, { max: 60, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many progress updates. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid passage progress." }, { status: 400 });
  }

  const db = getDb();
  const { passageId, dialectId, scorePct, wasPlain } = parsed.data;
  const [exists] = await db
    .select({ id: schema.readingPassages.id })
    .from(schema.readingPassages)
    .where(eq(schema.readingPassages.id, passageId))
    .limit(1);

  if (!exists) {
    return NextResponse.json({ error: "Reading passage not found." }, { status: 404 });
  }

  const passed = scorePct >= 75;
  await db
    .insert(schema.userPassageProgress)
    .values({
      userId: user.id,
      passageId,
      dialectId,
      bestScorePct: scorePct,
      completedPlain: wasPlain && passed,
      readsCount: 1,
      lastReadAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [schema.userPassageProgress.userId, schema.userPassageProgress.passageId],
      set: {
        bestScorePct: sql`greatest(${schema.userPassageProgress.bestScorePct}, ${scorePct})`,
        completedPlain: sql`${schema.userPassageProgress.completedPlain} or (${wasPlain && passed})`,
        readsCount: sql`${schema.userPassageProgress.readsCount} + 1`,
        lastReadAt: new Date(),
      },
    });

  await db
    .insert(schema.dailyActivity)
    .values({
      userId: user.id,
      dialectId,
      date: todayIsoDate(),
      lessonsCompleted: passed ? 1 : 0,
      minutesStudied: 2,
    })
    .onConflictDoUpdate({
      target: [
        schema.dailyActivity.userId,
        schema.dailyActivity.dialectId,
        schema.dailyActivity.date,
      ],
      set: {
        lessonsCompleted: sql`${schema.dailyActivity.lessonsCompleted} + ${passed ? 1 : 0}`,
        minutesStudied: sql`${schema.dailyActivity.minutesStudied} + 2`,
      },
    });

  return NextResponse.json({ ok: true, passed });
}
