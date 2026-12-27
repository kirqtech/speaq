import { beforeEach, describe, expect, it, vi } from "vitest";
import { STAGE_LABELS, getStageLabel } from "../src/lib/engine/adaptive-policy";
import {
  buildAudioFirstExercise,
  buildDictationExercise,
  buildFreeTranslateExercise,
  buildGuidedZeroStage1Sequence,
  buildLexemeExercise,
  buildTeachCard,
  buildVerbDrillExercise,
  isExerciseKindSupported,
} from "../src/lib/engine/exercise-generator";
import type { ExerciseItem, ExerciseKind, LexemeRow, VerbRow } from "../src/lib/engine/types";
import { arabicPack } from "../src/lib/languages/arabic";
import { bulgarianPack } from "../src/lib/languages/bulgarian";
import { tokenizeTiles, tokenizeWhitespace } from "../src/lib/languages/defaults";
import { germanPack } from "../src/lib/languages/german";
import { lithuanianPack } from "../src/lib/languages/lithuanian";
import {
  getPackForTrack,
  getSiblingTrack,
  getTrackMeta,
} from "../src/lib/languages/registry";
import type { TrackId } from "../src/lib/languages/types";

const { mockGenerateContent } = vi.hoisted(() => ({
  mockGenerateContent: vi.fn(),
}));

vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = {
      generateContent: mockGenerateContent,
    };
  },
  Modality: { AUDIO: "AUDIO" },
  Type: {
    OBJECT: "OBJECT",
    STRING: "STRING",
    NUMBER: "NUMBER",
    ARRAY: "ARRAY",
  },
}));

vi.mock("@/lib/ai/models", () => ({
  ALLOWED_GEMINI_MODELS: {
    FLASH_LITE: "gemini-3.5-flash-lite",
    DECISION: "gemini-decision-2",
    LIVE: "gemini-4-live",
  },
  todayIsoDate: () => "2026-12-27",
  makeCacheKey: (...parts: unknown[]) => JSON.stringify(parts),
  readAiCache: vi.fn(async () => null),
  writeAiCache: vi.fn(async () => undefined),
  reserveQuotaSlot: vi.fn(async () => ({ allowed: true, slotId: "test-slot" })),
  finalizeQuotaSlot: vi.fn(async () => undefined),
  refundQuotaSlot: vi.fn(async () => undefined),
  logAiUsage: vi.fn(async () => undefined),
}));

import {
  buildLiveBossSystemPrompt,
  dialectPersonaPrompt,
  generateRoleplayTurn,
} from "../src/lib/ai/gemini";
import { BULGARIAN_LEXEMES } from "../src/data/bulgarian/lexemes";
import { GERMAN_LEXEMES } from "../src/data/german/lexemes";
import { LITHUANIAN_LEXEMES } from "../src/data/lithuanian/lexemes";

const NON_ARABIC_SEED_LEXEMES = [
  ...GERMAN_LEXEMES,
  ...BULGARIAN_LEXEMES,
  ...LITHUANIAN_LEXEMES,
];

function collectSqlStrings(
  node: unknown,
  out: string[] = [],
  seen = new Set<unknown>()
): string[] {
  if (node == null) return out;
  if (typeof node === "string") {
    out.push(node);
    return out;
  }
  if (typeof node !== "object" || seen.has(node)) return out;
  seen.add(node);
  if (Array.isArray(node)) {
    for (const item of node) collectSqlStrings(item, out, seen);
    return out;
  }
  for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
    if (k === "table" || k === "col") continue;
    collectSqlStrings(v, out, seen);
  }
  return out;
}

function makeMockQueryChain(onLimit: (whereNode: unknown) => unknown) {
  let whereNode: unknown = null;
  const chain: Record<string, unknown> = {
    from: () => chain,
    where: (w: unknown) => {
      whereNode = w;
      return chain;
    },
    orderBy: () => chain,
    limit: () => Promise.resolve(onLimit(whereNode)),
    groupBy: () => Promise.resolve([]),
    innerJoin: () => chain,
    values: () => chain,
    onConflictDoUpdate: () => Promise.resolve([]),
    onConflictDoNothing: () => Promise.resolve([]),
    set: () => chain,
    returning: () => Promise.resolve([{ id: "mock-id-1" }]),
    then: (onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) =>
      Promise.resolve([]).then(onFulfilled, onRejected),
  };
  return chain;
}

