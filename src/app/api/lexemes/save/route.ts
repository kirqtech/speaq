import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { getPackForTrack, trackIdSchema } from "@/lib/languages/registry";
import { scheduleFsrsReview, Rating } from "@/lib/fsrs/scheduler";
import { checkRateLimit } from "@/lib/rate-limit";

const saveSchema = z.object({
  dialectId: trackIdSchema,
  lexemeId: z.string().trim().min(1).max(200).optional(),
  arabic: z.string().trim().min(1).max(160),
  plain: z.string().trim().max(160).optional(),
  translit: z.string().trim().min(1).max(160),
  en: z.string().trim().min(1).max(200),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rl = checkRateLimit(`lexemes:save:${user.id}`, { max: 60, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many save requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = saveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid vocab item." }, { status: 400 });
    }

    const db = getDb();
    const now = new Date();

    // When an existing lexemeId is provided (e.g. from WordInspector), prioritize it directly
    // instead of creating a detached duplicate `saved:...` row.
    if (parsed.data.lexemeId) {
      const [existingLexeme] = await db
        .select({ id: schema.lexemes.id })
        .from(schema.lexemes)
        .where(
          and(
            eq(schema.lexemes.id, parsed.data.lexemeId),
            eq(schema.lexemes.dialectId, parsed.data.dialectId),
            ne(schema.lexemes.source, "ai_saved")
          )
        )
        .limit(1);

      if (existingLexeme) {
        const fsrs = await scheduleFsrsReview({ grade: Rating.Again });
        await db
          .insert(schema.userFsrsCards)
          .values({
            userId: user.id,
            dialectId: parsed.data.dialectId,
            lexemeId: existingLexeme.id,
            skill: "recognition",
            state: fsrs.state,
            dueAt: now,
            stability: fsrs.stability,
            difficulty: fsrs.difficulty,
            elapsedDays: 0,
            scheduledDays: 0,
            learningSteps: 0,
            reps: 0,
            lapses: 0,
            harakatStage: 0,
            rawCard: fsrs.rawCard,
          })
          .onConflictDoUpdate({
            target: [
              schema.userFsrsCards.userId,
              schema.userFsrsCards.lexemeId,
              schema.userFsrsCards.skill,
            ],
            set: { dueAt: now },
          });

        return NextResponse.json({ ok: true, lexemeId: existingLexeme.id });
      }
    }

    const pack = getPackForTrack(parsed.data.dialectId);
    const plain = (
      parsed.data.plain || pack.scriptAdapter.stripDiacritics(parsed.data.arabic)
    ).slice(0, 160);
    // Scope saved lexeme IDs per user with a full SHA-256 hex digest to prevent
    // hash-prefix collisions and cross-tenant pollution/overwrites.
    const hash = crypto
      .createHash("sha256")
      .update(`${user.id}:${parsed.data.dialectId}:${plain}`)
      .digest("hex");
    const lexemeId = `saved:${parsed.data.dialectId}:${hash}`;

    await db
      .insert(schema.lexemes)
      .values({
        id: lexemeId,
        dialectId: parsed.data.dialectId,
        kind: plain.includes(" ") ? "chunk" : "word",
        arabicVoweled: parsed.data.arabic,
        arabicPlain: plain,
        translit: [parsed.data.translit],
        translationEn: parsed.data.en,
        pos: plain.includes(" ") ? "phrase" : "word",
        a1Tier: 2,
        frequencyRank: 900,
        source: "ai_saved",
      })
      .onConflictDoNothing();

    const fsrs = await scheduleFsrsReview({ grade: Rating.Again });
    await db
      .insert(schema.userFsrsCards)
      .values({
        userId: user.id,
        dialectId: parsed.data.dialectId,
        lexemeId,
        skill: "recognition",
        state: fsrs.state,
        dueAt: now,
        stability: fsrs.stability,
        difficulty: fsrs.difficulty,
        elapsedDays: 0,
        scheduledDays: 0,
        learningSteps: 0,
        reps: 0,
        lapses: 0,
        harakatStage: 0,
        rawCard: fsrs.rawCard,
      })
      .onConflictDoNothing();

    return NextResponse.json({ ok: true, lexemeId });
  } catch (err) {
    console.error("lexemes/save error:", err);
    return NextResponse.json({ error: "Failed to save vocab." }, { status: 500 });
  }
}
