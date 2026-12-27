import type { DialectId } from "@/db/schema";
import { genericAllowedVerbTensesForUnit } from "@/lib/languages/defaults";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import {
  getMinimalPairsForDialect,
  pickMinimalPairForError,
  type MinimalPairItem,
} from "@/lib/arabic/minimal-pairs";
import {
  getCliticTemplatesForDialect,
  type CliticSurgeryTemplate,
} from "@/lib/arabic/morphology-engine";
import {
  applyHarakatStage,
  buildProgressiveHints,
  buildTokens,
  generateTokenSolutions,
  getArabiziLegend,
  stripArabicDiacritics,
  tokenizeArabicSentence,
} from "@/lib/arabic/translit";
import type {
  ExerciseItem,
  ExerciseKind,
  ExerciseOption,
  LexemeRow,
  MorphologyRow,
  VerbRow,
} from "./types";

export interface ScenarioRow {
  id: string;
  dialectId: string;
  unitId: string | null;
  title: string;
  setting: string;
  turns: Array<{
    id: string;
    speaker: "npc" | "user";
    speakerName: string;
    ar: string;
    plain: string;
    tr: string;
    en: string;
    hint?: string;
    choices?: Array<{
      id: string;
      ar: string;
      plain: string;
      tr: string;
      en: string;
      isBest: boolean;
      feedback: string;
    }>;
  }>;
}

export interface ContrastPairRow {
  id: string;
  concept: string;
  category: string;
  shamiAr: string;
  shamiPlain: string;
  shamiTr: string;
  algerianAr: string;
  algerianPlain: string;
  algerianTr: string;
  english: string;
  trapNote: string;
}

export { getMinimalPairsForDialect, pickMinimalPairForError, getCliticTemplatesForDialect };

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function pickDistractors<T extends { id: string }>(
  pool: T[],
  excludeId: string,
  count: number,
  filterFn?: (item: T) => boolean,
  dedupeKeyFn?: (item: T) => string | string[],
  excludeKeys?: Set<string>
): T[] {
  const seenIds = new Set<string>([excludeId]);
  const seenKeys = new Set<string>(excludeKeys ?? []);
  const toKeys = (item: T): string[] => {
    if (!dedupeKeyFn) return [];
    const raw = dedupeKeyFn(item);
    return (Array.isArray(raw) ? raw : [raw])
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
  };
  const pickFrom = (items: T[], target: T[]) => {
    for (const item of shuffle(items)) {
      if (target.length >= count) break;
      if (seenIds.has(item.id)) continue;
      const keys = toKeys(item);
      if (keys.some((k) => seenKeys.has(k))) continue;
      seenIds.add(item.id);
      for (const k of keys) seenKeys.add(k);
      target.push(item);
    }
  };

  const picked: T[] = [];
  pickFrom(
    pool.filter((item) => !filterFn || filterFn(item)),
    picked
  );
  if (picked.length < count) {
    pickFrom(pool, picked);
  }
  return picked;
}

const CLITIC_ROLE_RANK: Record<
  "neg_open" | "prefix" | "stem" | "object" | "indirect" | "neg_close",
  number
> = {
  neg_open: 0,
  prefix: 1,
  stem: 2,
  object: 3,
  indirect: 4,
  neg_close: 5,
};

function lexemeDedupeKeys(item: LexemeRow): string[] {
  return [
    `en:${item.translationEn.trim().toLowerCase()}`,
    `ar:${stripArabicDiacritics(item.arabicPlain).trim().toLowerCase()}`,
  ];
}

const PRONOUN_LABELS: Record<string, string> = {
  ana: "I (أنا)",
  enta: "you m. (إنت / نت)",
  enti: "you f. (إنتي / نتي)",
  huwwe: "he (هو)",
  hiyye: "she (هي)",
  ehna: "we (نحن / حنا)",
  entu: "you pl. (إنتو / نتوما)",
  hunne: "they (هن / هوما)",
};

const TENSE_LABELS: Record<string, string> = {
  present: "Present",
  past: "Past",
  negatedPresent: "Negated Present",
  negatedPast: "Negated Past",
  imperative: "Command",
  participle: "Active Participle",
};

const MORPH_RULE_INTROS: Record<
  string,
  { title: string; summary: string; shamiEx: [string, string]; algEx: [string, string] }
> = {
  suffix_snap: {
    title: "Suffix Snapping",
    summary: "Arabic glues pronoun endings directly onto nouns, prepositions, and pseudo-verbs (read right to left).",
    shamiEx: ["بِدّ + ـَك = بِدَّك", "bidd + ak = you (m) want"],
    algEx: ["عَنْد + ـِي = عَنْدِي", "3and + i = I have"],
  },
  negation_wrap: {
    title: "Spoken Negation",
    summary: "Shami negates verbs with plain مَا and nouns with مِش. Darja wraps verbs with مَا ... ش (like French ne ... pas).",
    shamiEx: ["مَا بِعْرِف", "ma ba3rif = I don't know"],
    algEx: ["مَا نَعْرَفْش", "ma na3refch = I don't know"],
  },
  prefix_conjugate: {
    title: "Present-Tense Prefix",
    summary: "Snap the subject prefix onto the front (right side) of the verb stem.",
    shamiEx: ["بـ + حِبّ = بِحِبّ", "b + 7ibb = I love"],
    algEx: ["نـ + حَبّ = نَحَبّ", "n + 7abb = I love"],
  },
  root_family: {
    title: "3-Letter Root Family",
    summary: "Most Arabic words share a 3-consonant skeleton. Slot vowels and prefixes around it to build related meanings.",
    shamiEx: ["ك-ت-ب → مَكْتَب / كِتَاب", "k-t-b = write / office / book"],
    algEx: ["خ-د-م → خْدْمَة / خَدَّام", "kh-d-m = work / worker"],
  },
};

/**
 * Unit-gated verb tense progression spanning Units 0..23:
 * Delegates to the active LanguagePack's `morphology.allowedVerbTensesForUnit`
 * hook, falling back to the generic progression when omitted.
 */
export function allowedVerbTensesForUnit(
  unitNumber: number,
  trackId?: string | null
): Array<"present" | "past" | "negatedPresent" | "negatedPast" | "imperative" | "participle"> {
  const pack = getPackForTrack(trackId);
  return pack.morphology?.allowedVerbTensesForUnit(unitNumber) ?? genericAllowedVerbTensesForUnit(unitNumber);
}

function makeDisplayArabic(
  item: LexemeRow,
  harakatStage: number,
  harakatMode: "adaptive" | "full" | "plain"
) {
  return applyHarakatStage(item.arabicVoweled, item.arabicPlain, harakatStage, harakatMode);
}

function makeHintMeta(arabicVoweled: string, translit: string | undefined, dialectId: TrackId) {
  if (!translit) return {};
  const arDialect: DialectId = dialectId === "shami" ? "shami" : "algerian";
  const legend = getArabiziLegend(arabicVoweled, translit);
  return {
    arabiziLegend: legend.length > 0 ? legend : undefined,
    hintLevels: buildProgressiveHints({ arabicVoweled, translit, dialectId: arDialect }),
  };
}

