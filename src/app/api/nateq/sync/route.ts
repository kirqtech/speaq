import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { scheduleFsrsReview, Rating } from "@/lib/fsrs/scheduler";

const importSchema = z.object({
  nateqMastery: z.record(z.string(), z.number().min(0).max(3)),
});

/**
 * Exports Speaq Shami mastery as Nateq's exact `nateq_mastery` JSON shape:
 * { "levantine:<arabic_plain>": 0..3 }
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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
        eq(schema.userFsrsCards.dialectId, "shami")
      )
    );

  const mastery: Record<string, number> = {};
  for (const r of rows) {
    const key = r.nateqKey ?? `levantine:${r.arabicPlain}`;
    const score = r.stability >= 7 ? 3 : r.reps >= 2 ? 2 : r.reps >= 1 ? 1 : 0;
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
}

/**
 * Imports `localStorage.getItem('nateq_mastery')` JSON and seeds FSRS recognition cards
 * for every matching Shami lexeme so you skip re-learning words you already sight-read fast.
 */
export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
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
    const matchedLexemes = await db
      .select({ id: schema.lexemes.id, arabicPlain: schema.lexemes.arabicPlain })
      .from(schema.lexemes)
      .where(
        and(
          eq(schema.lexemes.dialectId, "shami"),
          inArray(schema.lexemes.arabicPlain, plains.slice(0, 500))
        )
      );

    let seeded = 0;
    for (const lex of matchedLexemes) {
      const score = parsed.data.nateqMastery[`levantine:${lex.arabicPlain}`] ?? 2;
      const existing = await db
        .select({ id: schema.userFsrsCards.id })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.lexemeId, lex.id),
            eq(schema.userFsrsCards.skill, "reading_plain")
          )
        )
        .limit(1);
      if (existing[0]) continue;

      const fsrs = await scheduleFsrsReview({
        grade: score >= 3 ? Rating.Easy : Rating.Good,
      });

      await db.insert(schema.userFsrsCards).values({
        userId: user.id,
        dialectId: "shami",
        lexemeId: lex.id,
        skill: "reading_plain",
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
        harakatStage: score >= 3 ? 2 : 1,
        correctStreak: score >= 3 ? 3 : 1,
        totalCorrect: score,
        totalWrong: 0,
        rawCard: fsrs.rawCard,
      });
      seeded += 1;
    }

    await db.insert(schema.nateqSyncLog).values({
      userId: user.id,
      direction: "import",
      entriesProcessed: Object.keys(parsed.data.nateqMastery).length,
      entriesMatched: matchedLexemes.length,
      entriesSeeded: seeded,
    });

    return NextResponse.json({
      processed: Object.keys(parsed.data.nateqMastery).length,
      matched: matchedLexemes.length,
      seeded,
    });
  } catch (err) {
    console.error("nateq sync POST error:", err);
    return NextResponse.json({ error: "Failed to import Nateq mastery." }, { status: 500 });
  }
}
