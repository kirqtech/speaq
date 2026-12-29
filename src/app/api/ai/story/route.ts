import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import {
  BYOK_REQUIRED_CODE,
  BYOK_REQUIRED_MESSAGE,
  resolveGeminiKey,
} from "@/lib/ai/byok";
import { resolveTrackId, trackIdSchema } from "@/lib/languages/registry";
import { generateMiniStory } from "@/lib/ai/gemini";
import { todayIsoDate } from "@/lib/ai/models";
import { checkRateLimit } from "@/lib/rate-limit";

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

    const rl = checkRateLimit(`ai:story:${user.id}`, { max: 15, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many story requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = storySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid story request." }, { status: 400 });
    }

    const prefs = await ensureUserPreferences(user.id);
    const dialectId = resolveTrackId(parsed.data.dialectId, prefs.activeDialect);
    const normalizedTopic = parsed.data.topic.toLowerCase();
    const db = getDb();

    const isWeakSpotsTopic = /weak\s*spot/i.test(normalizedTopic);
    const [knownRows, candidateTargets, activeErrorRows, weakLexemeRows, currentUnitRows] =
      await Promise.all([
        db
          .select({
            ar: schema.lexemes.arabicVoweled,
            plain: schema.lexemes.arabicPlain,
            translit: schema.lexemes.translit,
            en: schema.lexemes.translationEn,
          })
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
            plain: schema.lexemes.arabicPlain,
            translit: schema.lexemes.translit,
            en: schema.lexemes.translationEn,
          })
          .from(schema.lexemes)
          .where(
            and(
              eq(schema.lexemes.dialectId, dialectId),
              eq(schema.lexemes.a1Tier, 1),
              ne(schema.lexemes.source, "ai_saved")
            )
          )
          .orderBy(asc(schema.lexemes.frequencyRank), asc(schema.lexemes.id))
          .limit(40),
        db
          .select({ errorTag: schema.userErrorMastery.errorTag })
          .from(schema.userErrorMastery)
          .where(
            and(
              eq(schema.userErrorMastery.userId, user.id),
              eq(schema.userErrorMastery.dialectId, dialectId),
              eq(schema.userErrorMastery.cured, false)
            )
          )
          .orderBy(
            desc(schema.userErrorMastery.totalMisses),
            desc(schema.userErrorMastery.lastSeenAt)
          )
          .limit(3),
        isWeakSpotsTopic
          ? db
              .select({
                id: schema.lexemes.id,
                voweled: schema.lexemes.arabicVoweled,
                plain: schema.lexemes.arabicPlain,
                translit: schema.lexemes.translit,
                en: schema.lexemes.translationEn,
              })
              .from(schema.errorEvents)
              .innerJoin(schema.lexemes, eq(schema.errorEvents.lexemeId, schema.lexemes.id))
              .where(
                and(
                  eq(schema.errorEvents.userId, user.id),
                  eq(schema.errorEvents.dialectId, dialectId)
                )
              )
              .orderBy(desc(schema.errorEvents.createdAt))
              .limit(12)
          : Promise.resolve([]),
        db
          .select({ title: schema.units.title, unitNumber: schema.units.unitNumber })
          .from(schema.units)
          .where(eq(schema.units.dialectId, dialectId))
          .orderBy(asc(schema.units.unitNumber))
          .limit(1),
      ]);

    const activeErrorTags = activeErrorRows.map((row) => row.errorTag);
    const unitTitle = currentUnitRows[0]
      ? `Unit ${String(currentUnitRows[0].unitNumber).padStart(2, "0")}: ${currentUnitRows[0].title}`
      : null;

    const dedupWeakTargets = Array.from(
      new Map(weakLexemeRows.map((r) => [r.id, r])).values()
    ).slice(0, 4);

    const targetRows =
      isWeakSpotsTopic && dedupWeakTargets.length > 0
        ? dedupWeakTargets
        : pickDeterministicTargets(
            candidateTargets,
            `${dialectId}:${normalizedTopic}`,
            4
          );

    const knownWords = knownRows.map((r) => {
      const tr = r.translit[0];
      return tr ? `${r.ar} (${tr} = ${r.en})` : `${r.ar} (${r.en})`;
    });
    const targetWordsPayload = targetRows.map((r) => ({
      ar: r.voweled,
      plain: r.plain,
      tr: r.translit[0] ?? "",
      en: r.en,
    }));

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
      unitTitle,
      knownWords,
      targetWords: targetRows.map((r) => r.voweled),
      activeErrorTags,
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

    await db
      .insert(schema.dailyActivity)
      .values({
        userId: user.id,
        dialectId,
        date: todayIsoDate(),
        aiTurns: 1,
      })
      .onConflictDoUpdate({
        target: [
          schema.dailyActivity.userId,
          schema.dailyActivity.dialectId,
          schema.dailyActivity.date,
        ],
        set: { aiTurns: sql`${schema.dailyActivity.aiTurns} + 1` },
      });

    return NextResponse.json({ story, targetWords: targetWordsPayload });
  } catch (err) {
    console.error("ai/story error:", err);
    return NextResponse.json({ error: "Failed to generate story." }, { status: 500 });
  }
}