/**
 * Feature-gates pack-specific exercise kinds so future LTR/minimal packs never
 * schedule unsupported drills while Arabic packs remain unchanged.
 */
export function isExerciseKindSupported(
  trackId: string | null | undefined,
  kind: ExerciseKind
): boolean {
  const { features } = getPackForTrack(trackId);
  switch (kind) {
    case "minimal_pair_snipe":
      return features.hasMinimalPairs;
    case "clitic_surgery":
      return features.hasCliticSurgery;
    case "morphology_snap":
      return features.hasMorphologyLab;
    case "type_arabizi":
    case "dictation_arabizi":
      return features.hasArabizi;
    case "contrast_pick":
    case "register_swap":
      return features.hasDialectContrast;
    case "verb_drill":
      return features.hasVerbLab;
    default:
      return true;
  }
}

/**
 * Generates dynamic, non-repeating interactive exercises from DB lexemes.
 * Strict invariants:
 *  - Distractors come ONLY from the caller-provided known/session `pool`.
 *  - Cloze blanks ONLY an exact matching word (never arbitrary word 0 or midpoint),
 *    sets expected translit/en to the blanked word, and provides `promptArabicFull`.
 *  - No raw POS tag spoilers on `meaning_choice` options.
 */
export function buildLexemeExercise(params: {
  item: LexemeRow;
  pool: LexemeRow[];
  dialectId: TrackId;
  stageNumber?: number;
  harakatStage: number;
  harakatMode: "adaptive" | "full" | "plain";
  forceKind?: ExerciseKind;
  index: number;
}): ExerciseItem {
  const { item, pool, dialectId, stageNumber = 1, harakatStage, harakatMode, index } = params;
  const effectiveStage = stageNumber >= 4 ? Math.max(2, harakatStage) : harakatStage;
  const displayAr = makeDisplayArabic(item, effectiveStage, harakatMode);
  const words = tokenizeArabicSentence(item.arabicVoweled);
  const exampleWords = item.exampleAr ? tokenizeArabicSentence(item.exampleAr) : [];
  const itemPlainClean = stripArabicDiacritics(item.arabicPlain).trim();
  const canExactCloze =
    Boolean(item.exampleAr) &&
    words.length === 1 &&
    exampleWords.length >= 3 &&
    exampleWords.some((w) => stripArabicDiacritics(w) === itemPlainClean);

  const pack = getPackForTrack(dialectId);
  let kind: ExerciseKind;
  if (params.forceKind) {
    kind = params.forceKind;
    // Never force a broken cloze when the single target word isn't in exampleAr
    if (kind === "cloze" && !canExactCloze) {
      kind = words.length >= 2 && words.length <= 8 ? "tile_build" : pack.features.hasArabizi ? "type_arabizi" : "meaning_choice";
    }
  } else if (stageNumber <= 1) {
    const roll = index % 4;
    if (roll === 0) kind = "meaning_choice";
    else if (roll === 1) kind = "arabic_choice";
    else if (roll === 2 && words.length >= 2 && words.length <= 7) kind = "tile_build";
    else kind = pack.features.hasArabizi ? "type_arabizi" : "meaning_choice";
  } else if (stageNumber === 2) {
    const roll = index % 5;
    if (roll === 0) kind = "arabic_choice";
    else if (roll === 1) kind = pack.features.hasArabizi ? "type_arabizi" : "arabic_choice";
    else if (roll === 2 && words.length >= 2 && words.length <= 7) kind = "tile_build";
    else if (roll === 3 && canExactCloze) kind = "cloze";
    else kind = "meaning_choice";
  } else if (stageNumber === 3) {
    const roll = index % 5;
    if (roll === 0 && canExactCloze) kind = "cloze";
    else if (roll === 1) kind = pack.features.hasArabizi ? "type_arabizi" : "meaning_choice";
    else if (roll === 2 && words.length >= 2 && words.length <= 8) kind = "tile_build";
    else if (roll === 3) kind = "type_arabic";
    else kind = "arabic_choice";
  } else {
    const roll = index % 4;
    if (roll === 0) kind = pack.features.hasArabizi ? "type_arabizi" : "type_arabic";
    else if (roll === 1 && words.length >= 2 && words.length <= 8) kind = "tile_build";
    else if (roll === 2 && canExactCloze) kind = "cloze";
    else kind = "meaning_choice";
  }

  const baseId = `${item.id}:${kind}:${index}:${Date.now().toString(36).slice(-4)}`;
  const hintMeta = makeHintMeta(item.arabicVoweled, item.translit[0], dialectId);

  if (kind === "meaning_choice") {
    const distractors = pickDistractors(
      pool,
      item.id,
      3,
      (c) => c.pos === item.pos,
      lexemeDedupeKeys,
      new Set(lexemeDedupeKeys(item))
    );
    const options: ExerciseOption[] = shuffle([item, ...distractors]).map((c, optIdx) => ({
      id: `${baseId}:opt:${optIdx}:${c.id}`,
      label: c.translationEn,
      isCorrect: c.id === item.id,
    }));
    return {
      id: baseId,
      kind,
      skill: effectiveStage >= 2 || harakatMode === "plain" ? "reading_plain" : "recognition",
      dialectId,
      lexemeId: item.id,
      promptBadge: effectiveStage >= 2 || harakatMode === "plain" ? "Plain Reading" : "Meaning",
      promptQuestion: "What does this mean in spoken speech?",
      promptArabic: displayAr,
      promptArabicPlain: item.arabicPlain,
      promptArabicFull: item.arabicVoweled,
      promptTranslit: item.translit[0],
      grammarNote: item.notes ?? undefined,
      literalGloss: item.literalGloss ?? null,
      harakatStage: effectiveStage,
      expectedArabic: item.arabicVoweled,
      expectedPlain: item.arabicPlain,
      expectedTranslit: item.translit,
      expectedEn: item.translationEn,
      options,
      ...hintMeta,
      invisibleInkEligible: true,
      source: (item.source as ExerciseItem["source"]) ?? "speaq",
      regionNote: item.regionNote,
      exampleAr: item.exampleAr,
      exampleTr: item.exampleTr,
      exampleEn: item.exampleEn,
    };
  }

  if (kind === "arabic_choice") {
    const distractors = pickDistractors(
      pool,
      item.id,
      3,
      (c) => c.kind === item.kind,
      lexemeDedupeKeys,
      new Set(lexemeDedupeKeys(item))
    );
    const options: ExerciseOption[] = shuffle([item, ...distractors]).map((c, optIdx) => ({
      id: `${baseId}:opt:${optIdx}:${c.id}`,
      label: c.translationEn,
      arabic: makeDisplayArabic(c, effectiveStage, harakatMode),
      arabicPlain: c.arabicPlain,
      isCorrect: c.id === item.id,
    }));
    return {
      id: baseId,
      kind,
      skill: "production",
      dialectId,
      lexemeId: item.id,
      promptBadge: `Pick ${getTrackMeta(dialectId).shortName}`,
      promptQuestion: `Which one means "${item.translationEn}"?`,
      promptEn: item.translationEn,
      grammarNote: item.notes ?? undefined,
      literalGloss: item.literalGloss ?? null,
      harakatStage: effectiveStage,
      expectedArabic: item.arabicVoweled,
      expectedPlain: item.arabicPlain,
      expectedTranslit: item.translit,
      expectedEn: item.translationEn,
      options,
      ...hintMeta,
      invisibleInkEligible: false,
      source: (item.source as ExerciseItem["source"]) ?? "speaq",
      regionNote: item.regionNote,
      exampleAr: item.exampleAr,
      exampleTr: item.exampleTr,
      exampleEn: item.exampleEn,
    };
  }

  if (kind === "tile_build" && words.length >= 2) {
    const expectedOrder = words.map((w) =>
      applyHarakatStage(w, stripArabicDiacritics(w), effectiveStage, harakatMode)
    );
    const seenTilePlain = new Set(expectedOrder.map((w) => stripArabicDiacritics(w).trim().toLowerCase()));
    const distractorWords: string[] = [];
    for (const cand of shuffle(pool)) {
      if (distractorWords.length >= 3) break;
      if (cand.id === item.id) continue;
      if (tokenizeArabicSentence(cand.arabicVoweled).length !== 1) continue;
      const disp = makeDisplayArabic(cand, effectiveStage, harakatMode);
      const plainKey = stripArabicDiacritics(cand.arabicPlain).trim().toLowerCase();
      if (!plainKey || seenTilePlain.has(plainKey)) continue;
      seenTilePlain.add(plainKey);
      distractorWords.push(disp);
    }

    const tiles = shuffle([
      ...expectedOrder.map((text, idx) => ({ id: `t-${idx}`, text, isDistractor: false })),
      ...distractorWords.map((text, idx) => ({ id: `d-${idx}`, text, isDistractor: true })),
    ]);

    return {
      id: baseId,
      kind: "tile_build",
      skill: "production",
      dialectId,
      lexemeId: item.id,
      promptBadge: "Build Phrase",
      promptQuestion: `Build this in ${getTrackMeta(dialectId).shortName} (${getPackForTrack(dialectId).dir === "rtl" ? "right to left" : "left to right"}):`,
      promptEn: item.translationEn,
      promptArabicFull: item.arabicVoweled,
      grammarNote: item.notes ?? undefined,
      literalGloss: item.literalGloss ?? null,
      harakatStage: effectiveStage,
      expectedArabic: item.arabicVoweled,
      expectedPlain: item.arabicPlain,
      expectedTranslit: item.translit,
      expectedEn: item.translationEn,
      tiles,
      expectedTileOrder: expectedOrder,
      ...hintMeta,
      invisibleInkEligible: false,
      source: (item.source as ExerciseItem["source"]) ?? "speaq",
      regionNote: item.regionNote,
      exampleAr: item.exampleAr,
      exampleTr: item.exampleTr,
      exampleEn: item.exampleEn,
    };
  }

  if (kind === "cloze" && canExactCloze && item.exampleAr) {
    const blankIdx = exampleWords.findIndex((w) => stripArabicDiacritics(w) === itemPlainClean);
    const blankWordFull = exampleWords[blankIdx]!;
    const blankDisplay = applyHarakatStage(
      blankWordFull,
      stripArabicDiacritics(blankWordFull),
      effectiveStage,
      harakatMode
    );
    const before = exampleWords
      .slice(0, blankIdx)
      .map((w) => applyHarakatStage(w, stripArabicDiacritics(w), effectiveStage, harakatMode))
      .join(" ");
    const after = exampleWords
      .slice(blankIdx + 1)
      .map((w) => applyHarakatStage(w, stripArabicDiacritics(w), effectiveStage, harakatMode))
      .join(" ");

    const blankPlain = stripArabicDiacritics(blankWordFull);
    const arDialect: DialectId = dialectId === "shami" ? "shami" : "algerian";
    const blankTrFallback =
      item.translit[0] ?? generateTokenSolutions(buildTokens(blankWordFull, {}, arDialect), 1)[0] ?? "";
    const distractors = pickDistractors(
      pool,
      item.id,
      3,
      (c) => c.pos === item.pos && tokenizeArabicSentence(c.arabicVoweled).length === 1,
      lexemeDedupeKeys,
      new Set([
        `ar:${blankPlain.toLowerCase()}`,
        ...lexemeDedupeKeys(item),
      ])
    ).map((c, optIdx) => ({
      id: `${baseId}:opt:d:${optIdx}:${c.id}`,
      label: c.translationEn,
      arabic: makeDisplayArabic(c, effectiveStage, harakatMode),
      arabicPlain: c.arabicPlain,
      isCorrect: false,
    }));

    const options: ExerciseOption[] = shuffle([
      {
        id: `${baseId}:opt:correct:${item.id}`,
        label: item.translationEn,
        arabic: blankDisplay,
        arabicPlain: blankPlain,
        isCorrect: true,
      },
      ...distractors,
    ]);

    return {
      id: baseId,
      kind: "cloze",
      skill: effectiveStage >= 2 ? "reading_plain" : "recognition",
      dialectId,
      lexemeId: item.id,
      promptBadge: "Fill the Gap",
      promptQuestion: item.exampleEn ?? item.translationEn,
      promptEn: item.exampleEn ?? item.translationEn,
      promptArabicFull: item.exampleAr,
      sentenceParts: { before, blank: blankDisplay, after },
      grammarNote: item.notes ?? undefined,
      harakatStage: effectiveStage,
      expectedArabic: blankWordFull,
      expectedPlain: blankPlain,
      expectedTranslit: [blankTrFallback],
      expectedEn: item.translationEn,
      options,
      ...makeHintMeta(blankWordFull, blankTrFallback, dialectId),
      invisibleInkEligible: false,
      source: (item.source as ExerciseItem["source"]) ?? "speaq",
      regionNote: item.regionNote,
      exampleAr: item.exampleAr,
      exampleTr: item.exampleTr,
      exampleEn: item.exampleEn,
    };
  }

  if (kind === "type_arabic") {
    return {
      id: baseId,
      kind: "type_arabic",
      skill: "production",
      dialectId,
      lexemeId: item.id,
      promptBadge: "Type Arabic",
      promptQuestion: "Type this in Arabic (harakat optional):",
      promptEn: item.translationEn,
      promptArabicFull: item.arabicVoweled,
      promptTranslit: item.translit[0],
      grammarNote: item.notes ?? undefined,
      literalGloss: item.literalGloss ?? null,
      harakatStage: effectiveStage,
      expectedArabic: item.arabicVoweled,
      expectedPlain: item.arabicPlain,
      expectedTranslit: item.translit,
      expectedEn: item.translationEn,
      ...hintMeta,
      invisibleInkEligible: false,
      source: (item.source as ExerciseItem["source"]) ?? "speaq",
      regionNote: item.regionNote,
      exampleAr: item.exampleAr,
      exampleTr: item.exampleTr,
      exampleEn: item.exampleEn,
    };
  }

  return {
    id: baseId,
    kind: "type_arabizi",
    skill: effectiveStage >= 2 || harakatMode === "plain" ? "reading_plain" : "production",
    dialectId,
    lexemeId: item.id,
    promptBadge: effectiveStage >= 2 || harakatMode === "plain" ? "Plain Read" : "Type Sound",
    promptQuestion: "Type how it sounds in Arabizi (press ? for a nudge):",
    promptArabic: displayAr,
    promptArabicPlain: item.arabicPlain,
    promptArabicFull: item.arabicVoweled,
    promptTranslit: item.translit[0],
    promptEn: item.translationEn,
    grammarNote: item.notes ?? undefined,
    literalGloss: item.literalGloss ?? null,
    harakatStage: effectiveStage,
    expectedArabic: item.arabicVoweled,
    expectedPlain: item.arabicPlain,
    expectedTranslit: item.translit,
    expectedEn: item.translationEn,
    ...hintMeta,
    invisibleInkEligible: true,
    source: (item.source as ExerciseItem["source"]) ?? "speaq",
    regionNote: item.regionNote,
    exampleAr: item.exampleAr,
    exampleTr: item.exampleTr,
    exampleEn: item.exampleEn,
  };
}

