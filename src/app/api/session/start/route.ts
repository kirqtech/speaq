import { NextResponse } from "next/server";
import { z } from "zod";
import { and, asc, desc, eq, inArray, lte, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import { buildLexemeExercise, buildVerbDrillExercise } from "@/lib/engine/exercise-generator";
import type { ExerciseItem, LexemeRow, VerbRow } from "@/lib/engine/types";

const startSchema = z.object({
  mode: z.enum([
    "lesson",
    "review",
    "practice",
    "verbs",
    "contrast",
    "nateq_drill",
    "reading_plain",
    "placement",
    "mistakes",
  ]),
  dialectId: z.enum(["shami", "algerian"]).optional(),
  skillId: z.string().optional(),
  unitId: z.string().optional(),
  stageNumber: z.number().int().min(1).max(6).optional(),
  count: z.number().int().min(4).max(40).optional(),
  harakatMode: z.enum(["adaptive", "full", "plain"]).optional(),
});

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = startSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid session parameters." }, { status: 400 });
    }

    const prefs = await ensureUserPreferences(user.id);
    const dialectId = parsed.data.dialectId ?? (prefs.activeDialect === "algerian" ? "algerian" : "shami");
    const harakatMode = parsed.data.harakatMode ?? (prefs.harakatMode as "adaptive" | "full" | "plain");
    const mode = parsed.data.mode;
    const targetCount = parsed.data.count ?? (mode === "placement" ? 16 : 12);

    const db = getDb();

    // Create a session row in Neon for tracking
    const [sessionRow] = await db
      .insert(schema.learningSessions)
      .values({
        userId: user.id,
        dialectId,
        mode,
        skillId: parsed.data.skillId ?? null,
        stageNumber: parsed.data.stageNumber ?? 1,
      })
      .returning({ id: schema.learningSessions.id });

    // Load user's existing FSRS harakat stages for adaptive fading
    const fsrsRows = await db
      .select({
        lexemeId: schema.userFsrsCards.lexemeId,
        harakatStage: schema.userFsrsCards.harakatStage,
        dueAt: schema.userFsrsCards.dueAt,
        lapses: schema.userFsrsCards.lapses,
        stability: schema.userFsrsCards.stability,
      })
      .from(schema.userFsrsCards)
      .where(
        and(
          eq(schema.userFsrsCards.userId, user.id),
          eq(schema.userFsrsCards.dialectId, dialectId)
        )
      );

    const harakatMap = new Map<string, number>();
    for (const r of fsrsRows) {
      const prev = harakatMap.get(r.lexemeId) ?? 0;
      harakatMap.set(r.lexemeId, Math.max(prev, r.harakatStage));
    }

    // Load a general dialect distractor pool so choices are always plausible
    const distractorPool = (await db
      .select()
      .from(schema.lexemes)
      .where(and(eq(schema.lexemes.dialectId, dialectId), eq(schema.lexemes.a1Tier, 1)))
      .orderBy(asc(schema.lexemes.frequencyRank))
      .limit(220)) as LexemeRow[];

    let exercises: ExerciseItem[] = [];
    let sessionTitle = "";
    let grammarNote: unknown = null;

    if (mode === "verbs") {
      const verbs = (await db
        .select()
        .from(schema.verbParadigms)
        .where(eq(schema.verbParadigms.dialectId, dialectId))
        .orderBy(asc(schema.verbParadigms.frequencyRank))) as VerbRow[];

      const picked = shuffle(verbs).slice(0, targetCount);
      for (let i = 0; i < picked.length; i += 1) {
        const ex = buildVerbDrillExercise({
          verb: picked[i]!,
          allVerbs: verbs,
          dialectId,
          index: i,
          harakatMode,
        });
        if (ex) exercises.push(ex);
      }
      sessionTitle = `${dialectId === "shami" ? "Shami" : "Darja"} Verb Conjugation Lab`;
    } else if (mode === "contrast") {
      const pairs = shuffle(await db.select().from(schema.contrastPairs)).slice(0, targetCount);
      exercises = pairs.map((p, idx) => {
        const targetIsShami = dialectId === "shami";
        const correctAr = targetIsShami ? p.shamiAr : p.algerianAr;
        const correctPlain = targetIsShami ? p.shamiPlain : p.algerianPlain;
        const correctTr = targetIsShami ? p.shamiTr : p.algerianTr;
        const wrongAr = targetIsShami ? p.algerianAr : p.shamiAr;
        const wrongPlain = targetIsShami ? p.algerianPlain : p.shamiPlain;

        const extraDistractors = shuffle(pairs.filter((o) => o.id !== p.id)).slice(0, 2);
        const options = shuffle([
          {
            id: `${p.id}-correct`,
            label: targetIsShami ? "Shami ✓" : "Algerian Darja ✓",
            arabic: correctAr,
            arabicPlain: correctPlain,
            isCorrect: true,
          },
          {
            id: `${p.id}-other-dialect`,
            label: targetIsShami ? "Algerian trap" : "Shami trap",
            arabic: wrongAr,
            arabicPlain: wrongPlain,
            isCorrect: false,
            trapReason: `That's ${targetIsShami ? "Algerian Darja" : "Shami"}! ${p.trapNote}`,
          },
          ...extraDistractors.map((d) => ({
            id: `${d.id}-dist`,
            label: d.english,
            arabic: targetIsShami ? d.shamiAr : d.algerianAr,
            arabicPlain: targetIsShami ? d.shamiPlain : d.algerianPlain,
            isCorrect: false,
          })),
        ]);

        return {
          id: `contrast:${p.id}:${idx}`,
          kind: "contrast_pick" as const,
          skill: "production" as const,
          dialectId,
          lexemeId: p.id,
          promptBadge: `False-Friend Check · ${p.category}`,
          promptQuestion: `Which one is natural ${targetIsShami ? "Shami" : "Algerian Darja"} for "${p.english}"?`,
          promptEn: p.english,
          promptDe: p.german ?? undefined,
          grammarNote: p.trapNote,
          harakatStage: 0,
          expectedArabic: correctAr,
          expectedPlain: correctPlain,
          expectedTranslit: [correctTr],
          expectedEn: p.english,
          options,
          invisibleInkEligible: false,
          source: "speaq" as const,
        };
      });
      sessionTitle = "Shami ↔ Darja Contrast Trainer";
    } else if (mode === "lesson" && parsed.data.skillId) {
      const [skill] = await db
        .select()
        .from(schema.skills)
        .where(eq(schema.skills.id, parsed.data.skillId))
        .limit(1);

      if (skill?.grammarNoteId) {
        const [gn] = await db
          .select()
          .from(schema.grammarNotes)
          .where(eq(schema.grammarNotes.id, skill.grammarNoteId))
          .limit(1);
        grammarNote = gn ?? null;
      }

      const skillLexemes = (await db
        .select()
        .from(schema.lexemes)
        .where(eq(schema.lexemes.skillId, parsed.data.skillId))
        .orderBy(asc(schema.lexemes.frequencyRank))) as LexemeRow[];

      const pool = skillLexemes.length >= 4 ? [...skillLexemes, ...distractorPool.slice(0, 60)] : distractorPool;
      const stage = parsed.data.stageNumber ?? 1;
      const selected = skillLexemes.length
        ? shuffle(skillLexemes).concat(
            skillLexemes.length < targetCount
              ? shuffle(skillLexemes).slice(0, Math.min(targetCount - skillLexemes.length, skillLexemes.length))
              : []
          ).slice(0, targetCount)
        : distractorPool.slice(0, targetCount);

      exercises = selected.map((item, idx) =>
        buildLexemeExercise({
          item,
          pool,
          dialectId,
          stageNumber: stage,
          harakatStage: harakatMap.get(item.id) ?? 0,
          harakatMode,
          index: idx,
        })
      );
      sessionTitle = skill ? `${skill.title} · Stage ${stage}` : "Lesson";
    } else if (mode === "review") {
      const now = new Date();
      const dueCards = await db
        .select({ lexemeId: schema.userFsrsCards.lexemeId, skill: schema.userFsrsCards.skill })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, dialectId),
            lte(schema.userFsrsCards.dueAt, now)
          )
        )
        .orderBy(asc(schema.userFsrsCards.dueAt))
        .limit(targetCount);

      const ids = Array.from(new Set(dueCards.map((c) => c.lexemeId)));
      let targetItems: LexemeRow[] = [];
      if (ids.length) {
        targetItems = (await db
          .select()
          .from(schema.lexemes)
          .where(inArray(schema.lexemes.id, ids))) as LexemeRow[];
      }
      if (targetItems.length < Math.min(8, targetCount)) {
        // Fill remaining slots with fresh Tier-1 items ordered by frequency so user can always review productively
        const existingSet = new Set(targetItems.map((i) => i.id));
        const fill = distractorPool.filter((d) => !existingSet.has(d.id)).slice(0, targetCount - targetItems.length);
        targetItems = [...targetItems, ...fill];
      }
      exercises = targetItems.map((item, idx) =>
        buildLexemeExercise({
          item,
          pool: distractorPool,
          dialectId,
          stageNumber: 2,
          harakatStage: harakatMap.get(item.id) ?? 0,
          harakatMode,
          index: idx,
        })
      );
      sessionTitle = "FSRS Due Review";
    } else if (mode === "mistakes") {
      const recentErrors = await db
        .select({ lexemeId: schema.errorEvents.lexemeId })
        .from(schema.errorEvents)
        .where(
          and(
            eq(schema.errorEvents.userId, user.id),
            eq(schema.errorEvents.dialectId, dialectId),
            sql`${schema.errorEvents.lexemeId} is not null`
          )
        )
        .orderBy(desc(schema.errorEvents.createdAt))
        .limit(50);

      const ids = Array.from(
        new Set(recentErrors.map((e) => e.lexemeId).filter((v): v is string => Boolean(v)))
      ).slice(0, targetCount);

      let items: LexemeRow[] = [];
      if (ids.length) {
        items = (await db
          .select()
          .from(schema.lexemes)
          .where(inArray(schema.lexemes.id, ids))) as LexemeRow[];
      }
      if (!items.length) {
        items = shuffle(distractorPool).slice(0, Math.min(10, targetCount));
      }
      exercises = items.map((item, idx) =>
        buildLexemeExercise({
          item,
          pool: distractorPool,
          dialectId,
          stageNumber: 2,
          harakatStage: 0, // Re-show harakat when fixing mistakes!
          harakatMode: "full",
          index: idx,
        })
      );
      sessionTitle = "Weak Spots & Mistakes Lab";
    } else if (mode === "nateq_drill") {
      const nateqItems = (await db
        .select()
        .from(schema.lexemes)
        .where(and(eq(schema.lexemes.dialectId, dialectId), eq(schema.lexemes.source, "nateq")))
        .orderBy(sql`random()`)
        .limit(targetCount)) as LexemeRow[];

      const pool = nateqItems.length >= 4 ? nateqItems : distractorPool;
      exercises = (nateqItems.length ? nateqItems : shuffle(distractorPool).slice(0, targetCount)).map(
        (item, idx) =>
          buildLexemeExercise({
            item,
            pool,
            dialectId,
            stageNumber: 3,
            harakatStage: harakatMap.get(item.id) ?? 0,
            harakatMode,
            forceKind: idx % 3 === 2 ? "meaning_choice" : "type_arabizi",
            index: idx,
          })
      );
      sessionTitle =
        dialectId === "shami"
          ? "Nateq Immersion Pool (2,500+ entries)"
          : "Rapid Darja Typing Sprint";
    } else if (mode === "reading_plain") {
      const pool = (await db
        .select()
        .from(schema.lexemes)
        .where(eq(schema.lexemes.dialectId, dialectId))
        .orderBy(sql`random()`)
        .limit(targetCount * 2)) as LexemeRow[];

      exercises = pool.slice(0, targetCount).map((item, idx) =>
        buildLexemeExercise({
          item,
          pool: pool.length >= 4 ? pool : distractorPool,
          dialectId,
          stageNumber: 4,
          harakatStage: 2,
          harakatMode: "plain",
          forceKind: idx % 2 === 0 ? "meaning_choice" : "type_arabizi",
          index: idx,
        })
      );
      sessionTitle = "Unvoweled Street Reading";
    } else if (mode === "placement" && parsed.data.unitId) {
      const unitItems = (await db
        .select()
        .from(schema.lexemes)
        .where(eq(schema.lexemes.unitId, parsed.data.unitId))
        .orderBy(sql`random()`)
        .limit(targetCount)) as LexemeRow[];

      exercises = (unitItems.length ? unitItems : distractorPool.slice(0, targetCount)).map((item, idx) =>
        buildLexemeExercise({
          item,
          pool: distractorPool,
          dialectId,
          stageNumber: 3,
          harakatStage: 1,
          harakatMode: "adaptive",
          index: idx,
        })
      );
      sessionTitle = "Unit Test-Out Check";
    } else {
      // General mixed practice
      const mixedPool = (await db
        .select()
        .from(schema.lexemes)
        .where(eq(schema.lexemes.dialectId, dialectId))
        .orderBy(sql`random()`)
        .limit(targetCount * 2)) as LexemeRow[];

      exercises = mixedPool.slice(0, targetCount).map((item, idx) =>
        buildLexemeExercise({
          item,
          pool: mixedPool.length >= 4 ? mixedPool : distractorPool,
          dialectId,
          stageNumber: 2,
          harakatStage: harakatMap.get(item.id) ?? 0,
          harakatMode,
          index: idx,
        })
      );
      sessionTitle = `Mixed ${dialectId === "shami" ? "Shami" : "Darja"} Drill`;
    }

    return NextResponse.json({
      sessionId: sessionRow?.id ?? null,
      title: sessionTitle,
      dialectId,
      mode,
      grammarNote,
      exercises,
    });
  } catch (err) {
    console.error("session/start error:", err);
    return NextResponse.json({ error: "Failed to build session." }, { status: 500 });
  }
}