vi.mock("@/lib/auth", () => ({
  getSessionUser: vi.fn(async () => ({
    id: "test-user",
    username: "tester",
    displayName: "Tester",
  })),
  ensureUserPreferences: vi.fn(async () => ({
    activeDialect: "german",
    harakatMode: "adaptive",
    arabiziSettings: {},
  })),
}));

vi.mock("@/db", () => ({
  getDb: () => ({
    select: () => {
      let fromTable = "";
      let whereNode: unknown = null;
      const chain: Record<string, unknown> = {
        from: (tbl: { __table?: string }) => {
          fromTable = tbl?.__table ?? "";
          return chain;
        },
        where: (w: unknown) => {
          whereNode = w;
          return chain;
        },
        orderBy: () => chain,
        limit: () => {
          if (fromTable !== "lexemes") return Promise.resolve([]);
          const strs = collectSqlStrings(whereNode).filter(
            (s) =>
              s.trim().length > 0 &&
              !s.includes("=") &&
              !s.includes("LOWER(") &&
              !s.includes("ILIKE") &&
              !s.includes("ARRAY[") &&
              !s.includes("::text[]") &&
              s !== ", " &&
              s !== ")"
          );
          if (strs.length === 0) return Promise.resolve([]);
          const ilikePatterns = strs.filter((s) => s.startsWith("%") && s.endsWith("%"));
          const dialect =
            strs.find((s) => ["german", "bulgarian", "lithuanian"].includes(s)) ?? "german";
          const stems = strs.filter((s) => s !== dialect && !s.startsWith("%"));
          const matched = NON_ARABIC_SEED_LEXEMES.filter((lex) => {
            if (lex.dialectId !== dialect) return false;
            const plain = lex.arabicPlain.toLowerCase();
            const vow = lex.arabicVoweled.toLowerCase();
            if (stems.includes(plain) || stems.includes(vow)) return true;
            return ilikePatterns.some((pat) => {
              const needle = pat.slice(1, -1).toLowerCase();
              return plain.includes(needle);
            });
          });
          return Promise.resolve(matched);
        },
        groupBy: () => Promise.resolve([]),
        innerJoin: () => chain,
        then: (onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) =>
          Promise.resolve([]).then(onFulfilled, onRejected),
      };
      return chain;
    },
    insert: () => makeMockQueryChain(() => [{ id: "mock-id-1" }]),
    update: () => makeMockQueryChain(() => []),
    delete: () => makeMockQueryChain(() => []),
  }),
  schema: new Proxy(
    {},
    {
      get: (_t, tableName) =>
        new Proxy(
          { __table: String(tableName) },
          {
            get: (target, colName) =>
              colName === "__table"
                ? target.__table
                : { table: String(tableName), col: String(colName) },
          }
        ),
    }
  ),
}));

vi.mock("@/lib/ai/byok", () => ({
  resolveGeminiKey: vi.fn(async () => ({
    apiKey: null,
    source: "none",
    origin: "none",
    keyLast4: null,
  })),
  BYOK_REQUIRED_CODE: "BYOK_REQUIRED",
  BYOK_REQUIRED_MESSAGE: "BYOK required",
}));

import { GET as inspectLexeme } from "../src/app/api/lexemes/inspect/route";
import { POST as submitSessionAnswer } from "../src/app/api/session/answer/route";
import { POST as startSession } from "../src/app/api/session/start/route";

const NON_ARABIC_TRACKS = ["german", "bulgarian", "lithuanian"] as const;
const ARABIC_TRACKS = ["shami", "algerian"] as const;

const FORBIDDEN_EXERCISE_KINDS = new Set<ExerciseKind>([
  "type_arabizi",
  "type_arabic",
  "dictation_arabizi",
]);

const FORBIDDEN_COPY_RE = /\b(Arabizi|Pick Arabic|Arabic or Arabizi|harakat|Algiers)\b/i;
const FORBIDDEN_AI_PROMPT_RE = /\b(Fusha|harakat|Arabizi|Algiers)\b/i;