export function buildVerbDrillExercise(params: {
  verb: VerbRow;
  allVerbs: VerbRow[];
  dialectId: TrackId;
  index: number;
  harakatMode: "adaptive" | "full" | "plain";
  allowedTenses?: Array<"present" | "past" | "negatedPresent" | "negatedPast" | "imperative" | "participle">;
}): ExerciseItem | null {
  const { verb, dialectId, index, harakatMode, allowedTenses } = params;
  const candidateTenses =
    allowedTenses ?? (["present", "past", "negatedPresent", "negatedPast", "imperative", "participle"] as const);
  const tenses = candidateTenses.filter(
    (t) => verb.conjugations[t] && Object.keys(verb.conjugations[t]!).length > 0
  );
  if (!tenses.length) return null;

  const tense = tenses[index % tenses.length]!;
  const forms = verb.conjugations[tense]!;
  const pronouns = Object.keys(forms);
  const pronoun = pronouns[index % pronouns.length]!;
  const target = forms[pronoun]!;

  const sameVerbDistractors: ExerciseOption[] = [];
  for (const t of tenses) {
    const fMap = verb.conjugations[t]!;
    for (const [p, form] of Object.entries(fMap)) {
      if (form.plain === target.plain) continue;
      if (sameVerbDistractors.some((d) => d.arabicPlain === form.plain)) continue;
      sameVerbDistractors.push({
        id: `${verb.id}-${t}-${p}`,
        label: `${PRONOUN_LABELS[p] ?? p} · ${TENSE_LABELS[t] ?? t}`,
        arabic: applyHarakatStage(form.ar, form.plain, 0, harakatMode),
        arabicPlain: form.plain,
        isCorrect: false,
      });
    }
  }

  const distractors = shuffle(sameVerbDistractors).slice(0, 3);
  if (distractors.length < 2) return null;

  const baseVerbId = `verb:${verb.id}:${tense}:${pronoun}:${index}`;
  const targetDisplay = applyHarakatStage(target.ar, target.plain, 0, harakatMode);
  const options: ExerciseOption[] = shuffle([
    {
      id: `${baseVerbId}:opt:correct`,
      label: `${PRONOUN_LABELS[pronoun] ?? pronoun} · ${TENSE_LABELS[tense] ?? tense}`,
      arabic: targetDisplay,
      arabicPlain: target.plain,
      isCorrect: true,
    },
    ...distractors.map((d, optIdx) => ({
      ...d,
      id: `${baseVerbId}:opt:d:${optIdx}:${d.id}`,
    })),
  ]);

  return {
    id: baseVerbId,
    kind: "verb_drill",
    skill: "production",
    dialectId,
    lexemeId: verb.lexemeId ?? verb.id,
    promptBadge: `Verb · ${TENSE_LABELS[tense] ?? tense}`,
    promptQuestion: `Pick "${verb.meaningEn}" for ${PRONOUN_LABELS[pronoun] ?? pronoun}`,
    promptArabic: verb.lemmaAr,
    promptArabicPlain: verb.lemmaPlain,
    promptArabicFull: verb.lemmaAr,
    promptEn: verb.meaningEn,
    grammarNote: verb.notes ?? undefined,
    harakatStage: 0,
    expectedArabic: target.ar,
    expectedPlain: target.plain,
    expectedTranslit: [target.tr],
    expectedEn: `${PRONOUN_LABELS[pronoun] ?? pronoun} — ${verb.meaningEn}`,
    options,
    ...makeHintMeta(target.ar, target.tr, dialectId),
    verbMeta: {
      lemmaAr: verb.lemmaAr,
      meaningEn: verb.meaningEn,
      pronounLabel: PRONOUN_LABELS[pronoun] ?? pronoun,
      tenseLabel: TENSE_LABELS[tense] ?? tense,
    },
    invisibleInkEligible: false,
    source: "speaq",
  };
}

