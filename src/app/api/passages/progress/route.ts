import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";

const bodySchema = z.object({
  passageId: z.string().min(1),
  dialectId: z.enum(["shami", "algerian"]),
  scorePct: z.number().min(0).max(100),
  wasPlain: z.boolean().default(false),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid passage progress." }, { status: 400 });
  }

  const db = getDb();
  const { passageId, dialectId, scorePct, wasPlain } = parsed.data;
  await db
    .insert(schema.userPassageProgress)
    .values({
      userId: user.id,
      passageId,
      dialectId,
      bestScorePct: scorePct,
      completedPlain: wasPlain && scorePct >= 66,
      readsCount: 1,
      lastReadAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [schema.userPassageProgress.userId, schema.userPassageProgress.passageId],
      set: {
        bestScorePct: sql`greatest(${schema.userPassageProgress.bestScorePct}, ${scorePct})`,
        completedPlain: sql`${schema.userPassageProgress.completedPlain} or (${wasPlain && scorePct >= 66})`,
        readsCount: sql`${schema.userPassageProgress.readsCount} + 1`,
        lastReadAt: new Date(),
      },
    });

  return NextResponse.json({ ok: true });
}