function toLexemeRows(raw: Array<Record<string, unknown>>): LexemeRow[] {
  return raw.map((r) => ({
    id: String(r.id),
    dialectId: String(r.dialectId),
    unitId: (r.unitId as string | null | undefined) ?? null,
    skillId: (r.skillId as string | null | undefined) ?? null,
    kind: String(r.kind ?? "word"),
    arabicVoweled: String(r.arabicVoweled ?? ""),
    arabicPlain: String(r.arabicPlain ?? r.arabicVoweled ?? ""),
    translit: Array.isArray(r.translit) ? (r.translit as string[]) : [],
    translationEn: String(r.translationEn ?? ""),
    translationDe: (r.translationDe as string | null | undefined) ?? null,
    pos: String(r.pos ?? "word"),
    root: (r.root as string | null | undefined) ?? null,
    gender: (r.gender as string | null | undefined) ?? null,
    register: String(r.register ?? "spoken"),
    regionNote: (r.regionNote as string | null | undefined) ?? null,
    grammarTag: (r.grammarTag as string | null | undefined) ?? null,
    exampleAr: (r.exampleAr as string | null | undefined) ?? null,
    examplePlain: (r.examplePlain as string | null | undefined) ?? null,
    exampleTr: (r.exampleTr as string | null | undefined) ?? null,
    exampleEn: (r.exampleEn as string | null | undefined) ?? null,
    literalGloss: (r.literalGloss as string | null | undefined) ?? null,
    notes: (r.notes as string | null | undefined) ?? null,
    frequencyRank: Number(r.frequencyRank ?? 1),
    a1Tier: Number(r.a1Tier ?? 1),
    source: String(r.source ?? "speaq"),
    nateqKey: (r.nateqKey as string | null | undefined) ?? null,
  }));
}

function toVerbRows(raw: Array<Record<string, unknown>>): VerbRow[] {
  return raw.map((r) => ({
    id: String(r.id),
    dialectId: String(r.dialectId),
    unitId: (r.unitId as string | null | undefined) ?? null,
    lexemeId: (r.lexemeId as string | null | undefined) ?? null,
    lemmaAr: String(r.lemmaAr ?? ""),
    lemmaPlain: String(r.lemmaPlain ?? r.lemmaAr ?? ""),
    root: (r.root as string | null | undefined) ?? null,
    meaningEn: String(r.meaningEn ?? ""),
    meaningDe: (r.meaningDe as string | null | undefined) ?? null,
    verbClass: String(r.verbClass ?? "regular"),
    conjugations: r.conjugations as VerbRow["conjugations"],
    notes: (r.notes as string | null | undefined) ?? null,
  }));
}

function assertCleanNonArabicExercise(ex: ExerciseItem, trackId: TrackId) {
  expect(FORBIDDEN_EXERCISE_KINDS.has(ex.kind), `${trackId} emitted ${ex.kind}`).toBe(false);
  expect(ex.arabiziLegend, `${trackId} ${ex.kind} leaked arabiziLegend`).toBeUndefined();
  expect(ex.invisibleInkEligible, `${trackId} ${ex.kind} should not enable invisibleInk`).toBe(
    false
  );

  const textFields = [
    ex.promptBadge,
    ex.promptQuestion,
    ex.grammarNote,
    ex.memoryTip,
    ex.hintLevels?.nudge,
    ex.hintLevels?.skeleton,
  ].filter((v): v is string => typeof v === "string" && v.length > 0);

  for (const field of textFields) {
    expect(field, `${trackId} ${ex.kind} leaked Arabic/dialect copy: ${field}`).not.toMatch(
      FORBIDDEN_COPY_RE
    );
  }
}