/**
 * Interactive Suffix Surgery / Negation Wrap / Root-Family drill with
 * inline rule intro metadata so beginners understand the pattern first.
 */
export function buildMorphologyExercise(params: {
  drill: MorphologyRow;
  dialectId: TrackId;
  index: number;
  reinforcementSource?: ExerciseItem["reinforcementSource"];
  includeRuleIntro?: boolean;
}): ExerciseItem {
  const { drill, dialectId, index, reinforcementSource = "current", includeRuleIntro = false } = params;
  const tiles = shuffle([
    ...drill.morphemes.map((text, idx) => ({ id: `m-${idx}`, text, isDistractor: false })),
    ...drill.distractors.slice(0, 3).map((text, idx) => ({ id: `md-${idx}`, text, isDistractor: true })),
  ]);

  const kindLabel =
    drill.drillKind === "negation_wrap"
      ? "Negation"
      : drill.drillKind === "prefix_conjugate"
        ? "Verb Prefix"
        : drill.drillKind === "root_family"
          ? "Root Family"
          : "Suffixes";

  const pack = getPackForTrack(dialectId);
  const packRuleDef = pack.morphology?.morphRuleIntros?.[drill.drillKind];
  const ruleDef = MORPH_RULE_INTROS[drill.drillKind];
  const exPair =
    packRuleDef?.examples[dialectId] ??
    (dialectId === "shami" ? ruleDef?.shamiEx : ruleDef?.algEx);
  const introMeta = packRuleDef ?? ruleDef;

  return {
    id: `morph:${drill.id}:${index}:${Date.now().toString(36).slice(-4)}`,
    kind: "morphology_snap",
    skill: "production",
    dialectId,
    lexemeId: drill.id,
    promptBadge: reinforcementSource === "remedial_burst" ? `Repair · ${kindLabel}` : kindLabel,
    promptQuestion: drill.promptEn,
    promptEn: drill.promptEn,
    grammarNote: drill.explanation,
    memoryTip: drill.memoryTip ?? null,
    harakatStage: 0,
    expectedArabic: drill.resultAr,
    expectedPlain: drill.resultPlain,
    expectedTranslit: [drill.resultTr],
    expectedEn: drill.promptEn,
    tiles,
    expectedTileOrder: drill.morphemes,
    ...makeHintMeta(drill.resultAr, drill.resultTr, dialectId),
    grammarRuleIntro:
      includeRuleIntro && introMeta && exPair
        ? {
            kind: drill.drillKind,
            title: introMeta.title,
            summary: introMeta.summary,
            exampleAr: exPair[0],
            exampleTr: exPair[1],
          }
        : undefined,
    morphMeta: {
      drillKind: drill.drillKind,
      stemAr: drill.stemAr,
      root: drill.root,
      explanation: drill.explanation,
      errorTagTarget: drill.errorTagTarget,
    },
    reinforcementSource,
    invisibleInkEligible: false,
    source: "speaq",
  };
}

