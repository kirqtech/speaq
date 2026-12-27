import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import {
  BYOK_REQUIRED_CODE,
  BYOK_REQUIRED_MESSAGE,
  resolveGeminiKey,
} from "@/lib/ai/byok";
import { resolveTrackId, trackIdSchema } from "@/lib/languages/registry";
import { generateMiniStory } from "@/lib/ai/gemini";

const storySchema = z.object({
  dialectId: trackIdSchema.optional(),
  topic: z.string().trim().min(2).max(120).default("ordering coffee and meeting a friend"),
});

function pickDeterministicTargets<T>(items: T[], seed: string, count: number): T[] {
  if (items.length <= count) return items;
  const hash = crypto.createHash("sha256").update(seed).digest();
  const start = hash.readUInt32BE(0) % items.length;
  const picked: T[] = [];
  for (let i = 0; i < count; i += 1) {
    picked.push(items[(start + i * 7) % items.length]!);
  }
  return Array.from(new Set(picked));
}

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
    const dialectId = resolveTrackId(parsed.data.dialectId, prefs.activeDialect);
    const normalizedTopic = parsed.data.topic.toLowerCase();
    const db = getDb();

    const [knownRows, candidateTargets] = await Promise.all([
      db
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
        .orderBy(desc(schema.userFsrsCards.stability), asc(schema.lexemes.id))
        .limit(50),
      db
        .select({
          id: schema.lexemes.id,
          voweled: schema.lexemes.arabicVoweled,
        })
        .from(schema.lexemes)
        .where(and(eq(schema.lexemes.dialectId, dialectId), eq(schema.lexemes.a1Tier, 1)))
        .orderBy(asc(schema.lexemes.frequencyRank), asc(schema.lexemes.id))
        .limit(40),
    ]);

    const targetRows = pickDeterministicTargets(
      candidateTargets,
      `${dialectId}:${normalizedTopic}`,
      4
    );

    const resolvedKey = await resolveGeminiKey({ userId: user.id, req });
    if (!resolvedKey.apiKey || resolvedKey.source !== "byok") {
      return NextResponse.json(
        { error: BYOK_REQUIRED_MESSAGE, code: BYOK_REQUIRED_CODE, configError: true },
        { status: 403 }
      );
    }
    const story = await generateMiniStory({
      userId: user.id,
      dialectId,
      knownWords: knownRows.map((r) => r.plain),
      targetWords: targetRows.map((r) => r.voweled),
      topic: parsed.data.topic,
      apiKey: resolvedKey.apiKey,
      keySource: "byok",
    });

    if (story.configError) {
      return NextResponse.json(
        { error: story.notice, code: BYOK_REQUIRED_CODE, configError: true },
        { status: 403 }
      );
    }

    if (story.quotaBlocked) {
      return NextResponse.json({ error: story.notice, quotaBlocked: true }, { status: 429 });
    }

    return NextResponse.json({ story });
  } catch (err) {
    console.error("ai/story error:", err);
    return NextResponse.json({ error: "Failed to generate story." }, { status: 500 });
  }
}