describe("1. Non-Arabic exercise generation isolation (DE / BG / LT)", () => {
  it.each(NON_ARABIC_TRACKS)(
    "%s supports type_target & dictation and rejects Arabizi kinds",
    (trackId) => {
      expect(isExerciseKindSupported(trackId, "type_target")).toBe(true);
      expect(isExerciseKindSupported(trackId, "dictation")).toBe(true);
      expect(isExerciseKindSupported(trackId, "type_arabizi")).toBe(false);
      expect(isExerciseKindSupported(trackId, "type_arabic")).toBe(false);
      expect(isExerciseKindSupported(trackId, "dictation_arabizi")).toBe(false);
    }
  );

  it.each(NON_ARABIC_TRACKS)(
    "%s generates zero Arabizi/harakat/Algiers leaks across Stage 1-4 and all builders",
    async (trackId) => {
      const pack = getPackForTrack(trackId);
      const bundle = await pack.loadCurriculum(trackId);
      const lexemes = toLexemeRows(bundle.lexemes);
      const verbs = toVerbRows(bundle.verbs);
      expect(lexemes.length).toBeGreaterThanOrEqual(10);
      expect(verbs.length).toBeGreaterThanOrEqual(3);

      const collected: ExerciseItem[] = [];

      // Stages 1..4 across all lexemes and harakat modes
      for (const stageNumber of [1, 2, 3, 4] as const) {
        for (const harakatMode of ["adaptive", "full", "plain"] as const) {
          lexemes.forEach((item, index) => {
            collected.push(
              buildLexemeExercise({
                item,
                pool: lexemes,
                dialectId: trackId,
                stageNumber,
                harakatStage: stageNumber >= 4 ? 3 : 0,
                harakatMode,
                index,
              })
            );
          });
        }
      }

      // Even if a caller forces Arabizi kinds, non-Arabic packs must downgrade cleanly
      for (const forced of ["type_arabizi", "type_arabic", "dictation_arabizi"] as const) {
        const coerced = buildLexemeExercise({
          item: lexemes[0]!,
          pool: lexemes,
          dialectId: trackId,
          stageNumber: 2,
          harakatStage: 0,
          harakatMode: "adaptive",
          forceKind: forced,
          index: 0,
        });
        collected.push(coerced);
        expect(coerced.kind).toBe(forced === "dictation_arabizi" ? "dictation" : "type_target");
      }

      // buildGuidedZeroStage1Sequence
      const seq = buildGuidedZeroStage1Sequence({
        items: lexemes,
        pool: lexemes,
        dialectId: trackId,
        alreadySeenIds: new Set<string>(),
        harakatMode: "adaptive",
        unitNumber: 0,
        waveSize: 5,
      });
      expect(seq.exercises.length).toBeGreaterThan(0);
      collected.push(...seq.exercises);

      // buildTeachCard, buildDictationExercise, buildFreeTranslateExercise, buildAudioFirstExercise
      lexemes.forEach((item, index) => {
        const teach = buildTeachCard({ item, dialectId: trackId, index });
        const dict = buildDictationExercise({ item, dialectId: trackId, index });
        const free = buildFreeTranslateExercise({
          item,
          dialectId: trackId,
          index,
          unitNumber: 4,
        });
        const audio = buildAudioFirstExercise({
          item,
          pool: lexemes,
          dialectId: trackId,
          index,
        });

        expect(dict.kind).toBe("dictation");
        collected.push(teach, dict, free, audio);
      });

      // Emit type_target cleanly for single-word and forced typing
      const typed = buildLexemeExercise({
        item: lexemes[0]!,
        pool: lexemes,
        dialectId: trackId,
        stageNumber: 1,
        harakatStage: 0,
        harakatMode: "adaptive",
        forceKind: "type_target",
        index: 0,
      });
      expect(typed.kind).toBe("type_target");
      collected.push(typed);

      // Verify at least one type_target and dictation exist across the suite
      expect(collected.some((e) => e.kind === "type_target")).toBe(true);
      expect(collected.some((e) => e.kind === "dictation")).toBe(true);

      for (const ex of collected) {
        assertCleanNonArabicExercise(ex, trackId);
      }

      // buildVerbDrillExercise uses human pronounLabels from pack.morphology
      const pronounLabels = pack.morphology?.pronounLabels ?? {};
      const expectedHumanLabels = new Set(Object.values(pronounLabels));
      expect(expectedHumanLabels.size).toBeGreaterThan(0);

      for (const verb of verbs) {
        for (let idx = 0; idx < 6; idx += 1) {
          const drill = buildVerbDrillExercise({
            verb,
            allVerbs: verbs,
            dialectId: trackId,
            index: idx,
            harakatMode: "adaptive",
          });
          if (!drill) continue;
          assertCleanNonArabicExercise(drill, trackId);
          expect(drill.verbMeta?.pronounLabel).toBeDefined();
          expect(expectedHumanLabels.has(drill.verbMeta!.pronounLabel)).toBe(true);
          expect(drill.promptQuestion).not.toMatch(
            /\b(ich|du|er_sie_es|wir|ihr|sie_Sie|az|ti|toy_tya_to|nie|vie|te|as|tu|jis_ji|mes|jus|jie_jos)\b/
          );
          for (const opt of drill.options ?? []) {
            expect(opt.label).not.toMatch(
              /\b(er_sie_es|toy_tya_to|jis_ji|sie_Sie|jie_jos)\b/
            );
          }
        }
      }
    }
  );
});

