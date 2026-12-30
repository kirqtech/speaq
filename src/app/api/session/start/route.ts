import { NextResponse } from "next/server";
import { z } from "zod";
import { and, asc, desc, eq, inArray, lte, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ensureUserPreferences, getSessionUser } from "@/lib/auth";
import {
  getPackForTrack,
  getTrackMeta,
  resolveTrackId,
  trackIdSchema,
} from "@/lib/languages/registry";
import {
  allowedVerbTensesForUnit,
  buildAudioFirstExercise,
  buildCliticSurgeryExercise,
  buildDialogueSprintExercise,
  buildDictationExercise,
  buildFreeTranslateExercise,
  buildGuidedZeroStage1Sequence,
  buildInterleavedStagePlan,
  buildLexemeExercise,
  buildMinimalPairExercise,
  buildMorphologyExercise,
  buildRegisterSwapExercise,
  buildTeachCard,
  buildVerbDrillExercise,
  isExerciseKindSupported,
  isMorphologyDrillAllowedForUnit,
  type ContrastPairRow,
  type ScenarioRow,
} from "@/lib/engine/exercise-generator";
import {
  getMinimalPairsForDialect,
  pickMinimalPairForError,
  type MinimalPairItem,
} from "@/lib/arabic/minimal-pairs";
import { getCliticTemplatesForDialect } from "@/lib/arabic/morphology-engine";
import {
  computeAdaptivePriority,
  computeDailySessionBudget,
  computeLexemeReinforcement,
  findLeechLexemeIds,
  prioritizeLeechCards,
  prioritizeReviewCards,
  type FsrsSnapshot,
  type LexemeReinforcement,
  type ReviewLogSnapshot,
} from "@/lib/engine/adaptive-policy";
import { extractRequestTimeZone, resolveLocalIsoDate } from "@/lib/date";
import { checkRateLimit } from "@/lib/rate-limit";
import { extractHintLevelFromLog, parseCardKey } from "@/lib/fsrs/scheduler";
import type { ExerciseItem, LexemeRow, MorphologyRow, VerbRow } from "@/lib/engine/types";
import type { ContrastInterleavingDTO } from "@/lib/types-curriculum";

const PHONOLOGICAL_ERROR_TAGS = new Set([
  "guttural_mix",
  "emphatic_mix",
  "shadda_miss",
  "vowel_length",
]);

const CLITIC_ERROR_TAGS = new Set(["negation_sh_drop", "suffix_pronoun", "prefix_verb"]);