/**
 * Builds a Stage-5 real production prompt (graded by Decision-2 + Flash-Lite!).
 * Units 0–3 stay strictly grounded on the exact learned item itself so beginners
 * never face untaught multi-word sentences.
 */
export function buildFreeTranslateExercise(params: {
  item: LexemeRow;
  dialectId: TrackId;
  index: number;
  unitNumber?: number;
}): ExerciseItem {
  const { item, dialectId, index, unitNumber = 4 } = params;
  const exampleWordCount = item.exampleAr ? tokenizeArabicSentence(item.exampleAr).length : 0;
  const useExample =
    Boolean(item.exampleAr && item.exampleEn) && unitNumber >= 4 && exampleWordCount > 0 && exampleWordCount <= 6;
  const expAr = useExample ? item.exampleAr! : item.arabicVoweled;
  const expPlain = useExample ? (item.examplePlain ?? stripArabicDiacritics(expAr)) : item.arabicPlain;
  const expTr = useExample && item.exampleTr ? [item.exampleTr] : item.translit;
  const expEn = useExample ? item.exampleEn! : item.translationEn;
  const dialectLabel = getTrackMeta(dialectId).shortName;

  return {
    id: `free:${item.id}:${index}`,
    kind: "free_translate",
    skill: "production",
    dialectId,
    lexemeId: item.id,
    promptBadge: unitNumber <= 2 ? "Free Recall" : "Production",
    promptQuestion: useExample
      ? `Say this in natural ${dialectLabel} (Arabic or Arabizi):`
      : `Recall & type in ${dialectLabel} (Arabic or Arabizi):`,
    promptEn: expEn,
    promptArabicFull: expAr,
    grammarNote: useExample ? `Key word: ${item.translationEn}` : (item.notes ?? undefined),
    literalGloss: useExample ? null : (item.literalGloss ?? null),
    harakatStage: unitNumber <= 2 ? 0 : unitNumber === 3 ? 1 : 2,
    expectedArabic: expAr,
    expectedPlain: expPlain,
    expectedTranslit: expTr,
    expectedEn: expEn,
    ...makeHintMeta(expAr, expTr[0], dialectId),
    invisibleInkEligible: false,
    source: (item.source as ExerciseItem["source"]) ?? "speaq",
    reinforcementSource: "current",
    exampleAr: item.exampleAr,
    exampleTr: item.exampleTr,
    exampleEn: item.exampleEn,
  };
}

/**
 * Calm, zero-friendly introduction card shown BEFORE any brand-new word is quizzed.
 * Includes literal morpheme gloss & targeted Arabizi digit legend (only for symbols present!).
 */
export function buildTeachCard(params: {
  item: LexemeRow;
  dialectId: TrackId;
  index: number;
  waveInfo?: ExerciseItem["waveInfo"];
}): ExerciseItem {
  const { item, dialectId, index, waveInfo } = params;
  const tr = item.translit[0] ?? "";
  const legend = getArabiziLegend(item.arabicVoweled, tr);

  return {
    id: `teach:${item.id}:${index}`,
    kind: "teach_card",
    skill: "recognition",
    dialectId,
    lexemeId: item.id,
    promptBadge: "Learn",
    promptQuestion: "Connect script, sound & meaning — no test yet:",
    promptArabic: item.arabicVoweled,
    promptArabicPlain: item.arabicPlain,
    promptArabicFull: item.arabicVoweled,
    promptTranslit: tr,
    promptEn: item.translationEn,
    grammarNote: item.notes ?? undefined,
    literalGloss: item.literalGloss ?? null,
    arabiziLegend: legend.length > 0 ? legend : undefined,
    harakatStage: 0,
    expectedArabic: item.arabicVoweled,
    expectedPlain: item.arabicPlain,
    expectedTranslit: item.translit,
    expectedEn: item.translationEn,
    waveInfo,
    invisibleInkEligible: false,
    source: (item.source as ExerciseItem["source"]) ?? "speaq",
    reinforcementSource: "current",
    regionNote: item.regionNote,
    exampleAr: item.exampleAr,
    exampleTr: item.exampleTr,
    exampleEn: item.exampleEn,
  };
}

/**
 * Scientific micro-wave Stage 1 sequence (Teach -> Meaning Check -> Reverse Pick -> Active Recall).
 * - NEVER slices off skill items silently! When a skill has > `waveSize` unseen items,
 *   it serves the next calm wave of at most `waveSize` (default 5) new items so working memory
 *   stays optimal while every single item is introduced one by one across waves.
 * - Distractors come strictly from `pool` (caller passes ONLY already-seen + current-skill items!).
 * - BOTH items in every pair get meaning recognition AND reverse Arabic recognition.
 */