describe("2. tile_build tokenization & normalization across DE / BG / LT / Shami / Algerian", () => {
  it("tokenizeTiles strips edge punctuation while tokenizeWhitespace preserves sentence punctuation", () => {
    expect(tokenizeWhitespace("Labas rytas!")).toEqual(["Labas", "rytas!"]);
    expect(lithuanianPack.scriptAdapter.tokenizeSentence("Labas rytas!")).toEqual([
      "Labas",
      "rytas!",
    ]);

    expect(tokenizeTiles("Labas rytas!")).toEqual(["Labas", "rytas"]);
    expect(tokenizeTiles("Einen Kaffee, bitte.")).toEqual(["Einen", "Kaffee", "bitte"]);
    expect(tokenizeTiles("„Wie geht's?“")).toEqual(["Wie", "geht's"]);
    expect(tokenizeTiles("Как си?")).toEqual(["Как", "си"]);
    expect(tokenizeTiles("مَرْحَبَا! كِيفَك؟")).toEqual(["مَرْحَبَا", "كِيفَك"]);
  });

  it.each([
    {
      pack: germanPack,
      sentence: "Einen Kaffee, bitte!",
      joinedTiles: ["einen", "kaffee", "bitte"].join(" "),
      umlautInput: "Tschüss, bis später!",
      umlautJoined: ["tschüss", "bis", "später"].join(" "),
    },
    {
      pack: bulgarianPack,
      sentence: "Добре\u0301 съм, благодаря!",
      joinedTiles: ["добре", "съм", "благодаря"].join(" "),
      umlautInput: "Как сте?",
      umlautJoined: ["как", "сте"].join(" "),
    },
    {
      pack: lithuanianPack,
      sentence: "Ačiū, labai!",
      joinedTiles: ["ačiū", "labai"].join(" "),
      umlautInput: "Galima kavos?",
      umlautJoined: ["galima", "kavos"].join(" "),
    },
  ])(
    "$pack.id normalizeForComparison matches joined LTR tiles case-insensitively with diacritics & punctuation",
    ({ pack, sentence, joinedTiles, umlautInput, umlautJoined }) => {
      const tiles = pack.scriptAdapter.tokenizeTiles!(sentence);
      expect(tiles.every((t) => !/[.,!?;:"'„“”«»—–؟،]/.test(t))).toBe(true);
      expect(pack.scriptAdapter.normalizeForComparison(tiles.join(" "))).toBe(
        pack.scriptAdapter.normalizeForComparison(joinedTiles)
      );
      expect(pack.scriptAdapter.normalizeForComparison(umlautInput)).toBe(
        pack.scriptAdapter.normalizeForComparison(umlautJoined)
      );
    }
  );

  it.each([...NON_ARABIC_TRACKS, ...ARABIC_TRACKS] as const)(
    "%s tile_build emits punctuation-stripped tiles whose joined form matches expectedArabic",
    async (trackId) => {
      const pack = getPackForTrack(trackId);
      const bundle = await pack.loadCurriculum(trackId);
      const lexemes = toLexemeRows(bundle.lexemes);
      const multiWord = lexemes.find(
        (l) => (pack.scriptAdapter.tokenizeTiles?.(l.arabicVoweled).length ?? 0) >= 2
      );
      expect(multiWord).toBeDefined();

      const ex = buildLexemeExercise({
        item: multiWord!,
        pool: lexemes,
        dialectId: trackId,
        stageNumber: 2,
        harakatStage: 0,
        harakatMode: "full",
        forceKind: "tile_build",
        index: 0,
      });

      expect(ex.kind).toBe("tile_build");
      expect(ex.expectedTileOrder?.length).toBeGreaterThanOrEqual(2);
      expect(
        pack.scriptAdapter.normalizeForComparison(ex.expectedTileOrder!.join(" "))
      ).toBe(pack.scriptAdapter.normalizeForComparison(ex.expectedArabic));
    }
  );
});

describe("3. Sibling dialect & stage label isolation", () => {
  it("resolves sibling tracks only within the same LanguagePack", () => {
    expect(getSiblingTrack("algerian")?.id).toBe("shami");
    expect(getSiblingTrack("shami")?.id).toBe("algerian");
    for (const trackId of NON_ARABIC_TRACKS) {
      expect(getSiblingTrack(trackId)).toBeNull();
    }
  });

  it("removes harakat wording from Stage 4 labels on DE/BG/LT while keeping it for Arabic", () => {
    for (const pack of [germanPack, bulgarianPack, lithuanianPack]) {
      const label = getStageLabel(4, pack.features);
      expect(label.short).not.toMatch(/harakat/i);
      expect(label.name).not.toMatch(/harakat/i);
      expect(label.focus).not.toMatch(/harakat/i);
    }

    const arabicStage4 = getStageLabel(4, arabicPack.features);
    expect(arabicStage4).toEqual(STAGE_LABELS[4]);
    expect(arabicStage4.focus).toMatch(/harakat/i);
  });
});

describe("4. AI prompt isolation (gemini.ts)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGenerateContent.mockResolvedValue({
      text: JSON.stringify({
        arabic: "Hallo",
        arabicPlain: "Hallo",
        translit: "hallo",
        english: "Hello",
        feedback: { naturalnessScore: 90 },
      }),
      usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 10 },
    });
  });

  it.each(NON_ARABIC_TRACKS)(
    "%s live boss, persona, judge, and roleplay prompts contain zero Fusha/harakat/Arabizi/Algiers leaks",
    async (trackId) => {
      const meta = getTrackMeta(trackId);

      for (const registerMode of ["street", "polite", "natural"] as const) {
        const livePrompt = buildLiveBossSystemPrompt({
          dialectId: trackId,
          unitTitle: "Unit 00",
          unitGoal: "First contact",
          knownWords: ["Hallo"],
          activeErrorTags: ["word_order"],
          scenarioContext: meta.prompts.chatSettingContext ?? "Ordering coffee",
          registerMode,
          pace: "slow",
        });
        expect(livePrompt).toContain(meta.shortName);
        expect(livePrompt).not.toMatch(FORBIDDEN_AI_PROMPT_RE);
      }

      const persona = dialectPersonaPrompt(trackId);
      const judge = meta.prompts.judgeCriteria("hello");
      const staticPrompts = [
        persona,
        meta.prompts.displayLabel,
        meta.prompts.liveLabel,
        meta.prompts.debriefPromptFraming,
        meta.prompts.debriefScoringRules,
        meta.prompts.chatSettingContext ?? "",
        judge.instructions,
        ...Object.values(judge.criteria),
      ];
      for (const text of staticPrompts) {
        expect(text).not.toMatch(FORBIDDEN_AI_PROMPT_RE);
      }

      await generateRoleplayTurn({
        userId: "test-user",
        dialectId: trackId,
        scenarioContext: meta.prompts.chatSettingContext ?? "Ordering coffee",
        history: [],
        userMessage: "Hello",
        apiKey: "test-byok-key",
        keySource: "byok",
      });

      expect(mockGenerateContent).toHaveBeenCalledTimes(1);
      const callArg = mockGenerateContent.mock.calls[0]?.[0] as {
        contents: string;
        config: { systemInstruction: string };
      };
      expect(callArg.contents).toContain(meta.shortName);
      expect(callArg.contents).not.toMatch(FORBIDDEN_AI_PROMPT_RE);
      expect(callArg.config.systemInstruction).not.toMatch(FORBIDDEN_AI_PROMPT_RE);
    }
  );

  it.each(ARABIC_TRACKS)(
    "%s preserves dialect/Fusha framing in live boss, persona, and roleplay prompts",
    async (trackId) => {
      const livePrompt = buildLiveBossSystemPrompt({
        dialectId: trackId,
        scenarioContext: "Neighborhood café",
        registerMode: "street",
        pace: "natural",
      });
      expect(livePrompt).toMatch(/Fusha/i);
      expect(dialectPersonaPrompt(trackId)).toMatch(/harakat/i);

      await generateRoleplayTurn({
        userId: "test-user",
        dialectId: trackId,
        scenarioContext: "Neighborhood café",
        history: [],
        userMessage: "mar7aba",
        apiKey: "test-byok-key",
        keySource: "byok",
      });

      const callArg = mockGenerateContent.mock.calls[0]?.[0] as {
        contents: string;
        config: { systemInstruction: string };
      };
      expect(callArg.contents).toMatch(/spoken dialect/i);
      expect(callArg.config.systemInstruction).toMatch(/harakat/i);
      expect(callArg.config.systemInstruction).toMatch(/Fusha/i);
    }
  );
});

