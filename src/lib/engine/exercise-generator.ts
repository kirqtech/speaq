import type { DialectId } from "@/db/schema";
import { applyHarakatStage, stripArabicDiacritics, tokenizeArabicSentence } from "@/lib/arabic/translit";
import type { ExerciseItem, ExerciseKind, ExerciseOption, LexemeRow, MorphologyRow, VerbRow } from "./types";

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

function makeDisplayArabic(
  item: LexemeRow,
  harakatStage: number,
  harakatMode: "adaptive" | "full" | "plain"
) {
  return applyHarakatStage(item.arabicVoweled, item.arabicPlain, harakatStage, harakatMode);
}

/**
 * Generates dynamic, non-repeating interactive exercises from DB lexemes + verb matrices.
 * Stage 1 emphasizes recognition & meaning; Stage 2 introduces Arabizi/tile building;
 * Stage 3 mixes cloze, production & reduced harakat; Stage 4 focuses on plain unvoweled recall.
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

  let kind: ExerciseKind;
  if (params.forceKind) {
    kind = params.forceKind;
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
    else if (roll === 3 && exampleWords.length >= 3) kind = "cloze";
    else kind = "meaning_choice";
  } else if (stageNumber === 3) {
    const roll = index % 5;
    if (roll === 0 && exampleWords.length >= 3) kind = "cloze";
    else if (roll === 1) kind = "type_arabizi";
    else if (roll === 2 && words.length >= 2 && words.length <= 8) kind = "tile_build";
    else if (roll === 3) kind = "type_arabic";
    else kind = "arabic_choice";
  } else {
    // Stage 4+ mastery: plain reading, active typing & production
    const roll = index % 4;
    if (roll === 0) kind = "type_arabizi";
    else if (roll === 1 && words.length >= 2 && words.length <= 8) kind = "tile_build";
    else if (roll === 2 && exampleWords.length >= 3) kind = "cloze";
    else kind = "meaning_choice";
  }

  const baseId = `${item.id}:${kind}:${index}:${Date.now().toString(36).slice(-4)}`;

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
      sublabel: c.pos !== "word" ? c.pos : undefined,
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
      promptDe: item.translationDe ?? undefined,
      grammarNote: item.notes ?? undefined,
      harakatStage: effectiveStage,
      expectedArabic: item.arabicVoweled,
      expectedPlain: item.arabicPlain,
      expectedTranslit: item.translit,
      expectedEn: item.translationEn,
      options,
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
      new Set([stripArabicDiacritics(item.arabicPlain).trim().toLowerCase()])
    );
    const options: ExerciseOption[] = shuffle([item, ...distractors]).map((c, optIdx) => ({
      id: `${baseId}:opt:${optIdx}:${c.id}`,
      label: c.translationEn,
      arabic: makeDisplayArabic(c, effectiveStage, harakatMode),
      arabicPlain: c.arabicPlain,
      sublabel: undefined,
      isCorrect: c.id === item.id,
    }));
    return {
      id: baseId,
      kind,
      skill: "production",
      dialectId,
      lexemeId: item.id,
      promptBadge: dialectId === "shami" ? "Say in Shami" : "Say in Darja",
      promptQuestion: `How do you say "${item.translationEn}"?`,
      promptEn: item.translationEn,
      promptDe: item.translationDe ?? undefined,
      grammarNote: item.notes ?? undefined,
      harakatStage: effectiveStage,
      expectedArabic: item.arabicVoweled,
      expectedPlain: item.arabicPlain,
      expectedTranslit: item.translit,
      expectedEn: item.translationEn,
      options,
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
        .filter((c) => c.id !== item.id && c.kind === "word")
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
      promptQuestion: `Build this in natural ${dialectId === "shami" ? "Shami" : "Algerian Darja"}:`,
      promptEn: item.translationEn,
      promptDe: item.translationDe ?? undefined,
      grammarNote: item.notes ?? undefined,
      harakatStage: effectiveStage,
      expectedArabic: item.arabicVoweled,
      expectedPlain: item.arabicPlain,
      expectedTranslit: item.translit,
      expectedEn: item.translationEn,
      tiles,
      expectedTileOrder: expectedOrder,
      invisibleInkEligible: false,
      source: (item.source as ExerciseItem["source"]) ?? "speaq",
      regionNote: item.regionNote,
      exampleAr: item.exampleAr,
      exampleTr: item.exampleTr,
      exampleEn: item.exampleEn,
    };
  }

  if (kind === "cloze" && item.exampleAr && exampleWords.length >= 3) {
    const targetPlain = stripArabicDiacritics(item.arabicPlain).split(/\s+/)[0] ?? "";
    let blankIdx = exampleWords.findIndex((w) => {
      const p = stripArabicDiacritics(w);
      return p === targetPlain || (targetPlain.length >= 2 && p.includes(targetPlain));
    });
    if (blankIdx < 0) blankIdx = Math.floor(exampleWords.length / 2);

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
    const distractors = pickDistractors(
      pool,
      item.id,
      3,
      (c) => c.kind === "word",
      (c) => stripArabicDiacritics(c.arabicPlain),
      new Set([blankPlain.trim().toLowerCase(), stripArabicDiacritics(item.arabicPlain).trim().toLowerCase()])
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
      promptDe: item.translationDe ?? undefined,
      sentenceParts: { before, blank: blankDisplay, after },
      grammarNote: item.notes ?? undefined,
      harakatStage: effectiveStage,
      expectedArabic: blankWordFull,
      expectedPlain: stripArabicDiacritics(blankWordFull),
      expectedTranslit: item.translit,
      expectedEn: item.translationEn,
      options,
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
      promptDe: item.translationDe ?? undefined,
      promptTranslit: item.translit[0],
      grammarNote: item.notes ?? undefined,
      harakatStage: effectiveStage,
      expectedArabic: item.arabicVoweled,
      expectedPlain: item.arabicPlain,
      expectedTranslit: item.translit,
      expectedEn: item.translationEn,
      invisibleInkEligible: false,
      source: (item.source as ExerciseItem["source"]) ?? "speaq",
      regionNote: item.regionNote,
      exampleAr: item.exampleAr,
      exampleTr: item.exampleTr,
      exampleEn: item.exampleEn,
    };
  }

  // Default: Nateq signature Arabizi transliteration typing
  return {
    id: baseId,
    kind: "type_arabizi",
    skill: effectiveStage >= 2 || harakatMode === "plain" ? "reading_plain" : "recognition",
    dialectId,
    lexemeId: item.id,
    promptBadge: effectiveStage >= 2 || harakatMode === "plain" ? "Unvoweled Read" : "Read & Type",
    promptQuestion: "Type the Arabizi transliteration (or press ? for hint):",
    promptArabic: displayAr,
    promptArabicPlain: item.arabicPlain,
    promptArabicFull: item.arabicVoweled,
    promptTranslit: item.translit[0],
    promptEn: item.translationEn,
    promptDe: item.translationDe ?? undefined,
    grammarNote: item.notes ?? undefined,
    harakatStage: effectiveStage,
    expectedArabic: item.arabicVoweled,
    expectedPlain: item.arabicPlain,
    expectedTranslit: item.translit,
    expectedEn: item.translationEn,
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
}): ExerciseItem | null {
  const { verb, dialectId, index, harakatMode } = params;
  const tenses = (
    ["present", "past", "negatedPresent", "negatedPast", "imperative", "participle"] as const
  ).filter((t) => verb.conjugations[t] && Object.keys(verb.conjugations[t]!).length > 0);
  if (!tenses.length) return null;

  const tense = tenses[index % tenses.length]!;
  const forms = verb.conjugations[tense]!;
  const pronouns = Object.keys(forms);
  const pronoun = pronouns[Math.floor(Math.random() * pronouns.length)]!;
  const target = forms[pronoun]!;

  // Collect distractors from OTHER pronouns / tenses of the same verb so the learner actually conjugates!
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
    promptBadge: `Conjugation · ${TENSE_LABELS[tense] ?? tense}`,
    promptQuestion: `Conjugate "${verb.meaningEn}" for ${PRONOUN_LABELS[pronoun] ?? pronoun}`,
    promptArabic: verb.lemmaAr,
    promptArabicPlain: verb.lemmaPlain,
    promptArabicFull: verb.lemmaAr,
    promptEn: verb.meaningEn,
    promptDe: verb.meaningDe ?? undefined,
    grammarNote: verb.notes ?? undefined,
    harakatStage: 0,
    expectedArabic: target.ar,
    expectedPlain: target.plain,
    expectedTranslit: [target.tr],
    expectedEn: `${PRONOUN_LABELS[pronoun] ?? pronoun} — ${verb.meaningEn}`,
    options,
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
 * Builds an interactive Suffix Surgery / Negation Wrap / Root-Family drill.
 * Learner snaps Arabic morphemes together in exact RTL order.
 */