export function buildGuidedZeroStage1Sequence(params: {
  items: LexemeRow[];
  pool: LexemeRow[];
  dialectId: TrackId;
  alreadySeenIds: Set<string>;
  harakatMode: "adaptive" | "full" | "plain";
  unitNumber?: number;
  waveSize?: number;
}): {
  exercises: ExerciseItem[];
  waveInfo: { batch: number; totalBatches: number; introducedCount: number; totalInSkill: number; completesSkillStage1: boolean };
} {
  const {
    items,
    pool,
    dialectId,
    alreadySeenIds,
    harakatMode,
    unitNumber = 0,
    waveSize = 5,
  } = params;

  const unseen = items.filter((it) => !alreadySeenIds.has(it.id));
  const alreadyIntroduced = items.filter((it) => alreadySeenIds.has(it.id));
  const totalInSkill = items.length;
  const totalBatches = Math.max(1, Math.ceil(totalInSkill / waveSize));
  const batch = Math.min(totalBatches, Math.floor(alreadyIntroduced.length / waveSize) + 1);

  const focus =
    unseen.length > 0
      ? unseen.slice(0, waveSize)
      : shuffle(items).slice(0, Math.min(6, items.length));

  const completesSkillStage1 = unseen.length <= focus.length;
  const introducedAfterWave = Math.min(totalInSkill, alreadyIntroduced.length + unseen.slice(0, waveSize).length);
  const waveInfo = {
    batch,
    totalBatches,
    introducedCount: introducedAfterWave,
    totalInSkill,
    completesSkillStage1,
  };

  // Safe distractor pool: strictly this skill + caller-provided already-seen items
  const safePool = pool.length >= 4 ? pool : items;
  const out: ExerciseItem[] = [];
  let seqIdx = 0;

  // Step 1 & 2: Micro-waves of 2 items (Teach -> Meaning Check -> Reverse Arabic Pick)
  for (let i = 0; i < focus.length; i += 2) {
    const pair = focus.slice(i, i + 2);

    for (const item of pair) {
      if (!alreadySeenIds.has(item.id)) {
        out.push(buildTeachCard({ item, dialectId, index: seqIdx++, waveInfo }));
      }
    }

    // Immediate meaning recognition for EVERY item just introduced
    for (const item of pair) {
      out.push({
        ...buildLexemeExercise({
          item,
          pool: safePool,
          dialectId,
          stageNumber: 1,
          harakatStage: 0,
          harakatMode: harakatMode === "plain" ? "plain" : "full",
          forceKind: "meaning_choice",
          index: seqIdx++,
        }),
        promptBadge: "Check Meaning",
        reinforcementSource: "current",
      });
    }

    // Reverse Arabic recognition for EVERY item in the pair (never skip pair[1]!)
    for (const item of pair) {
      out.push({
        ...buildLexemeExercise({
          item,
          pool: safePool,
          dialectId,
          stageNumber: 1,
          harakatStage: 0,
          harakatMode: harakatMode === "plain" ? "plain" : "full",
          forceKind: "arabic_choice",
          index: seqIdx++,
        }),
        promptBadge: "Pick Arabic",
        reinforcementSource: "current",
      });
    }
  }

  // Step 3: Gentle interleaved production wrap-up (tile_build for phrases, scaffolded Arabizi for single words!)
  // In Unit 0, keep active typing gentle (at most 2 single-word items with full hints available).
  const wrapTargets = shuffle(focus).slice(0, Math.min(unitNumber === 0 ? 2 : 3, focus.length));
  for (const item of wrapTargets) {
    const wordCount = tokenizeArabicSentence(item.arabicVoweled).length;
    const kind: ExerciseKind = wordCount >= 2 ? "tile_build" : "type_arabizi";
    out.push({
      ...buildLexemeExercise({
        item,
        pool: safePool,
        dialectId,
        stageNumber: 1,
        harakatStage: 0,
        harakatMode: harakatMode === "plain" ? "plain" : "full",
        forceKind: kind,
        index: seqIdx++,
      }),
      promptBadge: kind === "tile_build" ? "Build It" : "Type Sound",
      reinforcementSource: "current",
    });
  }

  return { exercises: out, waveInfo };
}

/**
 * Ear-first meaning pick: plays full voweled TTS audio with script hidden behind
 * a curtain, forcing comprehension from sound before showing text.
 */
export function buildAudioFirstExercise(params: {
  item: LexemeRow;
  pool: LexemeRow[];
  dialectId: TrackId;
  harakatStage?: number;
  harakatMode?: "adaptive" | "full" | "plain";
  index: number;
  reinforcementSource?: ExerciseItem["reinforcementSource"];
}): ExerciseItem {
  const {
    item,
    pool,
    dialectId,
    harakatStage = 0,
    harakatMode = "full",
    index,
    reinforcementSource = "current",
  } = params;
  const baseId = `audio:${item.id}:${index}:${Date.now().toString(36).slice(-4)}`;
  const distractors = pickDistractors(
    pool,
    item.id,
    3,
    (c) => c.pos === item.pos,
    lexemeDedupeKeys,
    new Set(lexemeDedupeKeys(item))
  );
  const options: ExerciseOption[] = shuffle([item, ...distractors]).map((c, optIdx) => ({
    id: `${baseId}:opt:${optIdx}:${c.id}`,
    label: c.translationEn,
    isCorrect: c.id === item.id,
  }));
  const displayAr = applyHarakatStage(
    item.arabicVoweled,
    item.arabicPlain,
    harakatStage,
    harakatMode
  );

  return {
    id: baseId,
    kind: "audio_first_pick",
    skill: "listening",
    dialectId,
    lexemeId: item.id,
    promptBadge: "Ear Pick",
    promptQuestion: "Listen first, then choose the meaning:",
    promptArabic: item.arabicVoweled,
    promptArabicPlain: item.arabicPlain,
    promptArabicFull: item.arabicVoweled,
    promptTranslit: item.translit[0],
    grammarNote: item.notes ?? undefined,
    literalGloss: item.literalGloss ?? null,
    harakatStage,
    audioOnly: true,
    expectedArabic: item.arabicVoweled,
    expectedPlain: item.arabicPlain,
    expectedTranslit: item.translit,
    expectedEn: item.translationEn,
    options,
    ...makeHintMeta(item.arabicVoweled, item.translit[0], dialectId),
    reinforcementSource,
    invisibleInkEligible: false,
    source: (item.source as ExerciseItem["source"]) ?? "speaq",
    regionNote: item.regionNote,
    exampleAr: item.exampleAr,
    exampleTr: item.exampleTr,
    exampleEn: item.exampleEn,
    memoryTip: displayAr !== item.arabicVoweled ? `Plain form: ${displayAr}` : null,
  };
}

/**
 * HVPT minimal-pair discrimination drill targeting high-value phonological contrasts
 * (gutturals, emphatics, shadda, vowel length) with 2 crisp audio-paired options.
 */
export function buildMinimalPairExercise(params: {
  pair: MinimalPairItem;
  dialectId: TrackId;
  index: number;
  pickTarget?: "a" | "b";
  reinforcementSource?: ExerciseItem["reinforcementSource"];
}): ExerciseItem {
  const { pair, dialectId, index, reinforcementSource = "current" } = params;
  const chosenSide = params.pickTarget ?? (index % 2 === 0 ? "a" : "b");
  const target = chosenSide === "a" ? pair.a : pair.b;
  const baseId = `pair:${pair.id}:${chosenSide}:${index}:${Date.now().toString(36).slice(-4)}`;

  const options: ExerciseOption[] = shuffle([
    { side: "a" as const, data: pair.a },
    { side: "b" as const, data: pair.b },
  ]).map(({ side, data }) => ({
    id: `${baseId}:opt:${side}`,
    label: data.en,
    arabic: data.ar,
    arabicPlain: data.plain,
    sublabel: data.tr,
    isCorrect: side === chosenSide,
    trapReason: side !== chosenSide ? pair.pairHint : undefined,
  }));

  return {
    id: baseId,
    kind: "minimal_pair_snipe",
    skill: "listening",
    dialectId,
    lexemeId: pair.id,
    promptBadge:
      reinforcementSource === "remedial_burst"
        ? `Ear Repair · ${pair.contrastLabel}`
        : `Ear Pair · ${pair.contrastLabel}`,
    promptQuestion: "Which sound did you hear?",
    promptArabic: target.ar,
    promptArabicPlain: target.plain,
    promptArabicFull: target.ar,
    promptTranslit: target.tr,
    promptEn: target.en,
    harakatStage: 0,
    audioOnly: true,
    minimalPairMeta: {
      contrastTag: pair.errorTag,
      focusRule: pair.focusRule,
      pairHint: pair.pairHint,
    },
    morphMeta: {
      drillKind: "minimal_pair",
      stemAr: target.ar,
      explanation: pair.pairHint,
      errorTagTarget: pair.errorTag,
    },
    expectedArabic: target.ar,
    expectedPlain: target.plain,
    expectedTranslit: [target.tr],
    expectedEn: target.en,
    options,
    ...makeHintMeta(target.ar, target.tr, dialectId),
    reinforcementSource,
    invisibleInkEligible: false,
    source: "speaq",
    memoryTip: pair.pairHint,
  };
}

