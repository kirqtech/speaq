import { NextResponse } from "next/server";
import { z } from "zod";
import { and, desc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import { generateMiniStory } from "@/lib/ai/gemini";

const storySchema = z.object({
  dialectId: z.enum(["shami", "algerian"]).optional(),
  topic: z.string().trim().min(2).max(120).default("ordering coffee and meeting a friend"),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = storySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid story request." }, { status: 400 });
    }

    const prefs = await ensureUserPreferences(user.id);
    const dialectId = parsed.data.dialectId ?? (prefs.activeDialect === "algerian" ? "algerian" : "shami");
    const db = getDb();

    const knownRows = await db
      .select({ plain: schema.lexemes.arabicPlain })
      .from(schema.userFsrsCards)
      .innerJoin(schema.lexemes, eq(schema.userFsrsCards.lexemeId, schema.lexemes.id))
      .where(
        and(
          eq(schema.userFsrsCards.userId, user.id),
          eq(schema.userFsrsCards.dialectId, dialectId),
          sql`${schema.userFsrsCards.reps} >= 1`
        )
      )
      .orderBy(desc(schema.userFsrsCards.stability))
      .limit(50);

    const targetRows = await db
      .select({ voweled: schema.lexemes.arabicVoweled })
      .from(schema.lexemes)
      .where(and(eq(schema.lexemes.dialectId, dialectId), eq(schema.lexemes.a1Tier, 1)))
      .orderBy(sql`random()`)
      .limit(4);

    const story = await generateMiniStory({
      userId: user.id,
      dialectId,
      knownWords: knownRows.map((r) => r.plain),
      targetWords: targetRows.map((r) => r.voweled),
      topic: parsed.data.topic,
      showGermanHints: prefs.showGermanHints,
    });

    if (story.quotaBlocked) {
      return NextResponse.json({ error: story.notice, quotaBlocked: true }, { status: 429 });
    }

    return NextResponse.json({ story });
  } catch (err) {
    console.error("ai/story error:", err);
    return NextResponse.json({ error: "Failed to generate story." }, { status: 500 });
  }
}