const VERIFIED_FUSHA_SWAPS: Array<{
  id: string;
  english: string;
  fushaAr: string;
  fushaPlain: string;
  fushaTr: string;
  shamiAr: string;
  shamiPlain: string;
  shamiTr: string;
  algerianAr: string;
  algerianPlain: string;
  algerianTr: string;
  trapNote: string;
}> = [
  {
    id: "fusha-what",
    english: "what?",
    fushaAr: "مَاذَا؟",
    fushaPlain: "ماذا",
    fushaTr: "madha",
    shamiAr: "شُو؟",
    shamiPlain: "شو",
    shamiTr: "shu",
    algerianAr: "وَاش؟",
    algerianPlain: "واش",
    algerianTr: "wach",
    trapNote: "Drop formal مَاذَا in everyday conversation.",
  },
  {
    id: "fusha-why",
    english: "why?",
    fushaAr: "لِمَاذَا؟",
    fushaPlain: "لماذا",
    fushaTr: "limadha",
    shamiAr: "لِيش؟",
    shamiPlain: "ليش",
    shamiTr: "lesh",
    algerianAr: "عْلَاش؟",
    algerianPlain: "علاش",
    algerianTr: "3lach",
    trapNote: "Drop formal لِمَاذَا in spoken speech.",
  },
  {
    id: "fusha-want",
    english: "I want",
    fushaAr: "أُرِيدُ",
    fushaPlain: "اريد",
    fushaTr: "uridu",
    shamiAr: "بِدِّي",
    shamiPlain: "بدي",
    shamiTr: "biddi",
    algerianAr: "نَحَبّ",
    algerianPlain: "نحب",
    algerianTr: "n7abb",
    trapNote: "Never say Fusha أُرِيدُ in casual street speech.",
  },
  {
    id: "fusha-not",
    english: "not (noun/adjective)",
    fushaAr: "لَيْسَ",
    fushaPlain: "ليس",
    fushaTr: "laysa",
    shamiAr: "مِش",
    shamiPlain: "مش",
    shamiTr: "mish",
    algerianAr: "مَاشِي",
    algerianPlain: "ماشي",
    algerianTr: "machi",
    trapNote: "Replace formal لَيْسَ with the spoken negator.",
  },
];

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
    "listening",
    "ear_pairs",
    "dialogue_sprint",
  ]),
  dialectId: trackIdSchema.optional(),
  skillId: z.string().optional(),
  unitId: z.string().optional(),
  stageNumber: z.number().int().min(1).max(5).optional(),
  count: z.number().int().min(4).max(40).optional(),
  harakatMode: z.enum(["adaptive", "full", "plain"]).optional(),
  includeImmersion: z.boolean().optional(),
});

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function stableHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildContrastPickExercise(params: {
  pair: ContrastPairRow;
  pairs: ContrastPairRow[];
  dialectId: "shami" | "algerian" | string;
  index: number;
  reinforcementSource?: ExerciseItem["reinforcementSource"];
}): ExerciseItem {
  const { pair: p, pairs, dialectId, index, reinforcementSource = "current" } = params;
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
    id: `contrast:${p.id}:${index}`,
    kind: "contrast_pick" as const,
    skill: "production" as const,
    dialectId: dialectId as ExerciseItem["dialectId"],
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
    reinforcementSource,
    invisibleInkEligible: false,
    source: "speaq" as const,
  };
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rl = checkRateLimit(`session:start:${user.id}`, { max: 40, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many session requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }
    const parsed = startSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid session parameters." }, { status: 400 });
    }

    const prefs = await ensureUserPreferences(user.id);
    const dialectId = resolveTrackId(parsed.data.dialectId, prefs.activeDialect);
    const pack = getPackForTrack(dialectId);
    const features = pack.features;
    const arDialect = dialectId === "shami" ? "shami" : "algerian";
    const harakatMode =
      parsed.data.harakatMode ?? (prefs.harakatMode as "adaptive" | "full" | "plain");
    const mode = parsed.data.mode;
    const targetCount = parsed.data.count ?? (mode === "placement" ? 16 : 12);

    // Feature-gate language-specific session modes cleanly
    if (mode === "morphology" && !features.hasMorphologyLab) {
      return NextResponse.json(
        { error: `Morphology Lab is not available for ${getTrackMeta(dialectId).shortName}.` },
        { status: 400 }
      );
    }
    if (mode === "contrast" && !features.hasDialectContrast) {
      return NextResponse.json(
        { error: `Dialect Contrast is not available for ${getTrackMeta(dialectId).shortName}.` },
        { status: 400 }
      );
    }
    if (mode === "nateq_drill" && !features.hasNateqSync) {
      return NextResponse.json(
        { error: `Nateq drill is not available for ${getTrackMeta(dialectId).shortName}.` },
        { status: 400 }
      );
    }
    if (mode === "ear_pairs" && !features.hasMinimalPairs) {
      return NextResponse.json(
        { error: `Ear Pairs (HVPT) is not available for ${getTrackMeta(dialectId).shortName}.` },
        { status: 400 }
      );
    }
    if (mode === "verbs" && !features.hasVerbLab) {
      return NextResponse.json(
        { error: `Verb Lab is not available for ${getTrackMeta(dialectId).shortName}.` },
        { status: 400 }
      );
    }
    if (mode === "reading_plain" && !features.hasHarakatFading) {
      return NextResponse.json(
        { error: `Plain reading mode is not available for ${getTrackMeta(dialectId).shortName}.` },
        { status: 400 }
      );
    }

    const db = getDb();
    const queryNow = new Date();

    // Load user FSRS cards, due non-lexeme drills, active errors, unit map, and recent review telemetry in parallel
    const [fsrsRows, dueNonLexemeRows, activeErrorRows, allUnitsRows, recentLogRows, allTier1Rows] = await Promise.all([
      db
        .select({
          lexemeId: schema.userFsrsCards.lexemeId,
          skill: schema.userFsrsCards.skill,
          dueAt: schema.userFsrsCards.dueAt,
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
            eq(schema.userFsrsCards.dialectId, dialectId),
            eq(schema.userFsrsCards.cardKind, "lexeme")
          )
        ),
      db
        .select({
          cardKey: schema.userFsrsCards.cardKey,
          cardKind: schema.userFsrsCards.cardKind,
          skill: schema.userFsrsCards.skill,
          dueAt: schema.userFsrsCards.dueAt,
          stability: schema.userFsrsCards.stability,
          lapses: schema.userFsrsCards.lapses,
          reps: schema.userFsrsCards.reps,
        })
        .from(schema.userFsrsCards)
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, dialectId),
            ne(schema.userFsrsCards.cardKind, "lexeme"),
            lte(schema.userFsrsCards.dueAt, queryNow)
          )
        )
        .orderBy(asc(schema.userFsrsCards.dueAt))
        .limit(12),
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
          wasCorrect: schema.reviewLogs.wasCorrect,
          responseMs: schema.reviewLogs.responseMs,
          fsrsLog: schema.reviewLogs.fsrsLog,
          createdAt: schema.reviewLogs.createdAt,
        })
        .from(schema.reviewLogs)
        .where(
          and(
            eq(schema.reviewLogs.userId, user.id),
            eq(schema.reviewLogs.dialectId, dialectId)
          )
        )
        .orderBy(desc(schema.reviewLogs.createdAt))
        .limit(2000),
      db
        .select()
        .from(schema.lexemes)
        .where(
          and(
            eq(schema.lexemes.dialectId, dialectId),
            eq(schema.lexemes.a1Tier, 1),
            ne(schema.lexemes.source, "ai_saved")
          )
        )
        .orderBy(asc(schema.lexemes.frequencyRank)),
    ]);

    const allTier1 = allTier1Rows as LexemeRow[];
    const unitNumberMap = new Map(allUnitsRows.map((u) => [u.id, u.unitNumber]));
    const activeErrorTags = new Set(activeErrorRows.map((e) => e.errorTag));

    const logsByLex = new Map<string, ReviewLogSnapshot[]>();
    const latencyAccum = new Map<string, { sum: number; count: number }>();
    for (const r of recentLogRows) {
      if (!r.lexemeId) continue;
      const bucket = logsByLex.get(r.lexemeId) ?? [];
      bucket.push({
        lexemeId: r.lexemeId,
        wasCorrect: r.wasCorrect,
        responseMs: r.responseMs,
        hintLevelUsed: extractHintLevelFromLog(r.fsrsLog),
        createdAt: r.createdAt,
      });
      logsByLex.set(r.lexemeId, bucket);

      const lat = latencyAccum.get(r.lexemeId) ?? { sum: 0, count: 0 };
      lat.sum += r.responseMs ?? 0;
      lat.count += 1;
      latencyAccum.set(r.lexemeId, lat);
    }

    const latencyByLex = new Map<string, number>();
    for (const [lexId, acc] of latencyAccum.entries()) {
      latencyByLex.set(lexId, acc.count > 0 ? Math.round(acc.sum / acc.count) : 0);
    }

    const reinforcementByLex = new Map<string, LexemeReinforcement>();
    for (const [lexId, logs] of logsByLex.entries()) {
      reinforcementByLex.set(lexId, computeLexemeReinforcement(logs));
    }

    const cardsByLex = new Map<string, FsrsSnapshot[]>();
    const harakatMap = new Map<string, number>();
    const seenLexIds = new Set<string>();
    const reviewedLexIds = new Set<string>();
    for (const r of fsrsRows) {
      if (!r.lexemeId) continue;
      seenLexIds.add(r.lexemeId);
      if (r.reps >= 1) reviewedLexIds.add(r.lexemeId);
      const list = cardsByLex.get(r.lexemeId) ?? [];
      list.push({ ...r, lexemeId: r.lexemeId });
      cardsByLex.set(r.lexemeId, list);
      harakatMap.set(r.lexemeId, Math.max(harakatMap.get(r.lexemeId) ?? 0, r.harakatStage));
    }

    const seenTier1Pool = allTier1.filter((l) => seenLexIds.has(l.id));
    const reviewedTier1Pool = allTier1.filter((l) => reviewedLexIds.has(l.id));
    const maxStartedUnitNumber = (() => {
      let max = 0;
      for (const l of reviewedTier1Pool) {
        const un = l.unitId ? unitNumberMap.get(l.unitId) ?? 0 : 0;
        if (un > max) max = un;
      }
      return max;
    })();

    // Real daily new-card & review cap derived from prefs.dailyGoalCards in learner's local timezone
    const nowTs = new Date();
    const tzParam = extractRequestTimeZone(req);
    const todayIso = resolveLocalIsoDate(nowTs, tzParam);
    const todayReviewsCount = recentLogRows.filter(
      (r) => r.createdAt && resolveLocalIsoDate(r.createdAt, tzParam) === todayIso
    ).length;
    const todayNewIds = new Set<string>();
    for (const r of fsrsRows) {
      if (r.reps === 1 && r.lastReviewAt && resolveLocalIsoDate(r.lastReviewAt, tzParam) === todayIso) {
        if (r.lexemeId) todayNewIds.add(r.lexemeId);
      }
    }
    const dueReviewCount = fsrsRows.filter(
      (r) => r.reps >= 1 && r.dueAt && r.dueAt <= nowTs
    ).length;
    const leechLexIds = findLeechLexemeIds(fsrsRows, logsByLex);
    const dailyBudget = computeDailySessionBudget({
      dailyGoalCards: prefs.dailyGoalCards,
      todayReviewsCount,
      todayNewCount: todayNewIds.size,
      dueReviewCount,
    });

    const listenedLexIds = new Set<string>();
    const minDueOrOldestByLex = new Map<string, number>();
    const minStabilityByLex = new Map<string, number>();
    for (const r of fsrsRows) {
      if (!r.lexemeId) continue;
      if (r.skill === "listening" && r.reps >= 1) listenedLexIds.add(r.lexemeId);
      const t = r.lastReviewAt ? r.lastReviewAt.getTime() : 0;
      const prevT = minDueOrOldestByLex.get(r.lexemeId);
      if (prevT === undefined || t < prevT) minDueOrOldestByLex.set(r.lexemeId, t);
      const prevS = minStabilityByLex.get(r.lexemeId);
      if (prevS === undefined || r.stability < prevS) minStabilityByLex.set(r.lexemeId, r.stability);
    }

    // Rank prior-unit reviewed lexemes by oldest review and lowest stability first (no arbitrary Set slice).
    const getPriorSpiralIds = (excludeIds: Set<string>, limit = 120): string[] => {
      return Array.from(reviewedLexIds)
        .filter((id) => !excludeIds.has(id))
        .sort((a, b) => {
          const sa = minStabilityByLex.get(a) ?? 0;
          const sb = minStabilityByLex.get(b) ?? 0;
          if (Math.abs(sa - sb) > 0.25) return sa - sb;
          const ta = minDueOrOldestByLex.get(a) ?? 0;
          const tb = minDueOrOldestByLex.get(b) ?? 0;
          return ta - tb;
        })
        .slice(0, limit);
    };

    const pickUnlistenedRotation = (items: LexemeRow[], maxCount: number): LexemeRow[] => {
      const seenItems = items.filter((it) => seenLexIds.has(it.id));
      const unlistened = seenItems.filter((it) => !listenedLexIds.has(it.id));
      const alreadyListened = seenItems.filter((it) => listenedLexIds.has(it.id));
      return [...unlistened, ...alreadyListened].slice(0, maxCount);
    };

    const rankByAdaptivePriority = (items: LexemeRow[]) =>
      [...items].sort(
        (a, b) =>
          computeAdaptivePriority({
            item: b,
            cards: cardsByLex.get(b.id) ?? [],
            activeErrorTags,
            avgLatencyMs: latencyByLex.get(b.id) ?? 0,
            reinforcement: reinforcementByLex.get(b.id),
            trackId: dialectId,
          }) -
          computeAdaptivePriority({
            item: a,
            cards: cardsByLex.get(a.id) ?? [],
            activeErrorTags,
            avgLatencyMs: latencyByLex.get(a.id) ?? 0,
            reinforcement: reinforcementByLex.get(a.id),
            trackId: dialectId,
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
    let sessionLessonUnitNumber: number | null = null;
    let placementPlan: {
      unitId: string;
      unitSkillIds: string[];
      items: Array<{
        lexemeId: string;
        skillId: string | null;
        exerciseKind: ExerciseItem["kind"];
      }>;
    } | null = null;
    let waveInfo: {
      batch: number;
      totalBatches: number;
      introducedCount: number;
      totalInSkill: number;
      completesSkillStage1: boolean;
    } | null = null;
    let contrastInterleaving: ContrastInterleavingDTO = { active: false, groups: [] };

    if (mode === "morphology") {
      const drills = (await db
        .select()
        .from(schema.morphologyDrills)
        .where(eq(schema.morphologyDrills.dialectId, dialectId))
        .orderBy(asc(schema.morphologyDrills.sortOrder))) as MorphologyRow[];

      const maxMorphUnit = Math.max(1, maxStartedUnitNumber);
      const inScopeDrills = drills.filter((d) => {
        const dUnit = d.unitId ? unitNumberMap.get(d.unitId) ?? 99 : 99;
        return dUnit <= maxMorphUnit && isMorphologyDrillAllowedForUnit(d, maxMorphUnit);
      });
      const morphPool = inScopeDrills.length > 0 ? inScopeDrills : drills.filter((d) => isMorphologyDrillAllowedForUnit(d, maxMorphUnit));
      const finalMorphPool = morphPool.length > 0 ? morphPool : drills;

      const sorted = [...finalMorphPool].sort((a, b) => {
        const aBoost = a.errorTagTarget && activeErrorTags.has(a.errorTagTarget) ? 100 : 0;
        const bBoost = b.errorTagTarget && activeErrorTags.has(b.errorTagTarget) ? 100 : 0;
        const aUnit = a.unitId ? unitNumberMap.get(a.unitId) ?? 99 : 99;
        const bUnit = b.unitId ? unitNumberMap.get(b.unitId) ?? 99 : 99;
        if (aBoost !== bBoost) return bBoost - aBoost;
        return aUnit - bUnit;
      });

      const selectedMorph = sorted.slice(0, targetCount);
      const resultPlains = Array.from(
        new Set(selectedMorph.map((d) => d.resultPlain.trim()).filter(Boolean))
      );
      const backingLexRows = resultPlains.length
        ? ((await db
            .select()
            .from(schema.lexemes)
            .where(
              and(
                eq(schema.lexemes.dialectId, dialectId),
                ne(schema.lexemes.source, "ai_saved"),
                inArray(schema.lexemes.arabicPlain, resultPlains)
              )
            )) as LexemeRow[])
        : [];
      const backingByPlain = new Map<string, LexemeRow>();
      for (const l of backingLexRows) {
        const key = l.arabicPlain.trim();
        if (!backingByPlain.has(key)) backingByPlain.set(key, l);
      }

      const seenKinds = new Set<string>();
      const introducedMorphLexIds = new Set<string>();
      const maxMorphIntros = 4;
      exercises = [];
      for (let i = 0; i < selectedMorph.length; i += 1) {
        const d = selectedMorph[i]!;
        const backing = backingByPlain.get(d.resultPlain.trim());
        if (
          backing &&
          !seenLexIds.has(backing.id) &&
          !introducedMorphLexIds.has(backing.id) &&
          introducedMorphLexIds.size < maxMorphIntros
        ) {
          introducedMorphLexIds.add(backing.id);
          exercises.push(buildTeachCard({ item: backing, dialectId, index: i }));
        }
        const includeRuleIntro = !seenKinds.has(d.drillKind);
        seenKinds.add(d.drillKind);
        exercises.push(
          buildMorphologyExercise({
            drill: d,
            dialectId,
            index: i,
            reinforcementSource: "current",
            includeRuleIntro,
          })
        );
      }
      sessionTitle = `${getTrackMeta(dialectId).shortName} Morphology Lab`;
    } else if (mode === "verbs") {
      const maxVerbUnit = Math.max(1, maxStartedUnitNumber);
      const allowedUnitIds = allowedUnitIdsUpTo(maxVerbUnit);
      const allVerbs = (await db
        .select()
        .from(schema.verbParadigms)
        .where(eq(schema.verbParadigms.dialectId, dialectId))
        .orderBy(asc(schema.verbParadigms.frequencyRank))) as VerbRow[];

      const unlockedVerbs = allVerbs.filter((v) => !v.unitId || allowedUnitIds.includes(v.unitId));
      const verbSource = unlockedVerbs.length >= 2 ? unlockedVerbs : allVerbs.slice(0, 4);
      const allowedTenses = allowedVerbTensesForUnit(maxVerbUnit, dialectId);
      const picked = verbSource.slice(0, targetCount);

      const unseenVerbLexIds = picked
        .map((v) => v.lexemeId)
        .filter((id): id is string => Boolean(id) && !seenLexIds.has(id as string));
      const missingVerbLexIds = unseenVerbLexIds.filter(
        (id) => !allTier1.some((l) => l.id === id)
      );
      const extraVerbLexRows = missingVerbLexIds.length
        ? ((await db
            .select()
            .from(schema.lexemes)
            .where(inArray(schema.lexemes.id, missingVerbLexIds))) as LexemeRow[])
        : [];
      const verbLexById = new Map<string, LexemeRow>();
      for (const l of allTier1) verbLexById.set(l.id, l);
      for (const l of extraVerbLexRows) verbLexById.set(l.id, l);

      const hasNullLexemeVerb = picked.some((v) => !v.lexemeId);
      const completedUnitSessionCounts = new Map<string, number>();
      if (hasNullLexemeVerb) {
        const completedSessions = await db
          .select({ skillId: schema.learningSessions.skillId })
          .from(schema.learningSessions)
          .where(
            and(
              eq(schema.learningSessions.userId, user.id),
              eq(schema.learningSessions.dialectId, dialectId),
              sql`${schema.learningSessions.completedAt} is not null`
            )
          );
        const skillIds = Array.from(
          new Set(
            completedSessions
              .map((s) => s.skillId)
              .filter((id): id is string => Boolean(id))
          )
        );
        const skillUnitMap = new Map<string, string>();
        if (skillIds.length > 0) {
          const skillRows = await db
            .select({ id: schema.skills.id, unitId: schema.skills.unitId })
            .from(schema.skills)
            .where(inArray(schema.skills.id, skillIds));
          for (const sr of skillRows) {
            skillUnitMap.set(sr.id, sr.unitId);
          }
        }
        for (const s of completedSessions) {
          const uId = s.skillId ? skillUnitMap.get(s.skillId) : undefined;
          if (uId) {
            completedUnitSessionCounts.set(uId, (completedUnitSessionCounts.get(uId) ?? 0) + 1);
          }
        }
      }

      const buildVerbLemmaTeachCard = (verb: VerbRow, idx: number): ExerciseItem => {
        const firstConj =
          verb.conjugations.present ??
          verb.conjugations.past ??
          verb.conjugations.imperative ??
          {};
        const firstEntry = Object.values(firstConj).find((c) => Boolean(c?.ar && c?.tr));
        const lemmaTr =
          pack.script === "latin"
            ? [verb.lemmaPlain]
            : firstEntry?.tr
              ? [firstEntry.tr]
              : [];
        const synthLex: LexemeRow = {
          id: verb.lexemeId ?? verb.id,
          dialectId,
          unitId: verb.unitId,
          skillId: null,
          kind: "word",
          arabicVoweled: verb.lemmaAr,
          arabicPlain: verb.lemmaPlain,
          translit: lemmaTr,
          translationEn: verb.meaningEn,
          translationDe: verb.meaningDe,
          pos: "verb",
          root: verb.root,
          gender: null,
          register: "spoken",
          regionNote: null,
          grammarTag: verb.verbClass,
          exampleAr: firstEntry?.ar ?? null,
          examplePlain: firstEntry?.plain ?? null,
          exampleTr: firstEntry?.tr ?? null,
          exampleEn: null,
          literalGloss: null,
          notes: verb.notes,
          frequencyRank: 1,
          a1Tier: 1,
          source: "speaq",
          nateqKey: null,
        };
        const card = buildTeachCard({ item: synthLex, dialectId, index: idx });
        return {
          ...card,
          promptBadge: "Learn · Verb",
        };
      };

      const introducedVerbIds = new Set<string>();
      for (let i = 0; i < picked.length; i += 1) {
        const verb = picked[i]!;
        const unitCompletedCount = verb.unitId
          ? completedUnitSessionCounts.get(verb.unitId) ?? 0
          : 0;
        const needsTeach =
          !introducedVerbIds.has(verb.id) &&
          (verb.lexemeId ? !seenLexIds.has(verb.lexemeId) : unitCompletedCount < 2);
        if (needsTeach) {
          introducedVerbIds.add(verb.id);
          const lex = verb.lexemeId ? verbLexById.get(verb.lexemeId) : undefined;
          exercises.push(
            lex
              ? buildTeachCard({ item: lex, dialectId, index: i })
              : buildVerbLemmaTeachCard(verb, i)
          );
        }
        const ex = buildVerbDrillExercise({
          verb,
          allVerbs: verbSource,
          dialectId,
          index: i,
          harakatMode,
          allowedTenses,
          preferTyped: maxVerbUnit >= 3 && i % 2 === 1,
        });
        if (ex) exercises.push(ex);
      }
      sessionTitle = `${getTrackMeta(dialectId).shortName} Verb Lab`;
    } else if (mode === "contrast") {
      const allPairs = (await db
        .select()
        .from(schema.contrastPairs)
        .orderBy(asc(schema.contrastPairs.sortOrder))) as ContrastPairRow[];
      const scopedPairs =
        maxStartedUnitNumber === 0
          ? allPairs.slice(0, Math.max(targetCount, 16))
          : maxStartedUnitNumber <= 3
            ? allPairs.slice(0, Math.min(allPairs.length, 40))
            : allPairs;
      const pairs = shuffle(scopedPairs.length >= 4 ? scopedPairs : allPairs);
      const selected = pairs.slice(0, targetCount);
      exercises = selected.map((p, idx) => {
        if (idx % 2 === 1) {
          return buildRegisterSwapExercise({
            pair: p,
            distractorPairs: pairs,
            dialectId,
            index: idx,
          });
        }
        return buildContrastPickExercise({ pair: p, pairs, dialectId, index: idx });
      });
      sessionTitle = "Shami ↔ Darja Contrast Trainer";
    } else if (mode === "dialogue_sprint") {
      const dialectLabel = getTrackMeta(dialectId).shortName;
      const allScenarios = (await db
        .select()
        .from(schema.scenarios)
        .where(eq(schema.scenarios.dialectId, dialectId))
        .orderBy(asc(schema.scenarios.sortOrder))) as ScenarioRow[];

      const maxReachUnit = Math.max(0, maxStartedUnitNumber);
      const preferredUnitId = parsed.data.unitId ?? null;
      const inRangeScenarios = allScenarios.filter((s) => {
        if (preferredUnitId && s.unitId === preferredUnitId) return true;
        const uNum = s.unitId ? unitNumberMap.get(s.unitId) ?? 99 : 99;
        return uNum <= maxReachUnit;
      });
      const earliestUnitNum = allScenarios.reduce((min, s) => {
        const uNum = s.unitId ? unitNumberMap.get(s.unitId) ?? 99 : 99;
        return Math.min(min, uNum);
      }, 99);
      const candidateScenarios =
        inRangeScenarios.length > 0
          ? inRangeScenarios
          : allScenarios.filter(
              (s) => (s.unitId ? unitNumberMap.get(s.unitId) ?? 99 : 99) === earliestUnitNum
            );
      const orderedScenarios = [...candidateScenarios].sort((a, b) => {
        const aExact = preferredUnitId && a.unitId === preferredUnitId ? 0 : 1;
        const bExact = preferredUnitId && b.unitId === preferredUnitId ? 0 : 1;
        if (aExact !== bExact) return aExact - bExact;
        const aUnit = a.unitId ? unitNumberMap.get(a.unitId) ?? 99 : 99;
        const bUnit = b.unitId ? unitNumberMap.get(b.unitId) ?? 99 : 99;
        return aUnit - bUnit;
      });

      const sprintLimit = Math.max(1, Math.min(4, Math.ceil(targetCount / 3)));
      for (let i = 0; i < orderedScenarios.length && exercises.length < sprintLimit; i += 1) {
        const built = buildDialogueSprintExercise({
          scenario: orderedScenarios[i]!,
          dialectId,
          index: exercises.length,
          maxUserTurns: 3,
        });
        if (built) exercises.push(built);
      }

      sessionTitle = `${dialectLabel} Dialogue Sprint`;
    } else if (mode === "listening" || mode === "ear_pairs") {
      const dialectLabel = getTrackMeta(dialectId).shortName;
      const canUseMinimalPairs =
        features.hasMinimalPairs && isExerciseKindSupported(dialectId, "minimal_pair_snipe");
      const activePhonoTags = canUseMinimalPairs
        ? Array.from(activeErrorTags).filter((t) => PHONOLOGICAL_ERROR_TAGS.has(t))
        : [];
      const pairItems: MinimalPairItem[] = [];
      if (canUseMinimalPairs) {
        const usedPairIds = new Set<string>();
        for (let i = 0; i < activePhonoTags.length; i += 1) {
          const picked = pickMinimalPairForError(arDialect, activePhonoTags[i]!, i);
          if (picked && !usedPairIds.has(picked.id)) {
            usedPairIds.add(picked.id);
            pairItems.push(picked);
          }
        }
        for (const mp of shuffle(getMinimalPairsForDialect(arDialect))) {
          if (pairItems.length >= targetCount) break;
          if (!usedPairIds.has(mp.id)) {
            usedPairIds.add(mp.id);
            pairItems.push(mp);
          }
        }
      }

      if (seenTier1Pool.length === 0) {
        // Strict zero-untaught: introduce first 4 Unit 0/1 words before testing audio_first_pick
        const starter = [...allTier1]
          .sort((a, b) => {
            const au = a.unitId ? unitNumberMap.get(a.unitId) ?? 99 : 99;
            const bu = b.unitId ? unitNumberMap.get(b.unitId) ?? 99 : 99;
            return au - bu || a.frequencyRank - b.frequencyRank;
          })
          .slice(0, 4);
        const startPool = buildSafePool(starter);
        const starterPlains = new Set(starter.map((s) => s.arabicPlain.trim()));
        const introPairs = pairItems.filter(
          (p) => starterPlains.has(p.a.plain.trim()) || starterPlains.has(p.b.plain.trim())
        );
        const coldPairCap = mode === "ear_pairs" ? 2 : 0;
        const coldPairs =
          coldPairCap > 0
            ? (introPairs.length > 0 ? introPairs : pairItems).slice(0, coldPairCap)
            : [];
        exercises = [
          ...starter.flatMap((item, idx) => [
            buildTeachCard({ item, dialectId, index: idx }),
            buildAudioFirstExercise({
              item,
              pool: startPool,
              dialectId,
              harakatStage: 0,
              harakatMode: "full",
              index: idx + 10,
            }),
          ]),
          ...coldPairs.map((pair, idx) =>
            buildMinimalPairExercise({ pair, dialectId, index: idx + 20 })
          ),
        ];
      } else {
        const seenRanked = rankByAdaptivePriority(seenTier1Pool);
        const safePool = buildSafePool(seenRanked);
        const pairRatio = mode === "ear_pairs" ? 0.6 : 0.3;
        const audioRatio = mode === "ear_pairs" ? 0.25 : 0.45;
        const pairBudget = Math.min(pairItems.length, Math.max(2, Math.round(targetCount * pairRatio)));
        const audioBudget = Math.min(seenRanked.length, Math.max(2, Math.round(targetCount * audioRatio)));
        const dictBudget = Math.max(0, targetCount - pairBudget - audioBudget);

        const pairDrills = pairItems.slice(0, pairBudget).map((pair, idx) =>
          buildMinimalPairExercise({
            pair,
            dialectId,
            index: idx,
            reinforcementSource: activeErrorTags.has(pair.errorTag) ? "remedial_burst" : "current",
          })
        );
        const audioDrills = seenRanked.slice(0, audioBudget).map((item, idx) =>
          buildAudioFirstExercise({
            item,
            pool: safePool,
            dialectId,
            harakatStage: harakatMap.get(item.id) ?? 0,
            harakatMode,
            index: idx,
          })
        );
        const dictOffset = seenRanked.length > audioBudget ? audioBudget : 0;
        const dictDrills = seenRanked
          .slice(dictOffset, dictOffset + dictBudget)
          .map((item, idx) =>
            buildDictationExercise({
              item,
              dialectId,
              index: idx,
              harakatStage: harakatMap.get(item.id) ?? 0,
            })
          );

        // Interleave drills calmly for varied ear training
        const maxLen = Math.max(pairDrills.length, audioDrills.length, dictDrills.length);
        for (let i = 0; i < maxLen; i += 1) {
          if (mode === "ear_pairs") {
            if (pairDrills[i]) exercises.push(pairDrills[i]!);
            if (audioDrills[i]) exercises.push(audioDrills[i]!);
            if (dictDrills[i]) exercises.push(dictDrills[i]!);
          } else {
            if (audioDrills[i]) exercises.push(audioDrills[i]!);
            if (pairDrills[i]) exercises.push(pairDrills[i]!);
            if (dictDrills[i]) exercises.push(dictDrills[i]!);
          }
        }
        exercises = exercises.slice(0, targetCount);
      }

      sessionTitle =
        mode === "ear_pairs"
          ? `${dialectLabel} Ear Pairs (HVPT)`
          : `${dialectLabel} Listening Lab`;
    } else if (mode === "lesson" && parsed.data.skillId) {
      const stage = parsed.data.stageNumber ?? 1;
      const [skill] = await db
        .select()
        .from(schema.skills)
        .where(eq(schema.skills.id, parsed.data.skillId))
        .limit(1);

      const currentUnitNumber = skill?.unitId ? unitNumberMap.get(skill.unitId) ?? 0 : 0;
      sessionLessonUnitNumber = currentUnitNumber;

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
        // Teach in calm micro-waves of max 5 new items; fold 1-word leftover waves into 6!
        const stage1Pool = tier1SkillLex.length > 0 ? tier1SkillLex : allSkillLexemes;
        const unseenStage1Count = stage1Pool.filter((it) => !seenLexIds.has(it.id)).length;
        const effectiveWaveSize = unseenStage1Count <= 6 && unseenStage1Count > 0 ? 6 : 5;
        const result = buildGuidedZeroStage1Sequence({
          items: stage1Pool,
          pool: safePool,
          dialectId,
          alreadySeenIds: seenLexIds,
          harakatMode,
          unitNumber: currentUnitNumber,
          waveSize: effectiveWaveSize,
        });
        exercises = result.exercises;
        waveInfo = result.waveInfo;
        // Add 1 audio_first_pick wrap-up in Stage 1 for Unit 1+ so listening starts immediately.
        if (
          currentUnitNumber >= 1 &&
          isExerciseKindSupported(dialectId, "audio_first_pick") &&
          stage1Pool.length > 0
        ) {
          const listenCandidate =
            stage1Pool.find((it) => !listenedLexIds.has(it.id)) ?? stage1Pool[0]!;
          exercises.push(
            buildAudioFirstExercise({
              item: listenCandidate,
              pool: safePool,
              dialectId,
              harakatStage: 0,
              harakatMode: "full",
              index: 40,
            })
          );
        }
      } else if (stage === 2) {
        // Stage 2 — Build: ONLY taught items (+ teach_card if any unseen!) + unit-scoped morphology & verbs!
        const allowedUnitIds = allowedUnitIdsUpTo(currentUnitNumber);
        const canMorph =
          features.hasMorphologyLab && isExerciseKindSupported(dialectId, "morphology_snap");
        const morphRows = canMorph
          ? ((await db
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
              .limit(20)) as MorphologyRow[])
          : [];

        // Prefer drills belonging to THIS unit first, and gate root_family / hollow participles away from Unit 0-3!
        const allowedMorphRows = morphRows.filter((d) =>
          isMorphologyDrillAllowedForUnit(d, currentUnitNumber)
        );
        const sortedMorph = [...allowedMorphRows].sort((a, b) => {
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
        if (
          features.hasVerbLab &&
          isExerciseKindSupported(dialectId, "verb_drill") &&
          currentUnitNumber >= 2
        ) {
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

          const safeEligibleVerbs = eligibleVerbs
            .filter((v) => {
              const vUnit = v.unitId ? unitNumberMap.get(v.unitId) ?? 99 : 99;
              return vUnit <= currentUnitNumber;
            })
            .sort((a, b) => {
              const aExact = skill?.unitId && a.unitId === skill.unitId ? 0 : 1;
              const bExact = skill?.unitId && b.unitId === skill.unitId ? 0 : 1;
              return aExact - bExact;
            });
          const allowedTenses = allowedVerbTensesForUnit(currentUnitNumber, dialectId);
          verbExercises = safeEligibleVerbs
            .slice(0, 2)
            .map((v, i) =>
              buildVerbDrillExercise({
                verb: v,
                allVerbs: safeEligibleVerbs,
                dialectId,
                index: i,
                harakatMode,
                allowedTenses,
              })
            )
            .filter((x): x is ExerciseItem => Boolean(x));
        }

        // Zero-drop Stage 2: do NOT subtract morph/verb count from the skill's lexeme coverage!
        const buildItems = skillLexemes.slice(0, Math.min(skillLexemes.length, 7));
        const buildExercises: ExerciseItem[] = [];
        const typingKind = features.hasArabizi ? "type_arabizi" : "type_target";
        const tileCount = (txt: string) =>
          (pack.scriptAdapter.tokenizeTiles
            ? pack.scriptAdapter.tokenizeTiles(txt)
            : pack.scriptAdapter.tokenizeSentence(txt)
          ).length;
        buildItems.forEach((item, idx) => {
          if (!seenLexIds.has(item.id)) {
            buildExercises.push(buildTeachCard({ item, dialectId, index: idx }));
          }
          const words = tileCount(item.arabicVoweled);
          buildExercises.push({
            ...buildLexemeExercise({
              item,
              pool: safePool,
              dialectId,
              stageNumber: 2,
              harakatStage: harakatMap.get(item.id) ?? 0,
              harakatMode,
              forceKind: words >= 2 && idx % 2 === 0 ? "tile_build" : typingKind,
              index: idx,
              cardStates: cardsByLex.get(item.id),
            }),
            reinforcementSource: "current" as const,
          });
        });

        // Reserve 1–2 spiral revisit slots from oldest-due / lowest-stability prior-unit reviewed words.
        const stage2Exclude = new Set(skillLexemes.map((s) => s.id));
        const stage2SpiralIds = getPriorSpiralIds(stage2Exclude, 120);
        const stage2SpiralLex = stage2SpiralIds.length
          ? rankByAdaptivePriority(
              (await db
                .select()
                .from(schema.lexemes)
                .where(
                  and(
                    eq(schema.lexemes.dialectId, dialectId),
                    inArray(schema.lexemes.id, stage2SpiralIds),
                    parsed.data.skillId ? ne(schema.lexemes.skillId, parsed.data.skillId) : undefined
                  )
                )) as LexemeRow[]
            ).slice(0, 2)
          : [];
        const stage2SpiralExercises = stage2SpiralLex.map((item, idx) => ({
          ...buildLexemeExercise({
            item,
            pool: safePool,
            dialectId,
            stageNumber: 2,
            harakatStage: harakatMap.get(item.id) ?? 0,
            harakatMode,
            index: 50 + idx,
            cardStates: cardsByLex.get(item.id),
          }),
          reinforcementSource: "spiral_weak" as const,
        }));

        // Rotate up to 2 audio_first_pick items across un-listened lexemes.
        const stage2AudioItems = isExerciseKindSupported(dialectId, "audio_first_pick")
          ? pickUnlistenedRotation(buildItems, 2).map((item, idx) =>
              buildAudioFirstExercise({
                item,
                pool: safePool,
                dialectId,
                harakatStage: harakatMap.get(item.id) ?? 0,
                harakatMode,
                index: 30 + idx,
              })
            )
          : [];

        const canClitic =
          features.hasCliticSurgery && isExerciseKindSupported(dialectId, "clitic_surgery");
        const cliticTemplates = canClitic
          ? getCliticTemplatesForDialect(arDialect, {
              maxUnit: currentUnitNumber,
            })
          : [];
        const cliticIdx =
          cliticTemplates.length > 0
            ? stableHash(`${parsed.data.skillId ?? ""}:${currentUnitNumber}:${stage}`) %
              cliticTemplates.length
            : 0;
        const cliticTemplate = cliticTemplates[cliticIdx];
        const cliticExercise = cliticTemplate
          ? buildCliticSurgeryExercise({
              template: cliticTemplate,
              dialectId,
              index: 0,
              includeRuleIntro: true,
            })
          : null;

        exercises = [
          ...buildExercises,
          ...stage2AudioItems,
          ...stage2SpiralExercises,
          ...morphExercises,
          ...(cliticExercise ? [cliticExercise] : []),
          ...verbExercises,
        ];
      } else if (stage === 3) {
        // Stage 3 — TRUE SPIRAL:
        // 55% current skill + 35% ONLY already-reviewed prior items + 10% introduced Tier-2 (teach_card first!)
        const currentCount = Math.max(4, Math.round(targetCount * 0.55));
        const weakCount = Math.max(2, Math.round(targetCount * 0.35));
        const exploreCount = Math.max(1, targetCount - currentCount - weakCount);

        const currentSlice = skillLexemes.slice(0, currentCount);

        // STRICT: spiral review ONLY pulls lexemes the learner has actually reviewed before,
        // ranked by lowest stability and oldest review timestamp first!
        const stage3Exclude = new Set(skillLexemes.map((sl) => sl.id));
        const reviewedOtherIds = getPriorSpiralIds(stage3Exclude, 160);
        const reviewedOtherLex = reviewedOtherIds.length
          ? rankByAdaptivePriority(
              (await db
                .select()
                .from(schema.lexemes)
                .where(
                  and(
                    eq(schema.lexemes.dialectId, dialectId),
                    inArray(schema.lexemes.id, reviewedOtherIds),
                    parsed.data.skillId ? ne(schema.lexemes.skillId, parsed.data.skillId) : undefined
                  )
                )) as LexemeRow[]
            )
          : [];
        const otherUnitLex = reviewedOtherLex.slice(0, weakCount);

        const stage3Plan = buildInterleavedStagePlan({
          stageNumber: 3,
          primaryItems: skillLexemes,
          seenPriorItems: reviewedOtherLex,
          totalTarget: Math.max(4, targetCount - exploreCount),
          minCompetingRatio: 0.4,
        });
        contrastInterleaving = stage3Plan.contrastInterleaving;

        // Prefer Tier-2 items belonging to THIS unit/skill before broader pool, and ALWAYS teach first!
        const tier2Candidates = (await db
          .select()
          .from(schema.lexemes)
          .where(
            and(
              eq(schema.lexemes.dialectId, dialectId),
              ne(schema.lexemes.source, "ai_saved"),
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
        if (stage3Plan.contrastInterleaving.active) {
          for (let idx = 0; idx < stage3Plan.slots.length; idx += 1) {
            const slot = stage3Plan.slots[idx]!;
            const item = slot.item;
            if (!slot.isCompeting && !seenLexIds.has(item.id)) {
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
                cardStates: cardsByLex.get(item.id),
                interleaveDistractors: true,
              }),
              reinforcementSource: slot.isCompeting ? ("spiral_weak" as const) : ("current" as const),
            });
          }
        } else {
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
                cardStates: cardsByLex.get(item.id),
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
                cardStates: cardsByLex.get(item.id),
              }),
              reinforcementSource: "spiral_weak" as const,
            });
          }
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
        // Stage 3 — rotate 2 ear-first picks across un-listened seen currentSlice items + 1 minimal pair
        if (isExerciseKindSupported(dialectId, "audio_first_pick")) {
          const stage3AudioItems = pickUnlistenedRotation(currentSlice, 2);
          for (let i = 0; i < stage3AudioItems.length; i += 1) {
            const item = stage3AudioItems[i]!;
            stage3Items.push(
              buildAudioFirstExercise({
                item,
                pool: safePool,
                dialectId,
                harakatStage: harakatMap.get(item.id) ?? 0,
                harakatMode,
                index: 30 + i,
              })
            );
          }
        }
        const canMinimalPairs =
          features.hasMinimalPairs && isExerciseKindSupported(dialectId, "minimal_pair_snipe");
        if (canMinimalPairs) {
          const phonoTag = Array.from(activeErrorTags).find((t) => PHONOLOGICAL_ERROR_TAGS.has(t));
          const stage3Pair = phonoTag
            ? pickMinimalPairForError(arDialect, phonoTag, currentUnitNumber)
            : getMinimalPairsForDialect(arDialect)[
                currentUnitNumber % Math.max(1, getMinimalPairsForDialect(arDialect).length)
              ];
          if (stage3Pair) {
            stage3Items.push(
              buildMinimalPairExercise({
                pair: stage3Pair,
                dialectId,
                index: 31,
                reinforcementSource: phonoTag ? "remedial_burst" : "current",
              })
            );
          }
        }

        exercises = stage3Items;
      } else if (stage === 4) {
        // Stage 4 — Street Reading (Arabic) / Fluency & Recall (LTR packs)
        const stage4MaxHarakat = features.hasHarakatFading
          ? currentUnitNumber <= 2
            ? 1
            : 2
          : 0;
        const stage4Typing = features.hasArabizi ? "type_arabizi" : "type_target";
        const pick = skillLexemes.slice(0, Math.min(targetCount, 10));
        const stage4Items: ExerciseItem[] = [];
        for (let idx = 0; idx < pick.length; idx += 1) {
          const item = pick[idx]!;
          const itemCards = cardsByLex.get(item.id) ?? [];
          const maxReps = itemCards.reduce((m, c) => Math.max(m, c.reps), 0);
          const itemHarakatStage = harakatMap.get(item.id) ?? 0;
          // Respect item-level harakatStage for newer items (reps < 2) so plain Arabic never shocks too early.
          const effectiveItemHarakat = features.hasHarakatFading
            ? maxReps < 2
              ? Math.min(stage4MaxHarakat, itemHarakatStage)
              : stage4MaxHarakat
            : 0;
          const effectiveItemMode: "adaptive" | "full" | "plain" = features.hasHarakatFading
            ? effectiveItemHarakat >= 2
              ? "plain"
              : effectiveItemHarakat === 1
                ? "adaptive"
                : "full"
            : "full";
          if (!seenLexIds.has(item.id)) {
            stage4Items.push(buildTeachCard({ item, dialectId, index: idx }));
          }
          stage4Items.push({
            ...buildLexemeExercise({
              item,
              pool: safePool,
              dialectId,
              stageNumber: 4,
              harakatStage: effectiveItemHarakat,
              harakatMode: effectiveItemMode,
              forceKind: idx % 3 === 0 ? "cloze" : idx % 2 === 0 ? stage4Typing : "meaning_choice",
              index: idx,
              cardStates: itemCards,
            }),
            reinforcementSource: "current" as const,
          });
        }
        // Rotate 2 audio_first_pick items across un-listened seen lexemes in Stage 4.
        if (isExerciseKindSupported(dialectId, "audio_first_pick")) {
          const stage4AudioItems = pickUnlistenedRotation(pick, 2);
          for (let i = 0; i < stage4AudioItems.length; i += 1) {
            const item = stage4AudioItems[i]!;
            const itemHarakat = features.hasHarakatFading
              ? Math.min(stage4MaxHarakat, harakatMap.get(item.id) ?? 0)
              : 0;
            stage4Items.push(
              buildAudioFirstExercise({
                item,
                pool: safePool,
                dialectId,
                harakatStage: itemHarakat,
                harakatMode: itemHarakat >= 2 ? "plain" : itemHarakat === 1 ? "adaptive" : "full",
                index: 30 + i,
              })
            );
          }
        }
        // Reserve 1–2 spiral revisit slots in Stage 4 as well.
        const stage4Exclude = new Set(skillLexemes.map((s) => s.id));
        const stage4SpiralIds = getPriorSpiralIds(stage4Exclude, 120);
        const stage4SpiralLex = stage4SpiralIds.length
          ? rankByAdaptivePriority(
              (await db
                .select()
                .from(schema.lexemes)
                .where(
                  and(
                    eq(schema.lexemes.dialectId, dialectId),
                    inArray(schema.lexemes.id, stage4SpiralIds),
                    parsed.data.skillId ? ne(schema.lexemes.skillId, parsed.data.skillId) : undefined
                  )
                )) as LexemeRow[]
            ).slice(0, 2)
          : [];
        for (let idx = 0; idx < stage4SpiralLex.length; idx += 1) {
          const item = stage4SpiralLex[idx]!;
          const itemHarakat = features.hasHarakatFading
            ? Math.min(stage4MaxHarakat, harakatMap.get(item.id) ?? 0)
            : 0;
          stage4Items.push({
            ...buildLexemeExercise({
              item,
              pool: safePool,
              dialectId,
              stageNumber: 4,
              harakatStage: itemHarakat,
              harakatMode: itemHarakat >= 2 ? "plain" : itemHarakat === 1 ? "adaptive" : "full",
              index: 50 + idx,
              cardStates: cardsByLex.get(item.id),
            }),
            reinforcementSource: "spiral_weak" as const,
          });
        }
        const canStage4Clitic =
          features.hasCliticSurgery && isExerciseKindSupported(dialectId, "clitic_surgery");
        const stage4Clitics = canStage4Clitic
          ? getCliticTemplatesForDialect(arDialect, {
              maxUnit: currentUnitNumber,
            })
          : [];
        if (stage4Clitics.length > 0) {
          const stage4CliticIdx =
            stableHash(`${parsed.data.skillId ?? ""}:${currentUnitNumber}:${stage}`) %
            stage4Clitics.length;
          stage4Items.push(
            buildCliticSurgeryExercise({
              template: stage4Clitics[stage4CliticIdx]!,
              dialectId,
              index: 31,
            })
          );
        }

        exercises = stage4Items;
      } else {
        // Stage 5 — Real Production: cover ALL skill words (no silent cap at 6!),
        // prioritizing un-translated/lowest-stability words first, and interleave
        // competing already-seen grammar contrasts when >= 2 contrast groups are seen.
        const src =
          currentUnitNumber <= 3
            ? skillLexemes
            : (() => {
                const withEx = skillLexemes.filter((l) => l.exampleAr && l.exampleEn);
                const withoutEx = skillLexemes.filter((l) => !(l.exampleAr && l.exampleEn));
                return [...withEx, ...withoutEx];
              })();
        const stage5Exclude = new Set(skillLexemes.map((sl) => sl.id));
        const stage5PriorIds = getPriorSpiralIds(stage5Exclude, 160);
        const stage5PriorLex = stage5PriorIds.length
          ? rankByAdaptivePriority(
              (await db
                .select()
                .from(schema.lexemes)
                .where(
                  and(
                    eq(schema.lexemes.dialectId, dialectId),
                    inArray(schema.lexemes.id, stage5PriorIds),
                    parsed.data.skillId ? ne(schema.lexemes.skillId, parsed.data.skillId) : undefined
                  )
                )) as LexemeRow[]
            )
          : [];
        const stage5Plan = buildInterleavedStagePlan({
          stageNumber: 5,
          primaryItems: src,
          seenPriorItems: stage5PriorLex,
          totalTarget: src.length,
          minCompetingRatio: 0.4,
          preserveAllPrimary: true,
        });
        contrastInterleaving = stage5Plan.contrastInterleaving;

        exercises = stage5Plan.slots.flatMap((slot, idx) => {
          const item = slot.item;
          const drill: ExerciseItem = {
            ...buildFreeTranslateExercise({
              item,
              dialectId,
              index: idx,
              unitNumber: currentUnitNumber,
            }),
            reinforcementSource: slot.isCompeting ? ("spiral_weak" as const) : ("current" as const),
          };
          return slot.isCompeting || seenLexIds.has(item.id)
            ? [drill]
            : [buildTeachCard({ item, dialectId, index: idx }), drill];
        });

        const stage5Scenarios = (await db
          .select()
          .from(schema.scenarios)
          .where(eq(schema.scenarios.dialectId, dialectId))
          .orderBy(asc(schema.scenarios.sortOrder))) as ScenarioRow[];
        const sortedStage5Scenarios = stage5Scenarios
          .filter((sc) => {
            const scUnit = sc.unitId ? unitNumberMap.get(sc.unitId) ?? 99 : 99;
            return scUnit <= currentUnitNumber;
          })
          .sort((a, b) => {
            const aExact = skill?.unitId && a.unitId === skill.unitId ? 0 : 1;
            const bExact = skill?.unitId && b.unitId === skill.unitId ? 0 : 1;
            if (aExact !== bExact) return aExact - bExact;
            const aUnit = a.unitId ? unitNumberMap.get(a.unitId) ?? 99 : 99;
            const bUnit = b.unitId ? unitNumberMap.get(b.unitId) ?? 99 : 99;
            return bUnit - aUnit;
          });
        for (const sc of sortedStage5Scenarios) {
          const sprint = buildDialogueSprintExercise({
            scenario: sc,
            dialectId,
            index: 30,
            maxUserTurns: 3,
          });
          if (sprint) {
            exercises.push(sprint);
            break;
          }
        }
      }

      sessionTitle = skill ? `${skill.title} · Stage ${stage}` : `Lesson · Stage ${stage}`;
    } else if (mode === "review") {
      // Track-aware FSRS review: wider fetch pool prevents long-overdue starvation,
      // and explicitly saved ai_saved cards (reps === 0) are included when due.
      const now = new Date();
      const rawDueCards = await db
        .select({
          lexemeId: schema.userFsrsCards.lexemeId,
          skill: schema.userFsrsCards.skill,
          dueAt: schema.userFsrsCards.dueAt,
          reps: schema.userFsrsCards.reps,
        })
        .from(schema.userFsrsCards)
        .innerJoin(schema.lexemes, eq(schema.userFsrsCards.lexemeId, schema.lexemes.id))
        .where(
          and(
            eq(schema.userFsrsCards.userId, user.id),
            eq(schema.userFsrsCards.dialectId, dialectId),
            lte(schema.userFsrsCards.dueAt, now),
            sql`(${schema.userFsrsCards.reps} >= 1 OR ${schema.lexemes.source} = 'ai_saved')`
          )
        )
        .orderBy(asc(schema.userFsrsCards.dueAt))
        .limit(Math.max(targetCount * 4, 80));

      const dueCards = prioritizeLeechCards(
        prioritizeReviewCards(
          rawDueCards.filter((c): c is typeof c & { lexemeId: string } => typeof c.lexemeId === "string"),
          reinforcementByLex
        ),
        leechLexIds
      ).slice(0, targetCount);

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
          if (dc.skill === "listening") {
            return idx % 2 === 0
              ? buildAudioFirstExercise({
                  item,
                  pool: safePool,
                  dialectId,
                  harakatStage: harakatMap.get(item.id) ?? 0,
                  harakatMode,
                  index: idx,
                })
              : buildDictationExercise({
                  item,
                  dialectId,
                  index: idx,
                  harakatStage: harakatMap.get(item.id) ?? 0,
                });
          }
          const words = (pack.scriptAdapter.tokenizeTiles
            ? pack.scriptAdapter.tokenizeTiles(item.arabicVoweled)
            : pack.scriptAdapter.tokenizeSentence(item.arabicVoweled)
          ).length;
          const reviewTyping = features.hasArabizi ? "type_arabizi" : "type_target";
          const isPlainSkill = features.hasHarakatFading && dc.skill === "reading_plain";
          const forceKind =
            dc.skill === "reading_plain"
              ? idx % 2 === 0
                ? reviewTyping
                : "meaning_choice"
              : dc.skill === "production"
                ? words >= 2
                  ? "tile_build"
                  : reviewTyping
                : idx % 2 === 0
                  ? "meaning_choice"
                  : "arabic_choice";
          return {
            ...buildLexemeExercise({
              item,
              pool: safePool,
              dialectId,
              stageNumber: isPlainSkill ? 4 : 2,
              harakatStage: isPlainSkill ? 2 : harakatMap.get(item.id) ?? 0,
              harakatMode: isPlainSkill ? "plain" : harakatMode,
              forceKind,
              index: idx,
            }),
            ...(leechLexIds.has(item.id) ? { reinforcementSource: "remedial_burst" as const } : {}),
          };
        })
        .filter((x): x is ExerciseItem => Boolean(x));

      // Backfill ONLY within daily new-card cap with calm teach-first intro of next unseen items!
      if (exercises.length < Math.min(6, targetCount) && dailyBudget.remainingNewBudget > 0) {
        const already = new Set(exercises.map((e) => e.lexemeId));
        const maxBackfill = Math.min(
          dailyBudget.remainingNewBudget,
          4,
          targetCount - exercises.length
        );
        const fillPool = allTier1
          .filter((d) => !seenLexIds.has(d.id) && !already.has(d.id))
          .sort((a, b) => {
            const au = a.unitId ? unitNumberMap.get(a.unitId) ?? 99 : 99;
            const bu = b.unitId ? unitNumberMap.get(b.unitId) ?? 99 : 99;
            return au - bu || a.frequencyRank - b.frequencyRank;
          })
          .slice(0, maxBackfill);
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
      sessionTitle = "Smart Review";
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
        new Set([
          ...Array.from(leechLexIds),
          ...recentErrors.map((e) => e.lexemeId).filter((v): v is string => Boolean(v)),
        ])
      ).slice(0, Math.max(4, targetCount - 3));

      const maxMistakeUnit = Math.max(1, maxStartedUnitNumber);
      const mistakeAllowedUnitIds = allowedUnitIdsUpTo(maxMistakeUnit);
      const canMistakeMorph =
        features.hasMorphologyLab && isExerciseKindSupported(dialectId, "morphology_snap");
      const morphRepairRaw =
        canMistakeMorph && activeErrorTags.size > 0 && mistakeAllowedUnitIds.length > 0
          ? ((await db
              .select()
              .from(schema.morphologyDrills)
              .where(
                and(
                  eq(schema.morphologyDrills.dialectId, dialectId),
                  inArray(schema.morphologyDrills.errorTagTarget, Array.from(activeErrorTags)),
                  inArray(schema.morphologyDrills.unitId, mistakeAllowedUnitIds)
                )
              )
              .limit(6)) as MorphologyRow[])
          : [];
      const morphRepair = morphRepairRaw
        .filter((d) => isMorphologyDrillAllowedForUnit(d, maxMistakeUnit))
        .slice(0, 4);

      const items = ids.length
        ? prioritizeLeechCards(
            rankByAdaptivePriority(
              (await db
                .select()
                .from(schema.lexemes)
                .where(inArray(schema.lexemes.id, ids))) as LexemeRow[]
            ).map((it) => ({ ...it, lexemeId: it.id })),
            leechLexIds
          )
        : prioritizeLeechCards(
            rankByAdaptivePriority(seenTier1Pool).map((it) => ({ ...it, lexemeId: it.id })),
            leechLexIds
          ).slice(0, Math.min(8, targetCount));

      // Targeted remedial drills for phonological, clitic, and register errors
      const targetedExtras: ExerciseItem[] = [];
      const canMistakeMinimal =
        features.hasMinimalPairs && isExerciseKindSupported(dialectId, "minimal_pair_snipe");
      const activePhonoTags = canMistakeMinimal
        ? Array.from(activeErrorTags).filter((t) => PHONOLOGICAL_ERROR_TAGS.has(t))
        : [];
      for (let i = 0; i < Math.min(2, activePhonoTags.length); i += 1) {
        const pair = pickMinimalPairForError(arDialect, activePhonoTags[i]!, i);
        if (!pair) continue;
        targetedExtras.push(
          buildMinimalPairExercise({
            pair,
            dialectId,
            index: 80 + i,
            reinforcementSource: "remedial_burst",
          })
        );
      }

      const canMistakeClitic =
        features.hasCliticSurgery && isExerciseKindSupported(dialectId, "clitic_surgery");
      const activeCliticTags = canMistakeClitic
        ? Array.from(activeErrorTags).filter((t) => CLITIC_ERROR_TAGS.has(t))
        : [];
      if (activeCliticTags.length > 0) {
        const cliticPool = getCliticTemplatesForDialect(arDialect, {
          maxUnit: maxMistakeUnit,
        });
        const matchingClitics = cliticPool.filter((c) => activeErrorTags.has(c.errorTagTarget));
        for (let i = 0; i < Math.min(2, matchingClitics.length); i += 1) {
          targetedExtras.push(
            buildCliticSurgeryExercise({
              template: matchingClitics[i]!,
              dialectId,
              index: 85 + i,
              reinforcementSource: "remedial_burst",
              includeRuleIntro: i === 0,
            })
          );
        }
      }

      const canMistakeContrast =
        features.hasDialectContrast && isExerciseKindSupported(dialectId, "register_swap");
      if (
        canMistakeContrast &&
        (activeErrorTags.has("fusha_leak") || activeErrorTags.has("dialect_leak"))
      ) {
        const cpRows = shuffle(await db.select().from(schema.contrastPairs)) as ContrastPairRow[];
        if (activeErrorTags.has("fusha_leak")) {
          const fushaSwap = shuffle(VERIFIED_FUSHA_SWAPS)[0];
          if (fushaSwap) {
            targetedExtras.push(
              buildRegisterSwapExercise({
                pair: {
                  id: fushaSwap.id,
                  concept: fushaSwap.english,
                  category: "fusha",
                  shamiAr: fushaSwap.shamiAr,
                  shamiPlain: fushaSwap.shamiPlain,
                  shamiTr: fushaSwap.shamiTr,
                  algerianAr: fushaSwap.algerianAr,
                  algerianPlain: fushaSwap.algerianPlain,
                  algerianTr: fushaSwap.algerianTr,
                  english: fushaSwap.english,
                  trapNote: fushaSwap.trapNote,
                },
                distractorPairs: cpRows,
                dialectId,
                index: 90,
                sourceOverride: {
                  sourceRegister: "fusha",
                  sourceLabel: "Fusha (MSA)",
                  sourceAr: fushaSwap.fushaAr,
                  sourcePlain: fushaSwap.fushaPlain,
                  sourceTr: fushaSwap.fushaTr,
                },
                reinforcementSource: "remedial_burst",
              })
            );
          }
        }
        if (activeErrorTags.has("dialect_leak") && cpRows[0]) {
          targetedExtras.push(
            buildRegisterSwapExercise({
              pair: cpRows[0],
              distractorPairs: cpRows.slice(1),
              dialectId,
              index: 91,
              reinforcementSource: "remedial_burst",
            })
          );
        }
      }

      const safePool = buildSafePool(items);
      if (items.length === 0 && morphRepair.length === 0 && targetedExtras.length === 0) {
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
          ...targetedExtras,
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
      if (seenTier1Pool.length < 4) {
        // Zero-word cold-start guarantee: start from Unit 0/1 Tier-1 words with teach_card first
        const starter = [...allTier1]
          .sort((a, b) => {
            const au = a.unitId ? unitNumberMap.get(a.unitId) ?? 99 : 99;
            const bu = b.unitId ? unitNumberMap.get(b.unitId) ?? 99 : 99;
            return au - bu || a.frequencyRank - b.frequencyRank;
          })
          .slice(0, Math.min(6, targetCount));
        const pool = buildSafePool(starter);
        exercises = starter.flatMap((item, idx) => {
          const drill = buildLexemeExercise({
            item,
            pool,
            dialectId,
            stageNumber: 2,
            harakatStage: 0,
            harakatMode: "full",
            forceKind: features.hasArabizi ? "type_arabizi" : "type_target",
            index: idx,
          });
          return seenLexIds.has(item.id)
            ? [drill]
            : [buildTeachCard({ item, dialectId, index: idx }), drill];
        });
      } else {
        // Respect level-matching: default to seenTier1Pool + a1Tier: 2; a1Tier: 3 only if includeImmersion is true.
        const includeImmersion = Boolean(parsed.data.includeImmersion);
        const nateqItems = (await db
          .select()
          .from(schema.lexemes)
          .where(
            and(
              eq(schema.lexemes.dialectId, dialectId),
              ne(schema.lexemes.source, "ai_saved"),
              dialectId === "shami"
                ? includeImmersion
                  ? sql`(${schema.lexemes.source} = 'nateq' AND ${schema.lexemes.a1Tier} IN (2, 3))`
                  : sql`(${schema.lexemes.source} = 'nateq' AND ${schema.lexemes.a1Tier} = 2)`
                : includeImmersion
                  ? sql`${schema.lexemes.a1Tier} IN (2, 3)`
                  : eq(schema.lexemes.a1Tier, 2)
            )
          )
          .orderBy(sql`random()`)
          .limit(targetCount)) as LexemeRow[];

        const orderedNateq =
          seenTier1Pool.length > 0 && nateqItems.length > 0
            ? [
                ...rankByAdaptivePriority(seenTier1Pool).slice(0, Math.ceil(targetCount / 2)),
                ...nateqItems.filter((item) => seenLexIds.has(item.id)),
                ...nateqItems.filter((item) => !seenLexIds.has(item.id)),
              ]
            : nateqItems.length
              ? [
                  ...nateqItems.filter((item) => seenLexIds.has(item.id)),
                  ...nateqItems.filter((item) => !seenLexIds.has(item.id)),
                ]
              : shuffle(seenTier1Pool).slice(0, targetCount);

        const selected: LexemeRow[] = [];
        let plannedCards = 0;
        for (const item of orderedNateq) {
          const isSeen = seenLexIds.has(item.id);
          const cost = isSeen ? 1 : 2;
          if (selected.length > 0 && plannedCards + cost > targetCount) break;
          selected.push(item);
          plannedCards += cost;
        }

        const pool = buildSafePool(selected);
        exercises = selected.flatMap((item, idx) => {
          const isSeen = seenLexIds.has(item.id);
          const drill = buildLexemeExercise({
            item,
            pool,
            dialectId,
            stageNumber: isSeen ? 3 : 2,
            harakatStage: isSeen ? harakatMap.get(item.id) ?? 0 : 0,
            harakatMode: isSeen ? harakatMode : "full",
            forceKind: features.hasArabizi ? "type_arabizi" : "type_target",
            index: idx,
          });
          return isSeen ? [drill] : [buildTeachCard({ item, dialectId, index: idx }), drill];
        });
      }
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
              ...allTier1
                .filter((l) => !seenLexIds.has(l.id))
                .sort((a, b) => {
                  const au = a.unitId ? unitNumberMap.get(a.unitId) ?? 99 : 99;
                  const bu = b.unitId ? unitNumberMap.get(b.unitId) ?? 99 : 99;
                  return au - bu || a.frequencyRank - b.frequencyRank;
                })
                .slice(0, Math.max(0, 8 - seenItems.length)),
            ] as LexemeRow[]);
      const safePool = buildSafePool(sourceItems);
      exercises = sourceItems.flatMap((item, idx) => {
        const drill = buildLexemeExercise({
          item,
          pool: safePool,
          dialectId,
          stageNumber: 4,
          harakatStage: 2,
          harakatMode: "plain",
          forceKind: idx % 2 === 0 ? "meaning_choice" : features.hasArabizi ? "type_arabizi" : "type_target",
          index: idx,
        });
        return !seenLexIds.has(item.id)
          ? [buildTeachCard({ item, dialectId, index: idx }), drill]
          : [drill];
      });
      sessionTitle = "Unvoweled Street Reading";
    } else if (mode === "placement" && parsed.data.unitId) {
      const unitId = parsed.data.unitId;
      const unitNum = unitNumberMap.get(unitId) ?? 1;
      const [unitSkills, unitLexemesAllRows, unitMorphRows, unitScenarioRows, unitVerbRows] =
        await Promise.all([
          db
            .select()
            .from(schema.skills)
            .where(eq(schema.skills.unitId, unitId))
            .orderBy(asc(schema.skills.sortOrder)),
          db
            .select()
            .from(schema.lexemes)
            .where(eq(schema.lexemes.unitId, unitId))
            .orderBy(asc(schema.lexemes.a1Tier), asc(schema.lexemes.frequencyRank)),
          features.hasMorphologyLab
            ? db
                .select()
                .from(schema.morphologyDrills)
                .where(eq(schema.morphologyDrills.unitId, unitId))
                .orderBy(asc(schema.morphologyDrills.sortOrder))
            : Promise.resolve([]),
          db
            .select()
            .from(schema.scenarios)
            .where(eq(schema.scenarios.unitId, unitId))
            .orderBy(asc(schema.scenarios.sortOrder)),
          features.hasVerbLab
            ? db
                .select()
                .from(schema.verbParadigms)
                .where(eq(schema.verbParadigms.unitId, unitId))
                .orderBy(asc(schema.verbParadigms.frequencyRank))
            : Promise.resolve([]),
        ]);

      const unitLexemesAll = unitLexemesAllRows as LexemeRow[];
      const unitMorphDrills = unitMorphRows as MorphologyRow[];
      const unitScenarios = unitScenarioRows as ScenarioRow[];
      const unitVerbs = unitVerbRows as VerbRow[];

      const pool =
        unitLexemesAll.length >= 4 ? [...unitLexemesAll, ...allTier1.slice(0, 40)] : allTier1;
      const testOutHarakatStage = features.hasHarakatFading ? 2 : 0;
      const testOutHarakatMode = features.hasHarakatFading ? "plain" : "full";
      const typingKind: ExerciseItem["kind"] = features.hasArabizi
        ? "type_arabizi"
        : "type_target";
      const canAudioFirst = isExerciseKindSupported(dialectId, "audio_first_pick");

      const dialogueCandidate = unitScenarios
        .map((scenario) =>
          buildDialogueSprintExercise({
            scenario,
            dialectId,
            index: 0,
            maxUserTurns: 2,
          })
        )
        .find((ex): ex is ExerciseItem => ex !== null);

      const placementExercises: ExerciseItem[] = [];
      const placementItems: Array<{
        lexemeId: string;
        skillId: string | null;
        exerciseKind: ExerciseItem["kind"];
      }> = [];

      const pushPlacementExercise = (ex: ExerciseItem, ownerSkillId: string | null) => {
        placementExercises.push(ex);
        placementItems.push({
          lexemeId: ex.lexemeId,
          skillId: ownerSkillId,
          exerciseKind: ex.kind,
        });
      };

      if (unitSkills.length > 0) {
        const totalCap = 24;
        const dialogueReserve = dialogueCandidate ? 1 : 0;
        const targetBudget = Math.min(
          totalCap,
          Math.max(18, parsed.data.count ? Math.max(parsed.data.count, 18) : 20)
        );
        const skillBudget = Math.max(unitSkills.length * 2, targetBudget - dialogueReserve);
        const singleSkillLexCount =
          unitSkills.length === 1
            ? unitLexemesAll.filter((l) => l.skillId === unitSkills[0]!.id).length ||
              unitLexemesAll.length
            : 0;
        const maxPerSkill =
          unitSkills.length === 1 ? Math.max(4, Math.min(singleSkillLexCount, 10)) : 4;
        // Aim for 3-4 items per skill when skill count allows; for single-skill units (e.g. DE/BG/LT Unit 00),
        // scale up to min(skillLexemes.length, 10) so the test-out is thorough.
        const perSkillTarget = Math.max(
          2,
          Math.min(maxPerSkill, Math.floor(skillBudget / unitSkills.length))
        );
        const usedLexemeIds = new Set<string>();
        const usedMorphIds = new Set<string>();
        let verbCursor = 0;

        for (let sIdx = 0; sIdx < unitSkills.length; sIdx += 1) {
          const skill = unitSkills[sIdx]!;
          const tier1ForSkill = shuffle(
            unitLexemesAll.filter((l) => l.skillId === skill.id && l.a1Tier === 1)
          );
          const otherForSkill = shuffle(
            unitLexemesAll.filter((l) => l.skillId === skill.id && l.a1Tier !== 1)
          );
          const unitFallback = shuffle(
            unitLexemesAll.filter((l) => l.skillId !== skill.id && !usedLexemeIds.has(l.id))
          );
          const skillCandidates = [
            ...tier1ForSkill,
            ...otherForSkill,
            ...unitFallback,
            ...allTier1.filter((l) => !usedLexemeIds.has(l.id)),
          ];

      const morphForSkill =
            unitMorphDrills.find(
              (d) =>
                d.skillId === skill.id &&
                !usedMorphIds.has(d.id) &&
                isMorphologyDrillAllowedForUnit(d, unitNum)
            ) ??
            unitMorphDrills.find(
              (d) =>
                !d.skillId &&
                !usedMorphIds.has(d.id) &&
                isMorphologyDrillAllowedForUnit(d, unitNum)
            );
          const willAddVerb =
            !morphForSkill &&
            features.hasVerbLab &&
            unitVerbs.length > 0 &&
            perSkillTarget >= 3 &&
            verbCursor < unitVerbs.length;

          // Keep at least 2 real lexeme items per skill so review_logs records >= 2 items per skill.
          const lexemeSlots = Math.max(
            2,
            perSkillTarget - (morphForSkill || willAddVerb ? 1 : 0)
          );
          const pickedLexemes: LexemeRow[] = [];
          for (const candidate of skillCandidates) {
            if (pickedLexemes.length >= lexemeSlots) break;
            if (pickedLexemes.some((p) => p.id === candidate.id)) continue;
            pickedLexemes.push(candidate);
            usedLexemeIds.add(candidate.id);
          }

          for (let i = 0; i < pickedLexemes.length; i += 1) {
            const item = pickedLexemes[i]!;
            const globalIdx = placementExercises.length;
            const slotMod = (sIdx + i) % 3;
            if (slotMod === 1 && canAudioFirst) {
              pushPlacementExercise(
                buildAudioFirstExercise({
                  item,
                  pool,
                  dialectId,
                  harakatStage: testOutHarakatStage,
                  harakatMode: testOutHarakatMode,
                  index: globalIdx,
                }),
                skill.id
              );
            } else {
              const forceKind: ExerciseItem["kind"] =
                slotMod === 2
                  ? typingKind
                  : slotMod === 0
                    ? "meaning_choice"
                    : features.hasHarakatFading
                      ? "meaning_choice"
                      : typingKind;
              pushPlacementExercise(
                buildLexemeExercise({
                  item,
                  pool,
                  dialectId,
                  stageNumber: 4,
                  harakatStage: testOutHarakatStage,
                  harakatMode: testOutHarakatMode,
                  forceKind,
                  index: globalIdx,
                }),
                skill.id
              );
            }
          }

          if (morphForSkill && placementExercises.length < totalCap - dialogueReserve) {
            usedMorphIds.add(morphForSkill.id);
            pushPlacementExercise(
              buildMorphologyExercise({
                drill: morphForSkill,
                dialectId,
                index: placementExercises.length,
              }),
              skill.id
            );
          } else if (willAddVerb && placementExercises.length < totalCap - dialogueReserve) {
            const verb = unitVerbs[verbCursor % unitVerbs.length]!;
            verbCursor += 1;
            const verbEx = buildVerbDrillExercise({
              verb,
              allVerbs: unitVerbs,
              dialectId,
              index: placementExercises.length,
              harakatMode: testOutHarakatMode,
              allowedTenses: allowedVerbTensesForUnit(unitNum, dialectId),
            });
            if (verbEx) {
              pushPlacementExercise(verbEx, skill.id);
            }
          }
        }
      } else {
        const fallbackItems = (
          unitLexemesAll.length ? shuffle(unitLexemesAll) : allTier1
        ).slice(0, Math.min(20, Math.max(16, targetCount)));
        for (let i = 0; i < fallbackItems.length; i += 1) {
          const item = fallbackItems[i]!;
          pushPlacementExercise(
            buildLexemeExercise({
              item,
              pool,
              dialectId,
              stageNumber: 4,
              harakatStage: testOutHarakatStage,
              harakatMode: testOutHarakatMode,
              forceKind: i % 3 === 2 ? typingKind : "meaning_choice",
              index: i,
            }),
            item.skillId
          );
        }
      }

      if (dialogueCandidate && placementExercises.length < 24) {
        pushPlacementExercise(dialogueCandidate, null);
      }

      exercises = placementExercises;
      placementPlan = {
        unitId,
        unitSkillIds: unitSkills.map((s) => s.id),
        items: placementItems,
      };
      sessionTitle = features.hasHarakatFading
        ? "Unit Test-Out Exam (85% Plain Arabic Gate)"
        : `Unit Test-Out Exam (85% ${getTrackMeta(dialectId).shortName} Gate)`;
    } else {
      // Adaptive mixed practice — only reviewed items cold, unseen items get teach_card within daily cap!
      // When overdue backlog guard is active (due > 2× dailyGoalCards), pause auto-introducing new words.
      const basePool =
        seenTier1Pool.length >= 6 || (dailyBudget.backlogPaused && seenTier1Pool.length > 0)
          ? rankByAdaptivePriority(seenTier1Pool).slice(0, targetCount)
          : dailyBudget.backlogPaused
            ? []
            : allTier1
                .sort((a, b) => {
                  const au = a.unitId ? unitNumberMap.get(a.unitId) ?? 99 : 99;
                  const bu = b.unitId ? unitNumberMap.get(b.unitId) ?? 99 : 99;
                  return au - bu || a.frequencyRank - b.frequencyRank;
                })
                .slice(0, Math.min(Math.max(2, dailyBudget.remainingNewBudget), 6, targetCount));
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
      sessionTitle = `Adaptive Mixed ${getTrackMeta(dialectId).shortName}`;
    }

    const dueNonLexemeDrills = dueNonLexemeRows.flatMap((row) => {
      const parsedKey = parseCardKey(row.cardKey);
      if (!parsedKey || parsedKey.cardKind === "lexeme") return [];
      return [
        {
          cardKey: parsedKey.cardKey,
          cardKind: parsedKey.cardKind,
          subtype: parsedKey.subtype,
          refId: parsedKey.refId,
          skill: row.skill,
          dueAt: row.dueAt.toISOString(),
          stability: row.stability,
          lapses: row.lapses,
          reps: row.reps,
        },
      ];
    });

    // Materialize up to 3 due non-lexeme drills back into review/mistakes queues
    // so missed drills actually resurface on an FSRS retention curve.
    if ((mode === "review" || mode === "mistakes") && dueNonLexemeDrills.length > 0) {
      const existingRefIds = new Set<string>();
      for (const ex of exercises) {
        existingRefIds.add(ex.lexemeId);
        if (ex.cardRefId) existingRefIds.add(ex.cardRefId);
      }
      const dueMorphIds = dueNonLexemeDrills
        .filter((d) => d.cardKind === "drill" && d.subtype === "morphology_snap" && !existingRefIds.has(d.refId))
        .map((d) => d.refId);
      const dueScenarioIds = dueNonLexemeDrills
        .filter((d) => d.cardKind === "scenario" && !existingRefIds.has(d.refId))
        .map((d) => d.refId);
      const dueVerbIds = dueNonLexemeDrills
        .filter((d) => d.cardKind === "drill" && d.subtype === "verb_drill" && !existingRefIds.has(d.refId))
        .map((d) => d.refId);
      const dueContrastIds = dueNonLexemeDrills
        .filter(
          (d) =>
            d.cardKind === "drill" &&
            (d.subtype === "contrast_pick" || d.subtype === "register_swap") &&
            !existingRefIds.has(d.refId)
        )
        .map((d) => d.refId);

      const [morphRows, scenarioRows, verbRows, contrastRows] = await Promise.all([
        dueMorphIds.length > 0 && features.hasMorphologyLab
          ? db
              .select()
              .from(schema.morphologyDrills)
              .where(
                and(
                  eq(schema.morphologyDrills.dialectId, dialectId),
                  inArray(schema.morphologyDrills.id, dueMorphIds)
                )
              )
          : Promise.resolve([]),
        dueScenarioIds.length > 0
          ? db
              .select()
              .from(schema.scenarios)
              .where(
                and(
                  eq(schema.scenarios.dialectId, dialectId),
                  inArray(schema.scenarios.id, dueScenarioIds)
                )
              )
          : Promise.resolve([]),
        dueVerbIds.length > 0 && features.hasVerbLab
          ? db
              .select()
              .from(schema.verbParadigms)
              .where(eq(schema.verbParadigms.dialectId, dialectId))
              .orderBy(asc(schema.verbParadigms.frequencyRank))
          : Promise.resolve([]),
        dueContrastIds.length > 0 && features.hasDialectContrast
          ? db
              .select()
              .from(schema.contrastPairs)
              .orderBy(asc(schema.contrastPairs.sortOrder))
          : Promise.resolve([]),
      ]);

      const morphById = new Map((morphRows as MorphologyRow[]).map((r) => [r.id, r]));
      const scenarioById = new Map((scenarioRows as ScenarioRow[]).map((r) => [r.id, r]));
      const allDueVerbRows = verbRows as VerbRow[];
      const verbById = new Map(allDueVerbRows.map((r) => [r.id, r]));
      const allDueContrastPairs = contrastRows as ContrastPairRow[];
      const contrastById = new Map(allDueContrastPairs.map((r) => [r.id, r]));
      const fushaSwapById = new Map(VERIFIED_FUSHA_SWAPS.map((s) => [s.id, s]));
      const pairById = features.hasMinimalPairs
        ? new Map(getMinimalPairsForDialect(arDialect).map((p) => [p.id, p]))
        : new Map<string, MinimalPairItem>();
      const cliticById = features.hasMorphologyLab
        ? new Map(getCliticTemplatesForDialect(arDialect).map((c) => [c.id, c]))
        : new Map<string, ReturnType<typeof getCliticTemplatesForDialect>[number]>();
      const dueAllowedVerbTenses = allowedVerbTensesForUnit(
        Math.max(1, maxStartedUnitNumber),
        dialectId
      );

      const resurfaced: ExerciseItem[] = [];
      for (const due of dueNonLexemeDrills) {
        if (resurfaced.length >= 3) break;
        if (existingRefIds.has(due.refId)) continue;
        const nextIdx = exercises.length + resurfaced.length;
        let built: ExerciseItem | null = null;
        if (due.cardKind === "drill" && due.subtype === "morphology_snap") {
          const drill = morphById.get(due.refId);
          if (drill) {
            built = buildMorphologyExercise({
              drill,
              dialectId,
              index: nextIdx,
              reinforcementSource: "spiral_weak",
            });
          }
        } else if (due.cardKind === "drill" && due.subtype === "minimal_pair_snipe") {
          const pair = pairById.get(due.refId);
          if (pair) {
            built = buildMinimalPairExercise({
              pair,
              dialectId,
              index: nextIdx,
              reinforcementSource: "spiral_weak",
            });
          }
        } else if (due.cardKind === "drill" && due.subtype === "clitic_surgery") {
          const template = cliticById.get(due.refId);
          if (template) {
            built = buildCliticSurgeryExercise({
              template,
              dialectId,
              index: nextIdx,
              reinforcementSource: "spiral_weak",
            });
          }
        } else if (due.cardKind === "drill" && due.subtype === "verb_drill") {
          const verb = verbById.get(due.refId);
          if (verb) {
            const verbEx = buildVerbDrillExercise({
              verb,
              allVerbs: allDueVerbRows,
              dialectId,
              index: nextIdx,
              harakatMode,
              allowedTenses: dueAllowedVerbTenses,
            });
            if (verbEx) {
              built = { ...verbEx, reinforcementSource: "spiral_weak" };
            }
          }
        } else if (due.cardKind === "drill" && due.subtype === "contrast_pick") {
          const contrastPair = contrastById.get(due.refId);
          if (contrastPair) {
            built = buildContrastPickExercise({
              pair: contrastPair,
              pairs: allDueContrastPairs,
              dialectId,
              index: nextIdx,
              reinforcementSource: "spiral_weak",
            });
          }
        } else if (due.cardKind === "drill" && due.subtype === "register_swap") {
          const contrastPair = contrastById.get(due.refId);
          const fushaSwap = fushaSwapById.get(due.refId);
          if (contrastPair) {
            built = buildRegisterSwapExercise({
              pair: contrastPair,
              distractorPairs: allDueContrastPairs,
              dialectId,
              index: nextIdx,
              reinforcementSource: "spiral_weak",
            });
          } else if (fushaSwap) {
            built = buildRegisterSwapExercise({
              pair: {
                id: fushaSwap.id,
                concept: fushaSwap.english,
                category: "fusha",
                shamiAr: fushaSwap.shamiAr,
                shamiPlain: fushaSwap.shamiPlain,
                shamiTr: fushaSwap.shamiTr,
                algerianAr: fushaSwap.algerianAr,
                algerianPlain: fushaSwap.algerianPlain,
                algerianTr: fushaSwap.algerianTr,
                english: fushaSwap.english,
                trapNote: fushaSwap.trapNote,
              },
              distractorPairs: allDueContrastPairs,
              dialectId,
              index: nextIdx,
              sourceOverride: {
                sourceRegister: "fusha",
                sourceLabel: "Fusha (MSA)",
                sourceAr: fushaSwap.fushaAr,
                sourcePlain: fushaSwap.fushaPlain,
                sourceTr: fushaSwap.fushaTr,
              },
              reinforcementSource: "spiral_weak",
            });
          }
        } else if (due.cardKind === "scenario") {
          const scenario = scenarioById.get(due.refId);
          if (scenario) {
            built = buildDialogueSprintExercise({
              scenario,
              dialectId,
              index: nextIdx,
              reinforcementSource: "spiral_weak",
            });
          }
        }
        if (built) {
          existingRefIds.add(due.refId);
          resurfaced.push(built);
        }
      }
      if (resurfaced.length > 0) {
        exercises = [...exercises, ...resurfaced];
      }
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
        summary: placementPlan ? { placementPlan } : null,
      })
      .returning({ id: schema.learningSessions.id });

    return NextResponse.json({
      sessionId: sessionRow?.id ?? null,
      title: sessionTitle,
      dialectId,
      mode,
      lessonUnitNumber: sessionLessonUnitNumber,
      maxUnitNumber:
        sessionLessonUnitNumber !== null
          ? Math.max(1, sessionLessonUnitNumber)
          : Math.max(1, maxStartedUnitNumber),
      dailyBudget,
      grammarNote,
      waveInfo,
      interleaved: contrastInterleaving.active,
      contrastInterleaving,
      exercises,
      dueNonLexemeDrills,
    });
  } catch (err) {
    console.error("session/start error:", err);
    return NextResponse.json({ error: "Failed to build session." }, { status: 500 });
  }
}