/**
 * Ear-first Arabizi dictation: learners listen to spoken dialect audio and
 * transcribe what they heard with progressive nudge -> shape -> reveal hints.
 */
export function buildDictationExercise(params: {
  item: LexemeRow;
  dialectId: TrackId;
  index: number;
  harakatStage?: number;
  reinforcementSource?: ExerciseItem["reinforcementSource"];
}): ExerciseItem {
  const {
    item,
    dialectId,
    index,
    harakatStage = 0,
    reinforcementSource = "current",
  } = params;
  const baseId = `dict:${item.id}:${index}:${Date.now().toString(36).slice(-4)}`;

  return {
    id: baseId,
    kind: "dictation_arabizi",
    skill: "listening",
    dialectId,
    lexemeId: item.id,
    promptBadge: "Dictation",
    promptQuestion: "Listen and transcribe what you hear in Arabizi:",
    promptArabic: item.arabicVoweled,
    promptArabicPlain: item.arabicPlain,
    promptArabicFull: item.arabicVoweled,
    promptTranslit: item.translit[0],
    promptEn: item.translationEn,
    grammarNote: item.notes ?? undefined,
    literalGloss: item.literalGloss ?? null,
    harakatStage,
    audioOnly: true,
    expectedArabic: item.arabicVoweled,
    expectedPlain: item.arabicPlain,
    expectedTranslit: item.translit,
    expectedEn: item.translationEn,
    ...makeHintMeta(item.arabicVoweled, item.translit[0], dialectId),
    reinforcementSource,
    invisibleInkEligible: false,
    source: (item.source as ExerciseItem["source"]) ?? "speaq",
    regionNote: item.regionNote,
    exampleAr: item.exampleAr,
    exampleTr: item.exampleTr,
    exampleEn: item.exampleEn,
  };
}

/**
 * Visual RTL slot-based clitic surgery (neg_open / prefix / stem / object / indirect / neg_close).
 * `expectedTileOrder` mirrors `expectedCliticOrder` as resolved morpheme text in canonical RTL order
 * so both slot rendering and backend `|`-joined grading stay strictly aligned.
 */
export function buildCliticSurgeryExercise(params: {
  template: CliticSurgeryTemplate;
  dialectId: TrackId;
  index: number;
  reinforcementSource?: ExerciseItem["reinforcementSource"];
  includeRuleIntro?: boolean;
}): ExerciseItem {
  const {
    template,
    dialectId,
    index,
    reinforcementSource = "current",
    includeRuleIntro = false,
  } = params;
  const baseId = `clitic:${template.id}:${index}:${Date.now().toString(36).slice(-4)}`;
  const slotById = new Map(template.slots.map((s) => [s.id, s]));

  const orderedIds = [...template.expectedOrder].sort((a, b) => {
    const ra = slotById.get(a) ? CLITIC_ROLE_RANK[slotById.get(a)!.slotRole] : 99;
    const rb = slotById.get(b) ? CLITIC_ROLE_RANK[slotById.get(b)!.slotRole] : 99;
    return ra - rb;
  });
  const expectedTexts = orderedIds.map((entry) => slotById.get(entry)?.text ?? entry);
  const stemSlot = template.slots.find((s) => s.slotRole === "stem" && !s.isDistractor);
  const pack = getPackForTrack(dialectId);
  const packRuleDef = pack.morphology?.morphRuleIntros?.negation_wrap;
  const ruleDef = MORPH_RULE_INTROS.negation_wrap;
  const exPair =
    packRuleDef?.examples[dialectId] ??
    (dialectId === "shami" ? ruleDef?.shamiEx : ruleDef?.algEx);
  const dirLabel = pack.dir === "rtl" ? "right-to-left" : "left-to-right";

  return {
    id: baseId,
    kind: "clitic_surgery",
    skill: "production",
    dialectId,
    lexemeId: template.id,
    promptBadge:
      reinforcementSource === "remedial_burst" ? "Repair · Clitics" : "Clitic Surgery",
    promptQuestion: `Snap each piece into its ${dirLabel} slot:`,
    promptEn: template.promptEn,
    grammarNote: template.explanation,
    memoryTip: template.explanation,
    harakatStage: 0,
    expectedArabic: template.resultAr,
    expectedPlain: template.resultPlain,
    expectedTranslit: [template.resultTr],
    expectedEn: template.promptEn,
    cliticSlots: shuffle(template.slots.map((s) => ({ ...s }))),
    expectedCliticOrder: orderedIds,
    expectedTileOrder: expectedTexts,
    ...makeHintMeta(template.resultAr, template.resultTr, dialectId),
    grammarRuleIntro:
      includeRuleIntro && exPair
        ? {
            kind: "clitic_surgery",
            title: "Clitic Slot Order",
            summary:
              dialectId === "algerian"
                ? "Arabic glues prefixes, objects, indirect pronouns, and مَا ... ش around the verb stem from right to left."
                : "Arabic glues prefixes, objects, and indirect pronouns directly around the verb stem from right to left.",
            exampleAr: exPair[0],
            exampleTr: exPair[1],
          }
        : undefined,
    morphMeta: {
      drillKind: "clitic_surgery",
      stemAr: stemSlot?.text ?? template.resultAr,
      explanation: template.explanation,
      errorTagTarget: template.errorTagTarget,
    },
    reinforcementSource,
    invisibleInkEligible: false,
    source: "speaq",
  };
}

/**
 * Rapid multi-turn street dialogue sprint built directly from real scenario turns
 * with multiple-choice replies (up to `maxUserTurns` interactive user decisions).
 */