describe("5. Arabic regression checks (Shami & Algerian Darja)", () => {
  it.each(ARABIC_TRACKS)(
    "%s preserves type_arabizi, dictation_arabizi, arabiziLegend, harakat fading, and dialect contrast",
    async (trackId) => {
      const pack = getPackForTrack(trackId);
      expect(isExerciseKindSupported(trackId, "type_arabizi")).toBe(true);
      expect(isExerciseKindSupported(trackId, "dictation_arabizi")).toBe(true);
      expect(isExerciseKindSupported(trackId, "contrast_pick")).toBe(true);
      expect(isExerciseKindSupported(trackId, "register_swap")).toBe(true);

      const bundle = await pack.loadCurriculum(trackId);
      const lexemes = toLexemeRows(bundle.lexemes);
      const legendCandidate = lexemes.find((l) => /[2356789]/.test(l.translit[0] ?? ""));
      expect(legendCandidate).toBeDefined();

      const arabiziEx = buildLexemeExercise({
        item: legendCandidate!,
        pool: lexemes,
        dialectId: trackId,
        stageNumber: 1,
        harakatStage: 0,
        harakatMode: "full",
        forceKind: "type_arabizi",
        index: 0,
      });
      expect(arabiziEx.kind).toBe("type_arabizi");
      expect(arabiziEx.arabiziLegend?.length).toBeGreaterThan(0);

      const dictationEx = buildDictationExercise({
        item: legendCandidate!,
        dialectId: trackId,
        index: 0,
      });
      expect(dictationEx.kind).toBe("dictation_arabizi");

      // Harakat fading: Stage 4 / plain mode strips vowel diacritics from promptArabic
      const fadedEx = buildLexemeExercise({
        item: legendCandidate!,
        pool: lexemes,
        dialectId: trackId,
        stageNumber: 4,
        harakatStage: 3,
        harakatMode: "plain",
        forceKind: "meaning_choice",
        index: 0,
      });
      expect(fadedEx.kind).toBe("meaning_choice");
      expect(fadedEx.skill).toBe("reading_plain");
      expect(fadedEx.promptArabic).toBe(legendCandidate!.arabicPlain);
      expect(fadedEx.promptArabicFull).toBe(legendCandidate!.arabicVoweled);
    }
  );
});

