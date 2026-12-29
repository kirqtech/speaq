import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, inArray, ne } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { scheduleFsrsReview, Rating } from "@/lib/fsrs/scheduler";
import { checkRateLimit } from "@/lib/rate-limit";

const MAX_NATEQ_ENTRIES = 5000;

const importSchema = z.object({
  nateqMastery: z
    .record(z.string().max(200), z.number().min(0).max(3))
    .refine(
      (obj) => Object.keys(obj).length <= MAX_NATEQ_ENTRIES,
      `Too many entries (max ${MAX_NATEQ_ENTRIES}).`
    ),
});

/**
 * Exports Speaq Shami mastery as Nateq's exact `nateq_mastery` JSON shape:
 * { "levantine:<arabic_plain>": 0..3 }
 */
export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rl = checkRateLimit(`nateq:export:${user.id}`, { max: 20, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many export requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const db = getDb();
    const rows = await db
      .select({
        arabicPlain: schema.lexemes.arabicPlain,
        nateqKey: schema.lexemes.nateqKey,
        stability: schema.userFsrsCards.stability,
        reps: schema.userFsrsCards.reps,
        harakatStage: schema.userFsrsCards.harakatStage,
      })
      .from(schema.userFsrsCards)
      .innerJoin(schema.lexemes, eq(schema.userFsrsCards.lexemeId, schema.lexemes.id))
      .where(
        and(
          eq(schema.userFsrsCards.userId, user.id),
          eq(schema.userFsrsCards.dialectId, "shami"),
          eq(schema.userFsrsCards.skill, "reading_plain")
        )
      );

    const mastery: Record<string, number> = {};
    for (const r of rows) {
      const key = r.nateqKey ?? `levantine:${r.arabicPlain}`;
      const score =
        r.stability >= 7 && r.reps >= 2 ? 3 : r.reps >= 2 ? 2 : r.reps >= 1 ? 1 : 0;
      mastery[key] = Math.max(mastery[key] ?? 0, score);
    }

    await db.insert(schema.nateqSyncLog).values({
      userId: user.id,
      direction: "export",
      entriesProcessed: rows.length,
      entriesMatched: Object.keys(mastery).length,
      entriesSeeded: 0,
    });

    return NextResponse.json({
      nateq_mastery: mastery,
      exportedCount: Object.keys(mastery).length,
    });
  } catch (err) {
    console.error("nateq sync GET error:", err);
    return NextResponse.json({ error: "Failed to export Nateq mastery." }, { status: 500 });
  }
}

/**
 * Imports `localStorage.getItem('nateq_mastery')` JSON and seeds FSRS recognition cards
 * for every matching Shami lexeme so you skip re-learning words you already sight-read fast.
 */
export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rl = checkRateLimit(`nateq:import:${user.id}`, { max: 10, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many import requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = importSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Expected { nateqMastery: { 'levantine:<word>': 0..3 } }" },
        { status: 400 }
      );
    }

    const entries = Object.entries(parsed.data.nateqMastery).filter(
      ([k, v]) => k.startsWith("levantine:") && v >= 2
    );
    const plains = entries.map(([k]) => k.replace(/^levantine:/, "").trim()).filter(Boolean);
    if (!plains.length) {
      return NextResponse.json({ matched: 0, seeded: 0, processed: 0 });
    }

    const db = getDb();
    const CHUNK_SIZE = 500;
    const matchedLexemes: Array<{ id: string; arabicPlain: string }> = [];
    for (let i = 0; i < plains.length; i += CHUNK_SIZE) {
      const chunk = plains.slice(i, i + CHUNK_SIZE);
      const rows = await db
        .select({ id: schema.lexemes.id, arabicPlain: schema.lexemes.arabicPlain })
        .from(schema.lexemes)
        .where(
          and(
            eq(schema.lexemes.dialectId, "shami"),
            ne(schema.lexemes.source, "ai_saved"),
            inArray(schema.lexemes.arabicPlain, chunk)
          )
        );
      matchedLexemes.push(...rows);
    }

    const existingLexemeIds = new Set<string>();
    const matchedIds = matchedLexemes.map((lex) => lex.id);
    for (let i = 0; i < matchedIds.length; i += CHUNK_SIZE) {
      const idChunk = matchedIds.slice(i, i + CHUNK_SIZE);
      const existingRows = await db
        .select({ lexemeId: schema.userFsrsCards.lexemeId })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.skill, "reading_plain"),
            inArray(schema.userFsrsCards.lexemeId, idChunk)
          )
        );
      for (const row of existingRows) {
        if (row.lexemeId) existingLexemeIds.add(row.lexemeId);
      }
    }

    const toSeed = matchedLexemes.filter((lex) => !existingLexemeIds.has(lex.id));
    let seeded = 0;
    if (toSeed.length > 0) {
      // Cap imported mastery at Rating.Good (never Easy) so cards aren't pushed out to +8d
      // without real review logs in Speaq.
      const fsrs = await scheduleFsrsReview({ grade: Rating.Good });
      for (let i = 0; i < toSeed.length; i += CHUNK_SIZE) {
        const chunk = toSeed.slice(i, i + CHUNK_SIZE);
        const inserted = await db
          .insert(schema.userFsrsCards)
          .values(
            chunk.map((lex) => ({
              userId: user.id,
              dialectId: "shami" as const,
              lexemeId: lex.id,
              skill: "reading_plain" as const,
              state: fsrs.state,
              dueAt: fsrs.dueAt,
              stability: fsrs.stability,
              difficulty: fsrs.difficulty,
              elapsedDays: fsrs.elapsedDays,
              scheduledDays: fsrs.scheduledDays,
              learningSteps: fsrs.learningSteps,
              reps: fsrs.reps,
              lapses: fsrs.lapses,
              lastReviewAt: fsrs.lastReviewAt,
              harakatStage: 1,
              correctStreak: 0,
              totalCorrect: 0,
              totalWrong: 0,
              rawCard: fsrs.rawCard,
            }))
          )
          .onConflictDoNothing()
          .returning({ id: schema.userFsrsCards.id });
        seeded += inserted.length;
      }
    }

    const entriesProcessed = Object.keys(parsed.data.nateqMastery).length;
    await db.insert(schema.nateqSyncLog).values({
      userId: user.id,
      direction: "import",
      entriesProcessed,
      entriesMatched: matchedLexemes.length,
      entriesSeeded: seeded,
    });

    return NextResponse.json({
      processed: entriesProcessed,
      matched: matchedLexemes.length,
      seeded,
    });
  } catch (err) {
    console.error("nateq sync POST error:", err);
    return NextResponse.json({ error: "Failed to import Nateq mastery." }, { status: 500 });
  }
}
