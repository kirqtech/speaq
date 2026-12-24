import { NextResponse } from "next/server";
import { z } from "zod";
import { and, asc, desc, eq, inArray, lte, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import {
  buildFreeTranslateExercise,
  buildGuidedZeroStage1Sequence,
  buildLexemeExercise,
  buildMorphologyExercise,
  buildVerbDrillExercise,
} from "@/lib/engine/exercise-generator";
import {
  computeAdaptivePriority,
  type FsrsSnapshot,
} from "@/lib/engine/adaptive-policy";
import type { ExerciseItem, LexemeRow, MorphologyRow, VerbRow } from "@/lib/engine/types";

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
    "morphology",
  ]),
  dialectId: z.enum(["shami", "algerian"]).optional(),
  skillId: z.string().optional(),
  unitId: z.string().optional(),
  stageNumber: z.number().int().min(1).max(5).optional(),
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

    // Load user FSRS history & active error tags for REAL bandit/weakness prioritization!
    const [fsrsRows, activeErrorRows, distractorPoolRaw] = await Promise.all([
      db
        .select({
          lexemeId: schema.userFsrsCards.lexemeId,
          skill: schema.userFsrsCards.skill,
          stability: schema.userFsrsCards.stability,
          lapses: schema.userFsrsCards.lapses,
          reps: schema.userFsrsCards.reps,
          lastReviewAt: schema.userFsrsCards.lastReviewAt,
          harakatStage: schema.userFsrsCards.harakatStage,
          totalCorrect: schema.userFsrsCards.totalCorrect,
          totalWrong: schema.userFsrsCards.totalWrong,
        })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, dialectId)
          )
        ),
      db
        .select({ errorTag: schema.userErrorMastery.errorTag })
        .from(schema.userErrorMastery)
        .where(
          and(
            eq(schema.userErrorMastery.userId, user.id),
            eq(schema.userErrorMastery.dialectId, dialectId),
            eq(schema.userErrorMastery.cured, false)
          )
        ),
      db
        .select()
        .from(schema.lexemes)
        .where(and(eq(schema.lexemes.dialectId, dialectId), eq(schema.lexemes.a1Tier, 1)))
        .orderBy(asc(schema.lexemes.frequencyRank))
        .limit(280),
    ]);

    const distractorPool = distractorPoolRaw as LexemeRow[];
    const activeErrorTags = new Set(activeErrorRows.map((e) => e.errorTag));
    const cardsByLex = new Map<string, FsrsSnapshot[]>();
    const harakatMap = new Map<string, number>();
    for (const r of fsrsRows) {
      const list = cardsByLex.get(r.lexemeId) ?? [];
      list.push(r);
      cardsByLex.set(r.lexemeId, list);
      harakatMap.set(r.lexemeId, Math.max(harakatMap.get(r.lexemeId) ?? 0, r.harakatStage));
    }

    const rankByAdaptivePriority = (items: LexemeRow[]) =>
      [...items].sort(
        (a, b) =>
          computeAdaptivePriority({
            item: b,
            cards: cardsByLex.get(b.id) ?? [],
            activeErrorTags,
          }) -
          computeAdaptivePriority({
            item: a,
            cards: cardsByLex.get(a.id) ?? [],
            activeErrorTags,
          })
      );

    let exercises: ExerciseItem[] = [];
    let sessionTitle = "";
    let grammarNote: unknown = null;

    if (mode === "morphology") {
      const drills = (await db
        .select()
        .from(schema.morphologyDrills)
        .where(eq(schema.morphologyDrills.dialectId, dialectId))
        .orderBy(asc(schema.morphologyDrills.sortOrder))) as MorphologyRow[];

      // Bias toward drills repairing active unrecovered error tags!
      const sorted = [...drills].sort((a, b) => {
        const aBoost = a.errorTagTarget && activeErrorTags.has(a.errorTagTarget) ? 10 : 0;
        const bBoost = b.errorTagTarget && activeErrorTags.has(b.errorTagTarget) ? 10 : 0;
        return bBoost + Math.random() * 4 - (aBoost + Math.random() * 4);
      });

      exercises = sorted.slice(0, targetCount).map((d, i) =>
        buildMorphologyExercise({ drill: d, dialectId, index: i, reinforcementSource: "current" })
      );
      sessionTitle = `${dialectId === "shami" ? "Shami" : "Darja"} Morphology & Suffix Lab`;
    } else if (mode === "verbs") {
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
      const stage = parsed.data.stageNumber ?? 1;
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

      const skillLexemes = rankByAdaptivePriority(
        (await db
          .select()
          .from(schema.lexemes)
          .where(eq(schema.lexemes.skillId, parsed.data.skillId))) as LexemeRow[]
      );

      const pool =
        skillLexemes.length >= 4 ? [...skillLexemes, ...distractorPool.slice(0, 80)] : distractorPool;

      if (stage === 1) {
        // Stage 1 — Zero-friendly Teach -> Check -> Recall!
        // Never cold-quiz unseen words: introduce each pair with Arabizi + EN/DE + example first!
        const alreadySeenIds = new Set(cardsByLex.keys());
        exercises = buildGuidedZeroStage1Sequence({
          items: skillLexemes,
          pool,
          dialectId,
          alreadySeenIds,
          harakatMode,
        });
      } else if (stage === 2) {
        // Stage 2 — Active Morphology & Build (ZERO easy multiple choice!)
        const morphRows = (await db
          .select()
          .from(schema.morphologyDrills)
          .where(
            and(
              eq(schema.morphologyDrills.dialectId, dialectId),
              skill?.unitId ? eq(schema.morphologyDrills.unitId, skill.unitId) : undefined
            )
          )
          .limit(6)) as MorphologyRow[];

        const verbs = (await db
          .select()
          .from(schema.verbParadigms)
          .where(eq(schema.verbParadigms.dialectId, dialectId))
          .orderBy(sql`random()`)
          .limit(4)) as VerbRow[];

        const morphExercises = morphRows
          .slice(0, 3)
          .map((d, i) => buildMorphologyExercise({ drill: d, dialectId, index: i }));

        const verbExercises = verbs
          .slice(0, 2)
          .map((v, i) => buildVerbDrillExercise({ verb: v, allVerbs: verbs, dialectId, index: i, harakatMode }))
          .filter((x): x is ExerciseItem => Boolean(x));

        const activeBuildLex = skillLexemes.slice(0, Math.max(4, targetCount - morphExercises.length - verbExercises.length)).map((item, idx) => {
          const words = item.arabicVoweled.split(/\s+/).length;
          return {
            ...buildLexemeExercise({
              item,
              pool,
              dialectId,
              stageNumber: 2,
              harakatStage: harakatMap.get(item.id) ?? 0,
              harakatMode,
              forceKind: words >= 2 && idx % 2 === 0 ? "tile_build" : "type_arabizi",
              index: idx,
            }),
            reinforcementSource: "current" as const,
          };
        });

        exercises = shuffle([...activeBuildLex, ...morphExercises, ...verbExercises]).slice(0, targetCount);
      } else if (stage === 3) {
        // Stage 3 — TRUE SPIRAL REINFORCEMENT:
        // 50% current skill + 30% highest-priority weak/due items from OTHER units + 20% unseen Tier-2/Nateq!
        const currentCount = Math.max(4, Math.round(targetCount * 0.5));
        const weakCount = Math.max(2, Math.round(targetCount * 0.3));
        const exploreCount = Math.max(1, targetCount - currentCount - weakCount);

        const currentSlice = skillLexemes.slice(0, currentCount);
        const otherUnitLex = rankByAdaptivePriority(
          (await db
            .select()
            .from(schema.lexemes)
            .where(
              and(
                eq(schema.lexemes.dialectId, dialectId),
                eq(schema.lexemes.a1Tier, 1),
                parsed.data.skillId ? ne(schema.lexemes.skillId, parsed.data.skillId) : undefined
              )
            )
            .limit(180)) as LexemeRow[]
        ).slice(0, weakCount);

        const tier2Explore = (await db
          .select()
          .from(schema.lexemes)
          .where(and(eq(schema.lexemes.dialectId, dialectId), sql`${schema.lexemes.a1Tier} >= 2`))
          .orderBy(sql`random()`)
          .limit(exploreCount)) as LexemeRow[];

        exercises = shuffle([
          ...currentSlice.map((item, idx) => ({
            ...buildLexemeExercise({
              item,
              pool,
              dialectId,
              stageNumber: 3,
              harakatStage: harakatMap.get(item.id) ?? 1,
              harakatMode,
              index: idx,
            }),
            reinforcementSource: "current" as const,
          })),
          ...otherUnitLex.map((item, idx) => ({
            ...buildLexemeExercise({
              item,
              pool: distractorPool,
              dialectId,
              stageNumber: 3,
              harakatStage: harakatMap.get(item.id) ?? 1,
              harakatMode,
              index: idx + 10,
            }),
            reinforcementSource: "spiral_weak" as const,
          })),
          ...tier2Explore.map((item, idx) => ({
            ...buildLexemeExercise({
              item,
              pool: distractorPool,
              dialectId,
              stageNumber: 3,
              harakatStage: 0,
              harakatMode: "full",
              forceKind: idx % 2 === 0 ? "type_arabizi" : "meaning_choice",
              index: idx + 20,
            }),
            reinforcementSource: "tier2_explore" as const,
          })),
        ]);
      } else if (stage === 4) {
        // Stage 4 — Street Unvoweled (100% no harakat + cloze + active recall, 85% gate!)
        const pick = skillLexemes.length >= 6 ? skillLexemes : [...skillLexemes, ...distractorPool.slice(0, 6)];
        exercises = pick.slice(0, Math.min(targetCount, 10)).map((item, idx) => ({
          ...buildLexemeExercise({
            item,
            pool,
            dialectId,
            stageNumber: 4,
            harakatStage: 2,
            harakatMode: "plain",
            forceKind: item.exampleAr && idx % 3 === 0 ? "cloze" : idx % 2 === 0 ? "type_arabizi" : "meaning_choice",
            index: idx,
          }),
          reinforcementSource: "current" as const,
        }));
      } else {
        // Stage 5 — REAL SYNTHESIS (graded by Decision-2 + Flash-Lite!)
        // Early units (1–3) stay grounded in learned phrases or short <=3-word examples.
        const unitMatch = skill?.unitId?.match(/-u(\d+)$/);
        const unitNumber = unitMatch ? Number(unitMatch[1]) : 4;
        const src =
          unitNumber <= 3
            ? (skillLexemes.length >= 4 ? skillLexemes : [...skillLexemes, ...distractorPool]).slice(0, 6)
            : (() => {
                const withEx = skillLexemes.filter((l) => l.exampleAr && l.exampleEn);
                return (withEx.length >= 4 ? withEx : distractorPool.filter((l) => l.exampleAr)).slice(0, 6);
              })();
        exercises = src.map((item, idx) =>
          buildFreeTranslateExercise({ item, dialectId, index: idx, unitNumber })
        );
      }

      sessionTitle = skill ? `${skill.title} · Stage ${stage}` : `Lesson · Stage ${stage}`;
    } else if (mode === "review") {
      const now = new Date();
      const dueCards = await db
        .select({ lexemeId: schema.userFsrsCards.lexemeId })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, dialectId),
            lte(schema.userFsrsCards.dueAt, now)
          )
        )
        .orderBy(asc(schema.userFsrsCards.dueAt))
        .limit(targetCount * 2);

      const ids = Array.from(new Set(dueCards.map((c) => c.lexemeId))).slice(0, targetCount);
      let targetItems: LexemeRow[] = [];
      if (ids.length) {
        targetItems = rankByAdaptivePriority(
          (await db
            .select()
            .from(schema.lexemes)
            .where(inArray(schema.lexemes.id, ids))) as LexemeRow[]
        );
      }
      if (targetItems.length < Math.min(8, targetCount)) {
        const seen = new Set(targetItems.map((i) => i.id));
        const fill = rankByAdaptivePriority(distractorPool.filter((d) => !seen.has(d.id))).slice(
          0,
          targetCount - targetItems.length
        );
        targetItems = [...targetItems, ...fill];
      }
      exercises = targetItems.map((item, idx) =>
        buildLexemeExercise({
          item,
          pool: distractorPool,
          dialectId,
          stageNumber: 3,
          harakatStage: harakatMap.get(item.id) ?? 0,
          harakatMode,
          index: idx,
        })
      );
      sessionTitle = "Adaptive FSRS Review";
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
        .limit(40);

      const ids = Array.from(
        new Set(recentErrors.map((e) => e.lexemeId).filter((v): v is string => Boolean(v)))
      ).slice(0, Math.max(4, targetCount - 3));

      const morphRepair =
        activeErrorTags.size > 0
          ? ((await db
              .select()
              .from(schema.morphologyDrills)
              .where(
                and(
                  eq(schema.morphologyDrills.dialectId, dialectId),
                  inArray(schema.morphologyDrills.errorTagTarget, Array.from(activeErrorTags))
                )
              )
              .limit(4)) as MorphologyRow[])
          : [];

      const items = ids.length
        ? ((await db.select().from(schema.lexemes).where(inArray(schema.lexemes.id, ids))) as LexemeRow[])
        : rankByAdaptivePriority(distractorPool).slice(0, Math.min(8, targetCount));

      exercises = shuffle([
        ...items.map((item, idx) => ({
          ...buildLexemeExercise({
            item,
            pool: distractorPool,
            dialectId,
            stageNumber: 2,
            harakatStage: 0,
            harakatMode: "full",
            index: idx,
          }),
          reinforcementSource: "remedial_burst" as const,
        })),
        ...morphRepair.map((d, i) =>
          buildMorphologyExercise({ drill: d, dialectId, index: i, reinforcementSource: "remedial_burst" })
        ),
      ]);
      sessionTitle = "Weak Spots & Rule Repair Lab";
    } else if (mode === "nateq_drill") {
      const nateqItems = (await db
        .select()
        .from(schema.lexemes)
        .where(
          and(
            eq(schema.lexemes.dialectId, dialectId),
            dialectId === "shami"
              ? eq(schema.lexemes.source, "nateq")
              : eq(schema.lexemes.a1Tier, 2)
          )
        )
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
          ? "Nateq Immersion Pool (2,200+ entries)"
          : "Algiers Tier-2 Immersion Sprint";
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
          stageNumber: 4,
          harakatStage: 2,
          harakatMode: "plain", // Brutal real test-out: unvoweled!
          index: idx,
        })
      );
      sessionTitle = "Unit Test-Out Exam (85% Plain Arabic Gate)";
    } else {
      const mixedPool = rankByAdaptivePriority(
        (await db
          .select()
          .from(schema.lexemes)
          .where(eq(schema.lexemes.dialectId, dialectId))
          .orderBy(sql`random()`)
          .limit(targetCount * 3)) as LexemeRow[]
      ).slice(0, targetCount);

      exercises = mixedPool.map((item, idx) =>
        buildLexemeExercise({
          item,
          pool: distractorPool,
          dialectId,
          stageNumber: 3,
          harakatStage: harakatMap.get(item.id) ?? 0,
          harakatMode,
          index: idx,
        })
      );
      sessionTitle = `Adaptive Mixed ${dialectId === "shami" ? "Shami" : "Darja"}`;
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
