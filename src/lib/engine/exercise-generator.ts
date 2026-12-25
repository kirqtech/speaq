import type { DialectId } from "@/db/schema";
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
  dedupeKeyFn?: (item: T) => string,
  excludeKeys?: Set<string>
): T[] {
  const seenIds = new Set<string>([excludeId]);
  const seenKeys = new Set<string>(excludeKeys ?? []);
  const pickFrom = (items: T[], target: T[]) => {
    for (const item of shuffle(items)) {
      if (target.length >= count) break;
      if (seenIds.has(item.id)) continue;
      const key = dedupeKeyFn ? dedupeKeyFn(item).trim().toLowerCase() : "";
      if (key && seenKeys.has(key)) continue;
      seenIds.add(item.id);
      if (key) seenKeys.add(key);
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

export function allowedVerbTensesForUnit(
  unitNumber: number
): Array<"present" | "past" | "negatedPresent" | "negatedPast" | "imperative" | "participle"> {
  if (unitNumber <= 2) return ["present"];
  if (unitNumber <= 9) return ["present", "negatedPresent"];
  if (unitNumber <= 10) return ["present", "negatedPresent", "past", "negatedPast"];
  return ["present", "negatedPresent", "past", "negatedPast", "imperative", "participle"];
}

function makeDisplayArabic(
  item: LexemeRow,
  harakatStage: number,
  harakatMode: "adaptive" | "full" | "plain"
) {
  return applyHarakatStage(item.arabicVoweled, item.arabicPlain, harakatStage, harakatMode);
}

function makeHintMeta(arabicVoweled: string, translit: string | undefined, dialectId: DialectId) {
  if (!translit) return {};
  const legend = getArabiziLegend(arabicVoweled, translit);
  return {
    arabiziLegend: legend.length > 0 ? legend : undefined,
    hintLevels: buildProgressiveHints({ arabicVoweled, translit, dialectId }),
  };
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
  dialectId: DialectId;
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

  let kind: ExerciseKind;
  if (params.forceKind) {
    kind = params.forceKind;
    // Never force a broken cloze when the single target word isn't in exampleAr
    if (kind === "cloze" && !canExactCloze) {
      kind = words.length >= 2 && words.length <= 8 ? "tile_build" : "type_arabizi";
    }
  } else if (stageNumber <= 1) {
    const roll = index % 4;
    if (roll === 0) kind = "meaning_choice";
    else if (roll === 1) kind = "arabic_choice";
    else if (roll === 2 && words.length >= 2 && words.length <= 7) kind = "tile_build";
    else kind = "type_arabizi";
  } else if (stageNumber === 2) {
    const roll = index % 5;
    if (roll === 0) kind = "arabic_choice";
    else if (roll === 1) kind = "type_arabizi";
    else if (roll === 2 && words.length >= 2 && words.length <= 7) kind = "tile_build";
    else if (roll === 3 && canExactCloze) kind = "cloze";
    else kind = "meaning_choice";
  } else if (stageNumber === 3) {
    const roll = index % 5;
    if (roll === 0 && canExactCloze) kind = "cloze";
    else if (roll === 1) kind = "type_arabizi";
    else if (roll === 2 && words.length >= 2 && words.length <= 8) kind = "tile_build";
    else if (roll === 3) kind = "type_arabic";
    else kind = "arabic_choice";
  } else {
    const roll = index % 4;
    if (roll === 0) kind = "type_arabizi";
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
      (c) => c.translationEn,
      new Set([item.translationEn.trim().toLowerCase()])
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
      (c) => stripArabicDiacritics(c.arabicPlain),
      new Set([itemPlainClean.toLowerCase()])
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
      promptBadge: dialectId === "shami" ? "Pick Shami" : "Pick Darja",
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
    const distractorWords = shuffle(
      pool
        .filter((c) => c.id !== item.id && tokenizeArabicSentence(c.arabicVoweled).length === 1)
        .map((c) => makeDisplayArabic(c, effectiveStage, harakatMode))
        .filter((w) => !expectedOrder.includes(w))
    ).slice(0, 3);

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
      promptQuestion: `Build this in ${dialectId === "shami" ? "Shami" : "Darja"} (right to left):`,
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
    const blankTrFallback =
      item.translit[0] ?? generateTokenSolutions(buildTokens(blankWordFull, {}, dialectId), 1)[0] ?? "";
    const distractors = pickDistractors(
      pool,
      item.id,
      3,
      (c) => c.pos === item.pos && tokenizeArabicSentence(c.arabicVoweled).length === 1,
      (c) => stripArabicDiacritics(c.arabicPlain),
      new Set([blankPlain.toLowerCase(), itemPlainClean.toLowerCase()])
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
  dialectId: DialectId;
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
  dialectId: DialectId;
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

  const ruleDef = MORPH_RULE_INTROS[drill.drillKind];
  const exPair = dialectId === "shami" ? ruleDef?.shamiEx : ruleDef?.algEx;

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
    harakatStage: 0,
    expectedArabic: drill.resultAr,
    expectedPlain: drill.resultPlain,
    expectedTranslit: [drill.resultTr],
    expectedEn: drill.promptEn,
    tiles,
    expectedTileOrder: drill.morphemes,
    ...makeHintMeta(drill.resultAr, drill.resultTr, dialectId),
    grammarRuleIntro:
      includeRuleIntro && ruleDef && exPair
        ? {
            kind: drill.drillKind,
            title: ruleDef.title,
            summary: ruleDef.summary,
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
  dialectId: DialectId;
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
  const dialectLabel = dialectId === "shami" ? "Shami" : "Darja";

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
  dialectId: DialectId;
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
  dialectId: DialectId;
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
