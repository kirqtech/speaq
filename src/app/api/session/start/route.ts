import { NextResponse } from "next/server";
import { z } from "zod";
import { and, asc, desc, eq, inArray, lte, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import {
  allowedVerbTensesForUnit,
  buildFreeTranslateExercise,
  buildGuidedZeroStage1Sequence,
  buildLexemeExercise,
  buildMorphologyExercise,
  buildTeachCard,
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
    const dialectId =
      parsed.data.dialectId ?? (prefs.activeDialect === "algerian" ? "algerian" : "shami");
    const harakatMode =
      parsed.data.harakatMode ?? (prefs.harakatMode as "adaptive" | "full" | "plain");
    const mode = parsed.data.mode;
    const targetCount = parsed.data.count ?? (mode === "placement" ? 16 : 12);

    const db = getDb();

    // Load user FSRS cards, active errors, unit map, and latency telemetry in parallel
    const [fsrsRows, activeErrorRows, allUnitsRows, latencyRows, allTier1Rows] = await Promise.all([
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
        .select({ id: schema.units.id, unitNumber: schema.units.unitNumber })
        .from(schema.units)
        .where(eq(schema.units.dialectId, dialectId))
        .orderBy(asc(schema.units.unitNumber)),
      db
        .select({
          lexemeId: schema.reviewLogs.lexemeId,
          avgMs: sql<number>`avg(${schema.reviewLogs.responseMs})::int`,
        })
        .from(schema.reviewLogs)
        .where(
          and(
            eq(schema.reviewLogs.userId, user.id),
            eq(schema.reviewLogs.dialectId, dialectId)
          )
        )
        .groupBy(schema.reviewLogs.lexemeId),
      db
        .select()
        .from(schema.lexemes)
        .where(and(eq(schema.lexemes.dialectId, dialectId), eq(schema.lexemes.a1Tier, 1)))
        .orderBy(asc(schema.lexemes.frequencyRank))
        .limit(400),
    ]);

    const allTier1 = allTier1Rows as LexemeRow[];
    const unitNumberMap = new Map(allUnitsRows.map((u) => [u.id, u.unitNumber]));
    const activeErrorTags = new Set(activeErrorRows.map((e) => e.errorTag));
    const latencyByLex = new Map(latencyRows.map((l) => [l.lexemeId, l.avgMs ?? 0]));

    const cardsByLex = new Map<string, FsrsSnapshot[]>();
    const harakatMap = new Map<string, number>();
    const seenLexIds = new Set<string>();
    const reviewedLexIds = new Set<string>();
    for (const r of fsrsRows) {
      seenLexIds.add(r.lexemeId);
      if (r.reps >= 1) reviewedLexIds.add(r.lexemeId);
      const list = cardsByLex.get(r.lexemeId) ?? [];
      list.push(r);
      cardsByLex.set(r.lexemeId, list);
      harakatMap.set(r.lexemeId, Math.max(harakatMap.get(r.lexemeId) ?? 0, r.harakatStage));
    }

    const seenTier1Pool = allTier1.filter((l) => seenLexIds.has(l.id));
    const maxStartedUnitNumber = (() => {
      let max = 0;
      for (const l of seenTier1Pool) {
        const un = l.unitId ? unitNumberMap.get(l.unitId) ?? 0 : 0;
        if (un > max) max = un;
      }
      return max;
    })();

    const rankByAdaptivePriority = (items: LexemeRow[]) =>
      [...items].sort(
        (a, b) =>
          computeAdaptivePriority({
            item: b,
            cards: cardsByLex.get(b.id) ?? [],
            activeErrorTags,
            avgLatencyMs: latencyByLex.get(b.id) ?? 0,
          }) -
          computeAdaptivePriority({
            item: a,
            cards: cardsByLex.get(a.id) ?? [],
            activeErrorTags,
            avgLatencyMs: latencyByLex.get(a.id) ?? 0,
          })
      );

    /**
     * Strict zero-untaught distractor pool builder:
     * Uses ONLY items from the current lesson + already-seen lexemes!
     * Only falls back to early Unit 0/1 lexemes if the total pool has < 4 items.
     */
    const buildSafePool = (focusItems: LexemeRow[]): LexemeRow[] => {
      const merged = new Map<string, LexemeRow>();
      for (const f of focusItems) merged.set(f.id, f);
      for (const s of seenTier1Pool) merged.set(s.id, s);
      if (merged.size < 4) {
        const unit01Fallback = allTier1.filter((l) => {
          const un = l.unitId ? unitNumberMap.get(l.unitId) ?? 99 : 99;
          return un <= 1;
        });
        for (const f of unit01Fallback) {
          merged.set(f.id, f);
          if (merged.size >= 8) break;
        }
      }
      return Array.from(merged.values());
    };

    const allowedUnitIdsUpTo = (maxUnitNum: number): string[] =>
      allUnitsRows.filter((u) => u.unitNumber <= maxUnitNum).map((u) => u.id);

    let exercises: ExerciseItem[] = [];
    let sessionTitle = "";
    let grammarNote: unknown = null;
    let waveInfo: {
      batch: number;
      totalBatches: number;
      introducedCount: number;
      totalInSkill: number;
      completesSkillStage1: boolean;
    } | null = null;

    if (mode === "morphology") {
      const drills = (await db
        .select()
        .from(schema.morphologyDrills)
        .where(eq(schema.morphologyDrills.dialectId, dialectId))
        .orderBy(asc(schema.morphologyDrills.sortOrder))) as MorphologyRow[];

      const sorted = [...drills].sort((a, b) => {
        const aBoost = a.errorTagTarget && activeErrorTags.has(a.errorTagTarget) ? 100 : 0;
        const bBoost = b.errorTagTarget && activeErrorTags.has(b.errorTagTarget) ? 100 : 0;
        const aUnit = a.unitId ? unitNumberMap.get(a.unitId) ?? 99 : 99;
        const bUnit = b.unitId ? unitNumberMap.get(b.unitId) ?? 99 : 99;
        if (aBoost !== bBoost) return bBoost - aBoost;
        // Prefer drills from units the learner has actually reached!
        const aReach = aUnit <= maxStartedUnitNumber + 1 ? 0 : 1;
        const bReach = bUnit <= maxStartedUnitNumber + 1 ? 0 : 1;
        if (aReach !== bReach) return aReach - bReach;
        return aUnit - bUnit;
      });

      const seenKinds = new Set<string>();
      exercises = sorted.slice(0, targetCount).map((d, i) => {
        const includeRuleIntro = !seenKinds.has(d.drillKind);
        seenKinds.add(d.drillKind);
        return buildMorphologyExercise({
          drill: d,
          dialectId,
          index: i,
          reinforcementSource: "current",
          includeRuleIntro,
        });
      });
      sessionTitle = `${dialectId === "shami" ? "Shami" : "Darja"} Morphology Lab`;
    } else if (mode === "verbs") {
      const allowedUnitIds = allowedUnitIdsUpTo(Math.max(3, maxStartedUnitNumber));
      const allVerbs = (await db
        .select()
        .from(schema.verbParadigms)
        .where(eq(schema.verbParadigms.dialectId, dialectId))
        .orderBy(asc(schema.verbParadigms.frequencyRank))) as VerbRow[];

      const unlockedVerbs = allVerbs.filter((v) => !v.unitId || allowedUnitIds.includes(v.unitId));
      const verbSource = unlockedVerbs.length >= 2 ? unlockedVerbs : allVerbs.slice(0, 4);
      const allowedTenses = allowedVerbTensesForUnit(Math.max(3, maxStartedUnitNumber));
      const picked = verbSource.slice(0, targetCount);

      for (let i = 0; i < picked.length; i += 1) {
        const verb = picked[i]!;
        if (verb.lexemeId && !seenLexIds.has(verb.lexemeId)) {
          const lex = allTier1.find((l) => l.id === verb.lexemeId);
          if (lex) exercises.push(buildTeachCard({ item: lex, dialectId, index: i }));
        }
        const ex = buildVerbDrillExercise({
          verb,
          allVerbs: verbSource,
          dialectId,
          index: i,
          harakatMode,
          allowedTenses,
        });
        if (ex) exercises.push(ex);
      }
      sessionTitle = `${dialectId === "shami" ? "Shami" : "Darja"} Verb Lab`;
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
            label: targetIsShami ? "Shami" : "Algerian Darja",
            arabic: correctAr,
            arabicPlain: correctPlain,
            isCorrect: true,
          },
          {
            id: `${p.id}-other-dialect`,
            label: targetIsShami ? "Darja form" : "Shami form",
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
          promptBadge: `Contrast · ${p.category.replace("_", " ")}`,
          promptQuestion: `Which one is natural ${targetIsShami ? "Shami" : "Algerian Darja"} for "${p.english}"?`,
          promptEn: p.english,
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

      const currentUnitNumber = skill?.unitId ? unitNumberMap.get(skill.unitId) ?? 0 : 0;

      if (skill?.grammarNoteId) {
        const [gn] = await db
          .select()
          .from(schema.grammarNotes)
          .where(eq(schema.grammarNotes.id, skill.grammarNoteId))
          .limit(1);
        grammarNote = gn ?? null;
      }

      // Stage 1 focuses strictly on Tier-1 core items so Algerian's 400 Tier-2 expansion items
      // assigned to skillId never bloat Stage 1!
      const allSkillLexemes = (await db
        .select()
        .from(schema.lexemes)
        .where(eq(schema.lexemes.skillId, parsed.data.skillId))
        .orderBy(asc(schema.lexemes.frequencyRank))) as LexemeRow[];

      const tier1SkillLex = allSkillLexemes.filter((l) => l.a1Tier === 1);
      const skillLexemes = rankByAdaptivePriority(
        tier1SkillLex.length > 0 ? tier1SkillLex : allSkillLexemes
      );
      const safePool = buildSafePool(skillLexemes);

      if (stage === 1) {
        // Teach in calm micro-waves of max 5 new items — NEVER slices off remaining items!
        const result = buildGuidedZeroStage1Sequence({
          items: tier1SkillLex.length > 0 ? tier1SkillLex : allSkillLexemes,
          pool: safePool,
          dialectId,
          alreadySeenIds: seenLexIds,
          harakatMode,
          unitNumber: currentUnitNumber,
          waveSize: 5,
        });
        exercises = result.exercises;
        waveInfo = result.waveInfo;
      } else if (stage === 2) {
        // Stage 2 — Build: ONLY taught items (+ teach_card if any unseen!) + unit-scoped morphology & verbs!
        const allowedUnitIds = allowedUnitIdsUpTo(currentUnitNumber);
        const morphRows = (await db
          .select()
          .from(schema.morphologyDrills)
          .where(
            and(
              eq(schema.morphologyDrills.dialectId, dialectId),
              allowedUnitIds.length > 0
                ? inArray(schema.morphologyDrills.unitId, allowedUnitIds)
                : undefined
            )
          )
          .limit(20)) as MorphologyRow[];

        // Prefer drills belonging to THIS unit first
        const sortedMorph = [...morphRows].sort((a, b) => {
          const aExact = a.unitId === skill?.unitId ? 0 : 1;
          const bExact = b.unitId === skill?.unitId ? 0 : 1;
          return aExact - bExact;
        });

        const seenKinds = new Set<string>();
        const morphExercises = sortedMorph.slice(0, 3).map((d, i) => {
          const includeRuleIntro = !seenKinds.has(d.drillKind);
          seenKinds.add(d.drillKind);
          return buildMorphologyExercise({ drill: d, dialectId, index: i, includeRuleIntro });
        });

        // STRICT unit & tense gating on Stage 2 verb drills!
        let verbExercises: ExerciseItem[] = [];
        if (currentUnitNumber >= 2) {
          const eligibleVerbs = (await db
            .select()
            .from(schema.verbParadigms)
            .where(
              and(
                eq(schema.verbParadigms.dialectId, dialectId),
                inArray(schema.verbParadigms.unitId, allowedUnitIds)
              )
            )
            .orderBy(asc(schema.verbParadigms.frequencyRank))
            .limit(4)) as VerbRow[];

          const allowedTenses = allowedVerbTensesForUnit(currentUnitNumber);
          verbExercises = eligibleVerbs
            .slice(0, 2)
            .map((v, i) =>
              buildVerbDrillExercise({
                verb: v,
                allVerbs: eligibleVerbs,
                dialectId,
                index: i,
                harakatMode,
                allowedTenses,
              })
            )
            .filter((x): x is ExerciseItem => Boolean(x));
        }

        const buildBudget = Math.max(
          4,
          targetCount - morphExercises.length - verbExercises.length
        );
        const buildItems = skillLexemes.slice(0, buildBudget);
        const buildExercises: ExerciseItem[] = [];
        buildItems.forEach((item, idx) => {
          if (!seenLexIds.has(item.id)) {
            buildExercises.push(buildTeachCard({ item, dialectId, index: idx }));
          }
          const words = item.arabicVoweled.split(/\s+/).length;
          buildExercises.push({
            ...buildLexemeExercise({
              item,
              pool: safePool,
              dialectId,
              stageNumber: 2,
              harakatStage: harakatMap.get(item.id) ?? 0,
              harakatMode,
              forceKind: words >= 2 && idx % 2 === 0 ? "tile_build" : "type_arabizi",
              index: idx,
            }),
            reinforcementSource: "current" as const,
          });
        });

        exercises = [...buildExercises, ...morphExercises, ...verbExercises];
      } else if (stage === 3) {
        // Stage 3 — TRUE SPIRAL:
        // 55% current skill + 35% ONLY already-reviewed prior items + 10% introduced Tier-2 (teach_card first!)
        const currentCount = Math.max(4, Math.round(targetCount * 0.55));
        const weakCount = Math.max(2, Math.round(targetCount * 0.35));
        const exploreCount = Math.max(1, targetCount - currentCount - weakCount);

        const currentSlice = skillLexemes.slice(0, currentCount);

        // STRICT: spiral review ONLY pulls lexemes the learner has actually reviewed before!
        const reviewedOtherIds = Array.from(reviewedLexIds).filter(
          (id) => !skillLexemes.some((sl) => sl.id === id)
        );
        const otherUnitLex = reviewedOtherIds.length
          ? rankByAdaptivePriority(
              (await db
                .select()
                .from(schema.lexemes)
                .where(
                  and(
                    eq(schema.lexemes.dialectId, dialectId),
                    inArray(schema.lexemes.id, reviewedOtherIds.slice(0, 120)),
                    parsed.data.skillId ? ne(schema.lexemes.skillId, parsed.data.skillId) : undefined
                  )
                )) as LexemeRow[]
            ).slice(0, weakCount)
          : [];

        // Prefer Tier-2 items belonging to THIS unit/skill before broader pool, and ALWAYS teach first!
        const tier2Candidates = (await db
          .select()
          .from(schema.lexemes)
          .where(
            and(
              eq(schema.lexemes.dialectId, dialectId),
              sql`${schema.lexemes.a1Tier} >= 2`,
              skill?.unitId ? eq(schema.lexemes.unitId, skill.unitId) : undefined
            )
          )
          .orderBy(asc(schema.lexemes.frequencyRank))
          .limit(exploreCount * 2)) as LexemeRow[];

        const tier2Slice = tier2Candidates
          .filter((l) => !seenLexIds.has(l.id))
          .slice(0, Math.min(2, exploreCount));

        const stage3Items: ExerciseItem[] = [];
        for (let idx = 0; idx < currentSlice.length; idx += 1) {
          const item = currentSlice[idx]!;
          if (!seenLexIds.has(item.id)) {
            stage3Items.push(buildTeachCard({ item, dialectId, index: idx }));
          }
          stage3Items.push({
            ...buildLexemeExercise({
              item,
              pool: safePool,
              dialectId,
              stageNumber: 3,
              harakatStage: harakatMap.get(item.id) ?? 1,
              harakatMode,
              index: idx,
            }),
            reinforcementSource: "current" as const,
          });
        }
        for (let idx = 0; idx < otherUnitLex.length; idx += 1) {
          const item = otherUnitLex[idx]!;
          stage3Items.push({
            ...buildLexemeExercise({
              item,
              pool: safePool,
              dialectId,
              stageNumber: 3,
              harakatStage: harakatMap.get(item.id) ?? 1,
              harakatMode,
              index: idx + 10,
            }),
            reinforcementSource: "spiral_weak" as const,
          });
        }
        for (let idx = 0; idx < tier2Slice.length; idx += 1) {
          const item = tier2Slice[idx]!;
          stage3Items.push(buildTeachCard({ item, dialectId, index: idx + 20 }));
          stage3Items.push({
            ...buildLexemeExercise({
              item,
              pool: safePool,
              dialectId,
              stageNumber: 3,
              harakatStage: 0,
              harakatMode: "full",
              forceKind: "meaning_choice",
              index: idx + 25,
            }),
            reinforcementSource: "tier2_explore" as const,
          });
        }
        exercises = stage3Items;
      } else if (stage === 4) {
        // Stage 4 — Street Reading: partial harakat in Units 0–2, plain unvoweled in Unit 3+!
        const stage4Harakat = currentUnitNumber <= 2 ? 1 : 2;
        const stage4Mode: "adaptive" | "plain" = currentUnitNumber <= 2 ? "adaptive" : "plain";
        const pick = skillLexemes.slice(0, Math.min(targetCount, 10));
        const stage4Items: ExerciseItem[] = [];
        for (let idx = 0; idx < pick.length; idx += 1) {
          const item = pick[idx]!;
          if (!seenLexIds.has(item.id)) {
            stage4Items.push(buildTeachCard({ item, dialectId, index: idx }));
          }
          stage4Items.push({
            ...buildLexemeExercise({
              item,
              pool: safePool,
              dialectId,
              stageNumber: 4,
              harakatStage: stage4Harakat,
              harakatMode: stage4Mode,
              forceKind: idx % 3 === 0 ? "cloze" : idx % 2 === 0 ? "type_arabizi" : "meaning_choice",
              index: idx,
            }),
            reinforcementSource: "current" as const,
          });
        }
        exercises = stage4Items;
      } else {
        // Stage 5 — Real Production (uses real unitNumber from units table!)
        const src =
          currentUnitNumber <= 3
            ? skillLexemes.slice(0, 6)
            : (() => {
                const withEx = skillLexemes.filter((l) => l.exampleAr && l.exampleEn);
                return (withEx.length >= 4 ? withEx : skillLexemes).slice(0, 6);
              })();
        exercises = src.map((item, idx) =>
          buildFreeTranslateExercise({ item, dialectId, index: idx, unitNumber: currentUnitNumber })
        );
      }

      sessionTitle = skill ? `${skill.title} · Stage ${stage}` : `Lesson · Stage ${stage}`;
    } else if (mode === "review") {
      // Track-aware FSRS review: exercise kind matches the exact overdue track!
      const now = new Date();
      const dueCards = await db
        .select({
          lexemeId: schema.userFsrsCards.lexemeId,
          skill: schema.userFsrsCards.skill,
          dueAt: schema.userFsrsCards.dueAt,
          reps: schema.userFsrsCards.reps,
        })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, dialectId),
            lte(schema.userFsrsCards.dueAt, now),
            sql`${schema.userFsrsCards.reps} >= 1`
          )
        )
        .orderBy(asc(schema.userFsrsCards.dueAt))
        .limit(targetCount);

      const dueIds = Array.from(new Set(dueCards.map((c) => c.lexemeId)));
      const lexRows = dueIds.length
        ? ((await db
            .select()
            .from(schema.lexemes)
            .where(inArray(schema.lexemes.id, dueIds))) as LexemeRow[])
        : [];
      const lexById = new Map(lexRows.map((l) => [l.id, l]));
      const safePool = buildSafePool(lexRows);

      exercises = dueCards
        .map((dc, idx) => {
          const item = lexById.get(dc.lexemeId);
          if (!item) return null;
          const words = item.arabicVoweled.split(/\s+/).length;
          const forceKind =
            dc.skill === "reading_plain"
              ? idx % 2 === 0
                ? "type_arabizi"
                : "meaning_choice"
              : dc.skill === "production"
                ? words >= 2
                  ? "tile_build"
                  : "type_arabizi"
                : idx % 2 === 0
                  ? "meaning_choice"
                  : "arabic_choice";
          return buildLexemeExercise({
            item,
            pool: safePool,
            dialectId,
            stageNumber: dc.skill === "reading_plain" ? 4 : 2,
            harakatStage: dc.skill === "reading_plain" ? 2 : harakatMap.get(item.id) ?? 0,
            harakatMode: dc.skill === "reading_plain" ? "plain" : harakatMode,
            forceKind,
            index: idx,
          });
        })
        .filter((x): x is ExerciseItem => Boolean(x));

      // Backfill ONLY with calm teach-first intro of next unseen Unit 0/1/current-unit items!
      if (exercises.length < Math.min(6, targetCount)) {
        const already = new Set(exercises.map((e) => e.lexemeId));
        const fillPool = allTier1
          .filter((d) => !seenLexIds.has(d.id) && !already.has(d.id))
          .sort((a, b) => {
            const au = a.unitId ? unitNumberMap.get(a.unitId) ?? 99 : 99;
            const bu = b.unitId ? unitNumberMap.get(b.unitId) ?? 99 : 99;
            return au - bu || a.frequencyRank - b.frequencyRank;
          })
          .slice(0, Math.min(4, targetCount - exercises.length));
        const fillSafePool = buildSafePool([...lexRows, ...fillPool]);
        for (let i = 0; i < fillPool.length; i += 1) {
          const item = fillPool[i]!;
          exercises.push(buildTeachCard({ item, dialectId, index: 50 + i }));
          exercises.push(
            buildLexemeExercise({
              item,
              pool: fillSafePool,
              dialectId,
              stageNumber: 1,
              harakatStage: 0,
              harakatMode: "full",
              forceKind: "meaning_choice",
              index: 60 + i,
            })
          );
        }
      }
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
        ? ((await db
            .select()
            .from(schema.lexemes)
            .where(inArray(schema.lexemes.id, ids))) as LexemeRow[])
        : rankByAdaptivePriority(seenTier1Pool).slice(0, Math.min(8, targetCount));

      const safePool = buildSafePool(items);
      if (items.length === 0 && morphRepair.length === 0) {
        // Brand-new learner with zero mistakes yet — teach first Unit 0/1 words gently!
        const starter = allTier1
          .sort((a, b) => {
            const au = a.unitId ? unitNumberMap.get(a.unitId) ?? 99 : 99;
            const bu = b.unitId ? unitNumberMap.get(b.unitId) ?? 99 : 99;
            return au - bu || a.frequencyRank - b.frequencyRank;
          })
          .slice(0, 4);
        const startPool = buildSafePool(starter);
        exercises = starter.flatMap((item, idx) => [
          buildTeachCard({ item, dialectId, index: idx }),
          buildLexemeExercise({
            item,
            pool: startPool,
            dialectId,
            stageNumber: 1,
            harakatStage: 0,
            harakatMode: "full",
            forceKind: "meaning_choice",
            index: idx + 10,
          }),
        ]);
      } else {
        const seenKinds = new Set<string>();
        exercises = [
          ...items.map((item, idx) => ({
            ...buildLexemeExercise({
              item,
              pool: safePool,
              dialectId,
              stageNumber: 2,
              harakatStage: 0,
              harakatMode: "full",
              index: idx,
            }),
            reinforcementSource: "remedial_burst" as const,
          })),
          ...morphRepair.map((d, i) => {
            const includeRuleIntro = !seenKinds.has(d.drillKind);
            seenKinds.add(d.drillKind);
            return buildMorphologyExercise({
              drill: d,
              dialectId,
              index: i,
              reinforcementSource: "remedial_burst",
              includeRuleIntro,
            });
          }),
        ];
      }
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

      const pool = buildSafePool(nateqItems);
      exercises = (nateqItems.length ? nateqItems : shuffle(seenTier1Pool).slice(0, targetCount)).map(
        (item, idx) =>
          buildLexemeExercise({
            item,
            pool,
            dialectId,
            stageNumber: 3,
            harakatStage: harakatMap.get(item.id) ?? 0,
            harakatMode,
            forceKind: "type_arabizi",
            index: idx,
          })
      );
      sessionTitle =
        dialectId === "shami"
          ? "Nateq Immersion Typing"
          : "Algiers Tier-2 Immersion Sprint";
    } else if (mode === "reading_plain") {
      // Prioritize words the learner has already encountered before testing unvoweled!
      const seenItems = rankByAdaptivePriority(seenTier1Pool).slice(0, targetCount);
      const sourceItems =
        seenItems.length >= 6
          ? seenItems
          : ([
              ...seenItems,
              ...allTier1.filter((l) => !seenLexIds.has(l.id)).slice(0, Math.max(0, 8 - seenItems.length)),
            ] as LexemeRow[]);
      const safePool = buildSafePool(sourceItems);
      exercises = sourceItems.map((item, idx) =>
        buildLexemeExercise({
          item,
          pool: safePool,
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
        .where(and(eq(schema.lexemes.unitId, parsed.data.unitId), eq(schema.lexemes.a1Tier, 1)))
        .orderBy(sql`random()`)
        .limit(targetCount)) as LexemeRow[];

      const pool = unitItems.length >= 4 ? [...unitItems, ...allTier1.slice(0, 40)] : allTier1;
      exercises = (unitItems.length ? unitItems : allTier1.slice(0, targetCount)).map((item, idx) =>
        buildLexemeExercise({
          item,
          pool,
          dialectId,
          stageNumber: 4,
          harakatStage: 2,
          harakatMode: "plain",
          index: idx,
        })
      );
      sessionTitle = "Unit Test-Out Exam (85% Plain Arabic Gate)";
    } else {
      // Adaptive mixed practice — only reviewed items cold, unseen items get teach_card!
      const basePool =
        seenTier1Pool.length >= 6
          ? rankByAdaptivePriority(seenTier1Pool).slice(0, targetCount)
          : allTier1
              .sort((a, b) => {
                const au = a.unitId ? unitNumberMap.get(a.unitId) ?? 99 : 99;
                const bu = b.unitId ? unitNumberMap.get(b.unitId) ?? 99 : 99;
                return au - bu || a.frequencyRank - b.frequencyRank;
              })
              .slice(0, Math.min(6, targetCount));
      const safePool = buildSafePool(basePool);
      exercises = basePool.flatMap((item, idx) => {
        const ex = buildLexemeExercise({
          item,
          pool: safePool,
          dialectId,
          stageNumber: seenLexIds.has(item.id) ? 3 : 1,
          harakatStage: harakatMap.get(item.id) ?? 0,
          harakatMode,
          index: idx,
        });
        return seenLexIds.has(item.id)
          ? [ex]
          : [buildTeachCard({ item, dialectId, index: idx }), ex];
      });
      sessionTitle = `Adaptive Mixed ${dialectId === "shami" ? "Shami" : "Darja"}`;
    }

    if (exercises.length === 0) {
      return NextResponse.json(
        { error: "No exercises available for this session yet." },
        { status: 400 }
      );
    }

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

    return NextResponse.json({
      sessionId: sessionRow?.id ?? null,
      title: sessionTitle,
      dialectId,
      mode,
      grammarNote,
      waveInfo,
      exercises,
    });
  } catch (err) {
    console.error("session/start error:", err);
    return NextResponse.json({ error: "Failed to build session." }, { status: 500 });
  }
}