describe("6. Route contract & lexeme inspect probes (DE / BG / LT)", () => {
  it.each(NON_ARABIC_TRACKS)(
    "/api/session/start rejects Arabic-only and unknown modes with 400 for %s",
    async (trackId) => {
      for (const mode of [
        "reading_plain",
        "ear_pairs",
        "nateq_drill",
        "morphology",
        "contrast",
        "morph_focus",
        "clitic_drill",
        "contrast_drill",
      ]) {
        const res = await startSession(
          new Request("http://localhost/api/session/start", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mode, dialectId: trackId }),
          })
        );
        expect(res.status, `${trackId} ${mode} should return 400`).toBe(400);
      }
    }
  );

  it("/api/session/answer accepts type_target and dictation and grades tile_build accurately on DE/BG/LT", async () => {
    const cases = [
      {
        dialectId: "german",
        exerciseKind: "type_target",
        userInput: "Tschuess",
        expectedArabic: "Tschüss",
        expectedPlain: "Tschüss",
        expectedTranslit: ["tschüss", "tschuess"],
        expectedEn: "bye",
        wantCorrect: true,
      },
      {
        dialectId: "german",
        exerciseKind: "dictation",
        userInput: "einen kaffee bitte",
        expectedArabic: "Einen Kaffee, bitte",
        expectedPlain: "Einen Kaffee, bitte",
        expectedTranslit: ["einen kaffee, bitte"],
        expectedEn: "one coffee, please",
        wantCorrect: true,
      },
      {
        dialectId: "german",
        exerciseKind: "tile_build",
        userInput: "Einen Kaffee bitte",
        expectedArabic: "Einen Kaffee, bitte",
        expectedPlain: "Einen Kaffee, bitte",
        expectedTranslit: ["einen kaffee, bitte"],
        expectedEn: "one coffee, please",
        wantCorrect: true,
      },
      {
        dialectId: "german",
        exerciseKind: "tile_build",
        userInput: "bitte Kaffee Einen",
        expectedArabic: "Einen Kaffee, bitte",
        expectedPlain: "Einen Kaffee, bitte",
        expectedTranslit: ["einen kaffee, bitte"],
        expectedEn: "one coffee, please",
        wantCorrect: false,
      },
      {
        dialectId: "bulgarian",
        exerciseKind: "type_target",
        userInput: "добре съм",
        expectedArabic: "Добре\u0301 съм",
        expectedPlain: "Добре съм",
        expectedTranslit: ["dobre sam"],
        expectedEn: "I'm good",
        wantCorrect: true,
      },
      {
        dialectId: "bulgarian",
        exerciseKind: "dictation",
        userInput: "dobre sam",
        expectedArabic: "Добре съм",
        expectedPlain: "Добре съм",
        expectedTranslit: ["dobre sam"],
        expectedEn: "I'm good",
        wantCorrect: true,
      },
      {
        dialectId: "bulgarian",
        exerciseKind: "tile_build",
        userInput: "Едно кафе моля",
        expectedArabic: "Едно кафе, моля",
        expectedPlain: "Едно кафе, моля",
        expectedTranslit: ["edno kafe, molya"],
        expectedEn: "one coffee, please",
        wantCorrect: true,
      },
      {
        dialectId: "bulgarian",
        exerciseKind: "tile_build",
        userInput: "моля кафе Едно",
        expectedArabic: "Едно кафе, моля",
        expectedPlain: "Едно кафе, моля",
        expectedTranslit: ["edno kafe, molya"],
        expectedEn: "one coffee, please",
        wantCorrect: false,
      },
      {
        dialectId: "lithuanian",
        exerciseKind: "type_target",
        userInput: "aciu",
        expectedArabic: "Ačiū",
        expectedPlain: "Ačiū",
        expectedTranslit: ["ačiū"],
        expectedEn: "thank you",
        wantCorrect: true,
      },
      {
        dialectId: "lithuanian",
        exerciseKind: "tile_build",
        userInput: "galima kavos",
        expectedArabic: "Galima kavos?",
        expectedPlain: "Galima kavos?",
        expectedTranslit: ["galima kavos"],
        expectedEn: "can I have a coffee?",
        wantCorrect: true,
      },
      {
        dialectId: "lithuanian",
        exerciseKind: "tile_build",
        userInput: "kavos galima",
        expectedArabic: "Galima kavos?",
        expectedPlain: "Galima kavos?",
        expectedTranslit: ["galima kavos"],
        expectedEn: "can I have a coffee?",
        wantCorrect: false,
      },
    ];

    for (const c of cases) {
      const res = await submitSessionAnswer(
        new Request("http://localhost/api/session/answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dialectId: c.dialectId,
            lexemeId: "test-lex-1",
            exerciseKind: c.exerciseKind,
            skill: "production",
            userInput: c.userInput,
            expectedArabic: c.expectedArabic,
            expectedPlain: c.expectedPlain,
            expectedTranslit: c.expectedTranslit,
            expectedEn: c.expectedEn,
            usedHint: false,
            responseMs: 2500,
            allowAiJudge: false,
          }),
        })
      );
      expect(res.status, `${c.dialectId} ${c.exerciseKind}`).toBe(200);
      const data = await res.json();
      expect(data.wasCorrect, `${c.dialectId} ${c.exerciseKind} "${c.userInput}"`).toBe(
        c.wantCorrect
      );
      if (!c.wantCorrect && c.exerciseKind === "tile_build") {
        expect(data.diagnosis?.tag).toBe("word_order");
      }
    }
  });

  it("/api/lexemes/inspect handles mixed-case German nouns, Bulgarian Cyrillic, Lithuanian inflections, and returns no contrasts", async () => {
    const resUpper = await inspectLexeme(
      new Request("http://localhost/api/lexemes/inspect?q=Kaffee&dialect=german")
    );
    const resLower = await inspectLexeme(
      new Request("http://localhost/api/lexemes/inspect?q=kaffee&dialect=german")
    );
    const dUpper = await resUpper.json();
    const dLower = await resLower.json();
    expect(dUpper.primary?.id).toBe("de-l009");
    expect(dLower.primary?.id).toBe("de-l009");
    expect(dUpper.contrasts).toEqual([]);

    const resBg = await inspectLexeme(
      new Request(
        `http://localhost/api/lexemes/inspect?q=${encodeURIComponent("Добре\u0301")}&dialect=bulgarian`
      )
    );
    const dBg = await resBg.json();
    expect(dBg.primary?.id).toBe("bg-l005");
    expect(dBg.contrasts).toEqual([]);

    const resLt = await inspectLexeme(
      new Request(
        `http://localhost/api/lexemes/inspect?q=${encodeURIComponent("kavos?")}&dialect=lithuanian`
      )
    );
    const dLt = await resLt.json();
    expect(dLt.primary?.id).toBe("lt-l012");
    expect(dLt.contrasts).toEqual([]);
  });

  it("/api/lexemes/inspect resolves German apostrophe contractions stripped by ClickableArabic (gehts / Gibts / Machs)", async () => {
    // ClickableArabic strips internal apostrophes (`geht's` -> `gehts`), so inspect must still match `Wie geht's?`
    const pairs: Array<[string, string]> = [
      ["gehts", "de-l002"],
      ["Gibts", "de-l016"],
      ["Machs", "de-l014"],
    ];
    for (const [query, expectedId] of pairs) {
      const res = await inspectLexeme(
        new Request(`http://localhost/api/lexemes/inspect?q=${encodeURIComponent(query)}&dialect=german`)
      );
      const data = await res.json();
      expect(data.primary?.id, `inspect("${query}") should match ${expectedId}`).toBe(expectedId);
    }
  });
});