export function buildMorphologyExercise(params: {
  drill: MorphologyRow;
  dialectId: DialectId;
  index: number;
  reinforcementSource?: ExerciseItem["reinforcementSource"];
}): ExerciseItem {
  const { drill, dialectId, index, reinforcementSource = "current" } = params;
  const tiles = shuffle([
    ...drill.morphemes.map((text, idx) => ({ id: `m-${idx}`, text, isDistractor: false })),
    ...drill.distractors.slice(0, 3).map((text, idx) => ({ id: `md-${idx}`, text, isDistractor: true })),
  ]);

  const kindLabel =
    drill.drillKind === "negation_wrap"
      ? "Negation Wrap"
      : drill.drillKind === "prefix_conjugate"
        ? "Prefix Surgery"
        : drill.drillKind === "root_family"
          ? "Root Family"
          : "Suffix Surgery";

  return {
    id: `morph:${drill.id}:${index}:${Date.now().toString(36).slice(-4)}`,
    kind: "morphology_snap",
    skill: "production",
    dialectId,
    lexemeId: drill.id,
    promptBadge: reinforcementSource === "remedial_burst" ? `Repair · ${kindLabel}` : kindLabel,
    promptQuestion: drill.promptEn,
    promptEn: drill.promptEn,
    promptDe: drill.germanTip ?? undefined,
    grammarNote: drill.explanation,
    harakatStage: 0,
    expectedArabic: drill.resultAr,
    expectedPlain: drill.resultPlain,
    expectedTranslit: [drill.resultTr],
    expectedEn: drill.promptEn,
    tiles,
    expectedTileOrder: drill.morphemes,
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
 * Early units (1–3) stay grounded in learned target phrases or <=3-word examples
 * so beginners never hit unlearned 6-word sentences cold, and never pair a full
 * sentence with a mismatched single-word German gloss.
 */
export function buildFreeTranslateExercise(params: {
  item: LexemeRow;
  dialectId: DialectId;
  index: number;
  unitNumber?: number;
}): ExerciseItem {
  const { item, dialectId, index, unitNumber = 4 } = params;
  const exampleWordCount = item.exampleAr ? tokenizeArabicSentence(item.exampleAr).length : 0;
  const allowExample =
    Boolean(item.exampleAr && item.exampleEn) &&
    (unitNumber >= 4 || (exampleWordCount > 0 && exampleWordCount <= 3));
  const useExample = allowExample;
  const expAr = useExample ? item.exampleAr! : item.arabicVoweled;
  const expPlain = useExample ? (item.examplePlain ?? stripArabicDiacritics(expAr)) : item.arabicPlain;
  const expTr = useExample && item.exampleTr ? [item.exampleTr] : item.translit;
  const expEn = useExample ? item.exampleEn! : item.translationEn;
  const dialectLabel = dialectId === "shami" ? "Shami" : "Algerian Darja";

  return {
    id: `free:${item.id}:${index}`,
    kind: "free_translate",
    skill: "production",
    dialectId,
    lexemeId: item.id,
    promptBadge: unitNumber <= 2 ? "Active Recall · AI Coach" : "Real Production · AI Coach",
    promptQuestion: useExample
      ? `Translate freely into natural spoken ${dialectLabel} (Arabic or Arabizi):`
      : `Recall & type this in ${dialectLabel} (Arabic or Arabizi):`,
    promptEn: expEn,
    // Never show a single-word German gloss underneath a multi-word sentence!
    promptDe: useExample ? undefined : (item.translationDe ?? undefined),
    grammarNote: useExample
      ? `Key word: ${item.translationEn}${item.translationDe ? ` (${item.translationDe})` : ""}`
      : (item.notes ?? undefined),
    harakatStage: unitNumber <= 2 ? 0 : unitNumber === 3 ? 1 : 2,
    expectedArabic: expAr,
    expectedPlain: expPlain,
    expectedTranslit: expTr,
    expectedEn: expEn,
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
 * Pairs harakat script <-> Arabizi sound <-> EN/DE meaning <-> real example sentence.
 */
export function buildTeachCard(params: {
  item: LexemeRow;
  dialectId: DialectId;
  index: number;
}): ExerciseItem {
  const { item, dialectId, index } = params;
  return {
    id: `teach:${item.id}:${index}`,
    kind: "teach_card",
    skill: "recognition",
    dialectId,
    lexemeId: item.id,
    promptBadge: "New Phrase · Learn First",
    promptQuestion: "Read it once, connect sound & meaning — no test yet:",
    promptArabic: item.arabicVoweled,
    promptArabicPlain: item.arabicPlain,
    promptArabicFull: item.arabicVoweled,
    promptTranslit: item.translit[0],
    promptEn: item.translationEn,
    promptDe: item.translationDe ?? undefined,
    grammarNote: item.notes ?? undefined,
    harakatStage: 0,
    expectedArabic: item.arabicVoweled,
    expectedPlain: item.arabicPlain,
    expectedTranslit: item.translit,
    expectedEn: item.translationEn,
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
 * True beginner-friendly Stage 1 sequence (Teach -> Check -> Recall).
 * Never cold-quizzes an unseen word! Teaches in bite-sized pairs, checks recognition
 * immediately, then gently upgrades to recall & Arabizi typing.
 */
export function buildGuidedZeroStage1Sequence(params: {
  items: LexemeRow[];
  pool: LexemeRow[];
  dialectId: DialectId;
  alreadySeenIds: Set<string>;
  harakatMode: "adaptive" | "full" | "plain";
}): ExerciseItem[] {
  const { items, pool, dialectId, alreadySeenIds, harakatMode } = params;
  const focus = items.slice(0, 6);
  const out: ExerciseItem[] = [];
  let seqIdx = 0;

  // Teach in calm groups of 2 words -> warm check -> gentle recall
  for (let i = 0; i < focus.length; i += 2) {
    const pair = focus.slice(i, i + 2);

    for (const item of pair) {
      if (!alreadySeenIds.has(item.id)) {
        out.push(buildTeachCard({ item, dialectId, index: seqIdx++ }));
      }
    }

    // Immediate warm recognition check on each item just learned
    for (const item of pair) {
      out.push({
        ...buildLexemeExercise({
          item,
          pool,
          dialectId,
          stageNumber: 1,
          harakatStage: 0,
          harakatMode: harakatMode === "plain" ? "plain" : "full",
          forceKind: "meaning_choice",
          index: seqIdx++,
        }),
        promptBadge: "Quick Check · Meaning",
        reinforcementSource: "current",
      });
    }

    // Gentle active recall on the first item of the pair
    const anchor = pair[0];
    if (anchor) {
      out.push({
        ...buildLexemeExercise({
          item: anchor,
          pool,
          dialectId,
          stageNumber: 1,
          harakatStage: 0,
          harakatMode: harakatMode === "plain" ? "plain" : "full",
          forceKind: i === 0 ? "arabic_choice" : "type_arabizi",
          index: seqIdx++,
        }),
        promptBadge: i === 0 ? "Recall · Pick Arabic" : "Recall · Type Arabizi",
        reinforcementSource: "current",
      });
    }
  }

  return out;
}