export function buildDialogueSprintExercise(params: {
  scenario: ScenarioRow;
  dialectId: TrackId;
  index: number;
  maxUserTurns?: number;
  reinforcementSource?: ExerciseItem["reinforcementSource"];
}): ExerciseItem | null {
  const {
    scenario,
    dialectId,
    index,
    maxUserTurns = 3,
    reinforcementSource = "current",
  } = params;
  const baseId = `sprint:${scenario.id}:${index}:${Date.now().toString(36).slice(-4)}`;

  const builtTurns: NonNullable<ExerciseItem["dialogueTurns"]> = [];
  let userDecisions = 0;
  let lastBestUserTurn: ScenarioRow["turns"][number] | null = null;

  for (let tIdx = 0; tIdx < scenario.turns.length; tIdx += 1) {
    const turn = scenario.turns[tIdx]!;
    if (turn.speaker === "user" && turn.choices && turn.choices.length >= 2) {
      if (userDecisions >= maxUserTurns) break;
      const hasBest = turn.choices.some((c) => c.isBest);
      const targetPlain = stripArabicDiacritics(turn.plain).trim();
      const options: ExerciseOption[] = shuffle(turn.choices).map((choice, cIdx) => {
        const isCorrect = hasBest
          ? choice.isBest
          : stripArabicDiacritics(choice.plain).trim() === targetPlain || cIdx === 0;
        return {
          id: `${baseId}:t${tIdx}:c${cIdx}:${choice.id}`,
          label: choice.en,
          arabic: choice.ar,
          arabicPlain: choice.plain,
          sublabel: choice.tr,
          isCorrect,
          trapReason: isCorrect ? undefined : choice.feedback,
        };
      });
      builtTurns.push({
        speaker: "user",
        speakerName: turn.speakerName,
        ar: turn.ar,
        plain: turn.plain,
        tr: turn.tr,
        en: turn.en,
        options,
      });
      userDecisions += 1;
      lastBestUserTurn = turn;
    } else if (userDecisions < maxUserTurns) {
      builtTurns.push({
        speaker: turn.speaker,
        speakerName: turn.speakerName,
        ar: turn.ar,
        plain: turn.plain,
        tr: turn.tr,
        en: turn.en,
      });
    }
  }

  if (userDecisions === 0 || !lastBestUserTurn) return null;

  return {
    id: baseId,
    kind: "dialogue_sprint",
    skill: "production",
    dialectId,
    lexemeId: scenario.id,
    promptBadge: `Sprint · ${scenario.setting}`,
    promptQuestion: `Quick exchange: ${scenario.title}`,
    promptEn: scenario.title,
    harakatStage: 0,
    dialogueTurns: builtTurns,
    expectedArabic: lastBestUserTurn.ar,
    expectedPlain: lastBestUserTurn.plain,
    expectedTranslit: [lastBestUserTurn.tr],
    expectedEn: lastBestUserTurn.en,
    ...makeHintMeta(lastBestUserTurn.ar, lastBestUserTurn.tr, dialectId),
    reinforcementSource,
    invisibleInkEligible: false,
    source: "speaq",
  };
}

/**
 * Register-swap drill converting Fusha / other-dialect / formal input into
 * natural spoken target dialect (MCQ options deduped by plain Arabic).
 */
export function buildRegisterSwapExercise(params: {
  pair: ContrastPairRow;
  distractorPairs: ContrastPairRow[];
  dialectId: TrackId;
  index: number;
  sourceOverride?: {
    sourceRegister: "fusha" | "other_dialect" | "formal";
    sourceLabel: string;
    sourceAr: string;
    sourcePlain: string;
    sourceTr: string;
  };
  reinforcementSource?: ExerciseItem["reinforcementSource"];
}): ExerciseItem {
  const {
    pair,
    distractorPairs,
    dialectId,
    index,
    sourceOverride,
    reinforcementSource = "current",
  } = params;
  const targetIsShami = dialectId === "shami";
  const targetMeta = getTrackMeta(dialectId);
  const targetLabel = targetIsShami ? "Urban Shami" : targetMeta.prompts.displayLabel;
  const correctAr = targetIsShami ? pair.shamiAr : pair.algerianAr;
  const correctPlain = targetIsShami ? pair.shamiPlain : pair.algerianPlain;
  const correctTr = targetIsShami ? pair.shamiTr : pair.algerianTr;

  const sourceRegister = sourceOverride?.sourceRegister ?? "other_dialect";
  const sourceLabel =
    sourceOverride?.sourceLabel ?? (targetIsShami ? "Algerian Darja" : "Shami");
  const sourceAr =
    sourceOverride?.sourceAr ?? (targetIsShami ? pair.algerianAr : pair.shamiAr);
  const sourcePlain =
    sourceOverride?.sourcePlain ?? (targetIsShami ? pair.algerianPlain : pair.shamiPlain);
  const sourceTr =
    sourceOverride?.sourceTr ?? (targetIsShami ? pair.algerianTr : pair.shamiTr);

  const baseId = `regswap:${pair.id}:${sourceRegister}:${index}:${Date.now().toString(36).slice(-4)}`;
  const seenPlains = new Set<string>([
    stripArabicDiacritics(correctPlain).trim().toLowerCase(),
    stripArabicDiacritics(sourcePlain).trim().toLowerCase(),
  ]);

  const extras: ExerciseOption[] = [];
  for (const d of shuffle(distractorPairs)) {
    if (extras.length >= 2) break;
    if (d.id === pair.id) continue;
    const dAr = targetIsShami ? d.shamiAr : d.algerianAr;
    const dPlain = targetIsShami ? d.shamiPlain : d.algerianPlain;
    const dTr = targetIsShami ? d.shamiTr : d.algerianTr;
    const key = stripArabicDiacritics(dPlain).trim().toLowerCase();
    if (!key || seenPlains.has(key)) continue;
    seenPlains.add(key);
    extras.push({
      id: `${baseId}:opt:d:${extras.length}:${d.id}`,
      label: d.english,
      arabic: dAr,
      arabicPlain: dPlain,
      sublabel: dTr,
      isCorrect: false,
    });
  }

  const options: ExerciseOption[] = shuffle([
    {
      id: `${baseId}:opt:correct`,
      label: targetLabel,
      arabic: correctAr,
      arabicPlain: correctPlain,
      sublabel: correctTr,
      isCorrect: true,
    },
    {
      id: `${baseId}:opt:source`,
      label: sourceLabel,
      arabic: sourceAr,
      arabicPlain: sourcePlain,
      sublabel: sourceTr,
      isCorrect: false,
      trapReason:
        sourceRegister === "fusha"
          ? `That's formal ${sourceLabel}! ${pair.trapNote}`
          : `That's ${sourceLabel}, not ${targetLabel}! ${pair.trapNote}`,
    },
    ...extras,
  ]);

  return {
    id: baseId,
    kind: "register_swap",
    skill: "production",
    dialectId,
    lexemeId: pair.id,
    promptBadge:
      sourceRegister === "fusha"
        ? "Swap · Fusha → Spoken"
        : sourceRegister === "formal"
          ? "Swap · Formal → Street"
          : "Swap · Dialect",
    promptQuestion: `Switch this from ${sourceLabel} to natural ${targetLabel}:`,
    promptArabic: sourceAr,
    promptArabicPlain: sourcePlain,
    promptArabicFull: sourceAr,
    promptTranslit: sourceTr,
    promptEn: pair.english,
    grammarNote: pair.trapNote,
    memoryTip: pair.trapNote,
    harakatStage: 0,
    registerMeta: {
      sourceRegister,
      sourceLabel,
      targetLabel,
    },
    morphMeta: {
      drillKind: "register_swap",
      stemAr: correctAr,
      explanation: pair.trapNote,
      errorTagTarget: sourceRegister === "fusha" ? "fusha_leak" : "dialect_leak",
    },
    expectedArabic: correctAr,
    expectedPlain: correctPlain,
    expectedTranslit: [correctTr],
    expectedEn: pair.english,
    options,
    ...makeHintMeta(correctAr, correctTr, dialectId),
    reinforcementSource,
    invisibleInkEligible: false,
    source: "speaq",
  };
}
