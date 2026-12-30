import type { DialectId } from "@/db/schema";
import { genericAllowedVerbTensesForUnit } from "@/lib/languages/defaults";
import { formatDrillCardKey } from "@/lib/fsrs/card-key";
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
  buildProgressiveHints,
  buildScriptProgressiveHints,
  buildTokens,
  generateTokenSolutions,
  getArabiziLegend,
  stripArabicDiacritics,
} from "@/lib/arabic/translit";
import type { LanguagePack } from "@/lib/languages/types";
import type {
  ExerciseItem,
  ExerciseKind,
  ExerciseOption,
  LexemeRow,
  MorphologyRow,
  VerbRow,
} from "./types";
import {
  buildInterleavedStagePlan,
  isInterleavingEnabledForStage,
  prioritizeCompetingContrastDistractors,
  resolveContrastGroupId,
} from "./interleaving";

export {
  buildInterleavedStagePlan,
  isInterleavingEnabledForStage,
  prioritizeCompetingContrastDistractors,
  resolveContrastGroupId,
};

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
    nextTurnId?: string;
    choices?: Array<{
      id: string;
      ar: string;
      plain: string;
      tr: string;
      en: string;
      isBest: boolean;
      feedback: string;
      nextTurnId?: string;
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
  excludeKeys?: Set<string>,
  orderFn?: (candidates: T[]) => T[]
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
    const ordered = orderFn ? orderFn(shuffle(items)) : shuffle(items);
    for (const item of ordered) {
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

/**
 * Orders already-shuffled `meaning_choice` distractor candidates so labels
 * close in character length to the target English gloss are selected first,
 * preventing length-tell bias while preserving randomness within close bands.
 */
function orderByEnglishLengthProximity(
  candidates: LexemeRow[],
  targetLength: number
): LexemeRow[] {
  const safeTarget = Math.max(1, targetLength);
  const closeThreshold = Math.max(8, Math.round(safeTarget * 0.45));
  const close: LexemeRow[] = [];
  const rest: LexemeRow[] = [];
  for (const cand of candidates) {
    const diff = Math.abs(cand.translationEn.trim().length - safeTarget);
    if (diff <= closeThreshold) close.push(cand);
    else rest.push(cand);
  }
  rest.sort(
    (a, b) =>
      Math.abs(a.translationEn.trim().length - safeTarget) -
      Math.abs(b.translationEn.trim().length - safeTarget)
  );
  return [...close, ...rest];
}

/**
 * Mirrors English length balancing for target-script options (`arabic_choice`)
 * so learners cannot guess the answer by character length or diacritic count.
 */
export function orderByTargetLengthProximity(
  candidates: LexemeRow[],
  targetLength: number,
  normalizeLen: (text: string) => number
): LexemeRow[] {
  const safeTarget = Math.max(1, targetLength);
  const closeThreshold = Math.max(3, Math.round(safeTarget * 0.45));
  const scored = candidates.map((cand) => ({
    cand,
    diff: Math.abs(normalizeLen(cand.arabicPlain || cand.arabicVoweled) - safeTarget),
  }));
  const close: LexemeRow[] = [];
  const rest: Array<{ cand: LexemeRow; diff: number }> = [];
  for (const entry of scored) {
    if (entry.diff <= closeThreshold) close.push(entry.cand);
    else rest.push(entry);
  }
  rest.sort((a, b) => a.diff - b.diff);
  return [...close, ...rest.map((entry) => entry.cand)];
}

/**
 * Authoritative slug-number -> pedagogical `unitNumber` map for flagship Arabic
 * tracks (`algerian` and `shami`), where u13 (Numbers/Prices/Time) is placed at
 * position 4 and u14 (Days/Months/Colors/Clothes) is placed at position 8.
 */
const ARABIC_SLUG_TO_UNIT_NUMBER: Record<number, number> = {
  0: 0,
  1: 1,
  2: 2,
  3: 3,
  13: 4,
  4: 5,
  5: 6,
  6: 7,
  14: 8,
  7: 9,
  8: 10,
  9: 11,
  10: 12,
  11: 13,
  12: 14,
  15: 15,
};

/**
 * Parses a numeric unit index from curriculum IDs such as `algerian-u01`,
 * `algerian-u01-s4`, `algerian-u13` (→ 4), or `shami-u09-s2` (→ 11).
 * Returns `null` if no unit token exists. Prefer authoritative DB `unitNumber`
 * whenever available.
 */
export function resolveUnitNumberFromId(id?: string | null): number | null {
  if (!id) return null;
  const match = /^(algerian|shami)-u(\d{1,2})(?:-|$)/i.exec(id);
  if (match) {
    const slugNum = Number.parseInt(match[2]!, 10);
    if (!Number.isFinite(slugNum)) return null;
    return ARABIC_SLUG_TO_UNIT_NUMBER[slugNum] ?? slugNum;
  }
  const generic = /-u(\d{1,2})(?:-|$)/i.exec(id);
  if (!generic) return null;
  const parsed = Number.parseInt(generic[1]!, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

const HOLLOW_PARTICIPLE_RE = /\b(hollow|active\s+participle|participle)\b/i;

/**
 * Gates advanced morphology drills away from early 0->A1 units so Unit 1
 * beginners are never ambushed by untaught roots or hollow active participles.
 */
export function isMorphologyDrillAllowedForUnit(
  drill: Pick<MorphologyRow, "drillKind" | "promptEn" | "stemAr" | "memoryTip">,
  unitNumber: number
): boolean {
  const combined = `${drill.promptEn} ${drill.stemAr} ${drill.memoryTip ?? ""}`;
  if (HOLLOW_PARTICIPLE_RE.test(combined)) {
    return unitNumber >= 6;
  }
  if (drill.drillKind === "root_family") {
    return unitNumber >= 4;
  }
  return true;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Masks the target transliteration / Arabic form out of pre-answer morphology
 * clues so hints never spoil the exact word being assembled.
 */
export function maskMorphologyHint(
  text: string | null | undefined,
  resultTr: string,
  resultAr?: string,
  resultPlain?: string
): string | null {
  if (!text) return null;
  let masked = text;
  const trCandidates = [resultTr, resultTr.replace(/[’']/g, "")].filter(
    (v) => v && v.trim().length >= 3
  );
  for (const cand of trCandidates) {
    const re = new RegExp(`\\b${escapeRegExp(cand.trim())}\\b`, "gi");
    masked = masked.replace(re, "___");
  }
  for (const ar of [resultAr, resultPlain]) {
    if (ar && ar.trim().length >= 2) {
      masked = masked.split(ar.trim()).join("___");
    }
  }
  return masked.replace(/\s+/g, " ").trim() || null;
}

const ENGLISH_CONTRACTION_ALIASES: Array<[RegExp, string]> = [
  [/\bi\s+am\b/gi, "I'm"],
  [/\byou\s+are\b/gi, "you're"],
  [/\bwe\s+are\b/gi, "we're"],
  [/\bthey\s+are\b/gi, "they're"],
  [/\bhe\s+is\b/gi, "he's"],
  [/\bshe\s+is\b/gi, "she's"],
  [/\bit\s+is\b/gi, "it's"],
  [/\bdo\s+not\b/gi, "don't"],
  [/\bdoes\s+not\b/gi, "doesn't"],
  [/\bdid\s+not\b/gi, "didn't"],
  [/\bcannot\b|\bcan\s+not\b/gi, "can't"],
  [/\bwill\s+not\b/gi, "won't"],
  [/\bis\s+not\b/gi, "isn't"],
  [/\bare\s+not\b/gi, "aren't"],
  [/\bwas\s+not\b/gi, "wasn't"],
  [/\bwere\s+not\b/gi, "weren't"],
  [/\bwhat\s+is\b/gi, "what's"],
];

const ENGLISH_CONTRACTION_PATTERNS: Record<string, string> = {
  "i'm": "(?:i'm|i\\s+am)",
  "you're": "(?:you're|you\\s+are)",
  "we're": "(?:we're|we\\s+are)",
  "they're": "(?:they're|they\\s+are)",
  "he's": "(?:he's|he\\s+is)",
  "she's": "(?:she's|she\\s+is)",
  "it's": "(?:it's|it\\s+is)",
  "don't": "(?:don't|do\\s+not)",
  "doesn't": "(?:doesn't|does\\s+not)",
  "didn't": "(?:didn't|did\\s+not)",
  "can't": "(?:can't|cannot|can\\s+not)",
  "won't": "(?:won't|will\\s+not)",
  "isn't": "(?:isn't|is\\s+not)",
  "aren't": "(?:aren't|are\\s+not)",
  "wasn't": "(?:wasn't|was\\s+not)",
  "weren't": "(?:weren't|were\\s+not)",
  "what's": "(?:what's|what\\s+is)",
};

const ENGLISH_LEADING_FRAME_RE =
  /^(?:(?:i'm|i\s+am|you're|you\s+are|we're|we\s+are|they're|they\s+are|he's|he\s+is|she's|she\s+is|it's|it\s+is|to|i|you|we|they|he|she|it|the|an|a)\s+)+/i;

const ENGLISH_STOP_ONLY = new Set([
  "the",
  "and",
  "for",
  "with",
  "not",
  "but",
  "are",
  "was",
  "were",
  "can",
  "will",
  "have",
  "has",
  "had",
  "this",
  "that",
  "here",
  "there",
  "one",
  "too",
  "very",
  "all",
  "out",
  "off",
  "you",
  "your",
  "him",
  "her",
  "our",
  "its",
]);

function normalizeEnglishContractions(text: string): string {
  let out = text.replace(/[’']/g, "'");
  for (const [pattern, replacement] of ENGLISH_CONTRACTION_ALIASES) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

function buildEnglishWordPattern(rawWord: string, allowInflection: boolean): string {
  const lower = rawWord.toLowerCase();
  const contraction = ENGLISH_CONTRACTION_PATTERNS[lower];
  if (contraction) return contraction;
  const escaped = escapeRegExp(rawWord);
  if (!allowInflection || lower.length < 3 || !/^[a-z]+$/.test(lower)) {
    return escaped;
  }
  if (lower.length >= 6 && lower.endsWith("ing")) {
    const stem = lower.slice(0, -3);
    if (stem.length >= 4) {
      return `${escapeRegExp(stem)}(?:s|e|es|ed|ing)?`;
    }
  }
  if (lower.length >= 6 && lower.endsWith("ed")) {
    const stem = lower.slice(0, -2);
    if (stem.length >= 4) {
      return `${escapeRegExp(stem)}(?:s|e|es|ed|ing)?`;
    }
  }
  if (lower.length >= 4 && lower.endsWith("e")) {
    return `${escapeRegExp(lower.slice(0, -1))}(?:e|es|ed|ing)`;
  }
  if (lower.length >= 4 && /[^aeiou]y$/.test(lower)) {
    return `${escapeRegExp(lower.slice(0, -1))}(?:y|ies|ied|ying)`;
  }
  if (/[aeiou][b-df-hj-np-tv-z]$/.test(lower) && !/(?:w|x|y)$/.test(lower)) {
    const last = lower[lower.length - 1]!;
    return `${escaped}(?:s|es|ed|ing|${last}ed|${last}ing)?`;
  }
  return `${escaped}(?:s|es|ed|ing)?`;
}

function buildEnglishSensePattern(candidate: string): string {
  const normalized = normalizeEnglishContractions(candidate).trim();
  const words = normalized.split(/\s+/).filter(Boolean);
  const parts = words.map((w, idx) =>
    buildEnglishWordPattern(w, idx === 0 || idx === words.length - 1 || words.length <= 2)
  );
  return `\\b${parts.join("\\s+")}\\b`;
}

/**
 * Keeps cloze English sentence context legible while masking all `/`-separated
 * target senses (stripping leading `to` / `I` / `you` frames and matching
 * common English contractions and `-s/-ed/-ing` inflections).
 */
export function maskClozeEnglishHint(
  sentenceEn: string | null | undefined,
  targetEn: string | null | undefined
): string | null {
  if (!sentenceEn) return null;
  const cleanSentence = sentenceEn.trim();
  if (!cleanSentence) return null;
  if (!targetEn) return cleanSentence;

  // Strip parentheticals BEFORE splitting on '/' so "(polite / neutral)" stays intact.
  const withoutParens = targetEn.replace(/\([^)]*\)/g, " ");
  const senses = withoutParens
    .split("/")
    .map((s) => s.replace(/\s+/g, " ").trim().replace(/[?!.,;:]+$/g, "").trim())
    .filter(Boolean);

  const candidates = new Set<string>();
  for (const sense of senses) {
    const stripped = sense.replace(ENGLISH_LEADING_FRAME_RE, "").trim();
    const chosen =
      stripped.length >= 3 && !ENGLISH_STOP_ONLY.has(stripped.toLowerCase())
        ? stripped
        : sense.length >= 3
          ? sense
          : "";
    if (!chosen) continue;
    candidates.add(chosen);
  }

  if (candidates.size === 0) return cleanSentence;

  // Mask longest senses first so multi-word idioms blank cleanly before single words.
  const ordered = Array.from(candidates).sort((a, b) => b.length - a.length);
  let masked = cleanSentence.replace(/[’']/g, "'");
  let changed = false;
  for (const cand of ordered) {
    const re = new RegExp(buildEnglishSensePattern(cand), "gi");
    const next = masked.replace(re, "___");
    if (next !== masked) {
      masked = next;
      changed = true;
    }
  }
  if (!changed) return cleanSentence;
  // Restore original sentence casing/apostrophe style wasn't harmed; collapse adjacent blanks.
  return masked.replace(/___(?:\s+___)+/g, "___");
}

/**
 * Finds the starting token index of an exact contiguous multi-word chunk match
 * inside a tokenized sentence, using the track's normalized token comparator.
 */
export function findExactContiguousMatchIndex(
  sentenceTokens: string[],
  chunkTokens: string[],
  normalize: (token: string) => string
): number {
  if (chunkTokens.length === 0 || chunkTokens.length > sentenceTokens.length) return -1;
  const target = chunkTokens.map(normalize);
  if (target.some((t) => !t)) return -1;
  for (let i = 0; i <= sentenceTokens.length - target.length; i += 1) {
    let matches = true;
    for (let j = 0; j < target.length; j += 1) {
      if (normalize(sentenceTokens[i + j]!) !== target[j]) {
        matches = false;
        break;
      }
    }
    if (matches) return i;
  }
  return -1;
}

/**
 * Strips English translation spoilers from `cloze` option buttons while
 * keeping target script + optional transliteration (`sublabel`) intact.
 */
export function buildClozeOptionDisplay(params: {
  option: ExerciseOption;
  showTranslit: boolean;
}): {
  primaryText: string;
  sublabel: string | null;
} {
  const { option, showTranslit } = params;
  const primaryText = option.arabic ?? option.label;
  const sublabel = showTranslit && option.arabic && option.sublabel ? option.sublabel : null;
  return { primaryText, sublabel };
}

/**
 * Extracts 2-4 compact key vocabulary items from a dialogue's turns for a
 * 1-screen pre-dialogue micro-intro ("Key words you'll hear").
 */
export function extractDialoguePreviewWords(
  turns: Array<{
    speaker: "npc" | "user";
    ar: string;
    plain?: string;
    tr: string;
    en: string;
    choices?: Array<{ ar: string; tr: string; en: string; isBest?: boolean }>;
  }>,
  maxItems = 4
): Array<{ ar: string; tr: string; en: string }> {
  const out: Array<{ ar: string; tr: string; en: string }> = [];
  const seen = new Set<string>();

  const pushCandidate = (cand: { ar: string; tr: string; en: string }) => {
    if (out.length >= maxItems) return;
    const arClean = cand.ar.trim();
    const enClean = cand.en.trim();
    if (!arClean || !enClean) return;
    const key = arClean.replace(/[\u064B-\u065F\u0670\u0640،؛؟,.!?]/g, "").toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push({ ar: arClean, tr: cand.tr.trim(), en: enClean });
  };

  // Prefer concise lines (<= 5 words) from NPC openings and best user replies
  const candidates: Array<{ ar: string; tr: string; en: string; wordCount: number; priority: number }> = [];
  for (let i = 0; i < turns.length; i += 1) {
    const t = turns[i]!;
    const wc = t.ar.trim().split(/\s+/).filter(Boolean).length;
    if (wc >= 1 && wc <= 6) {
      candidates.push({
        ar: t.ar,
        tr: t.tr,
        en: t.en,
        wordCount: wc,
        priority: t.speaker === "npc" ? (i === 0 ? 0 : 1) : 2,
      });
    }
    if (t.choices) {
      const best = t.choices.find((c) => c.isBest);
      if (best) {
        const bwc = best.ar.trim().split(/\s+/).filter(Boolean).length;
        if (bwc >= 1 && bwc <= 6) {
          candidates.push({
            ar: best.ar,
            tr: best.tr,
            en: best.en,
            wordCount: bwc,
            priority: 1,
          });
        }
      }
    }
  }

  candidates.sort((a, b) => a.priority - b.priority || a.wordCount - b.wordCount);
  for (const c of candidates) pushCandidate(c);
  return out;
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

function tokenizeForTiles(pack: LanguagePack, text: string): string[] {
  return pack.scriptAdapter.tokenizeTiles
    ? pack.scriptAdapter.tokenizeTiles(text)
    : pack.scriptAdapter.tokenizeSentence(text);
}

function makeDedupeKeys(trackId?: TrackId): (item: LexemeRow) => string[] {
  const pack = getPackForTrack(trackId);
  return (item: LexemeRow) => [
    `en:${item.translationEn.trim().toLowerCase()}`,
    `ar:${pack.scriptAdapter.normalizeForComparison(item.arabicPlain || item.arabicVoweled)}`,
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

export function normalizePromptText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\p{P}\p{S}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Returns the secondary instruction line to render above an exercise prompt,
 * or `null` when it is redundant for the card kind or duplicates `promptEn`.
 */
export function getVisiblePromptQuestion(item: {
  kind: ExerciseItem["kind"];
  promptQuestion?: string | null;
  promptEn?: string | null;
}): string | null {
  switch (item.kind) {
    case "teach_card":
    case "meaning_choice":
    case "arabic_choice":
    case "contrast_pick":
    case "verb_drill":
    case "audio_first_pick":
    case "minimal_pair_snipe":
    case "dictation_arabizi":
    case "dictation":
    case "tile_build":
    case "morphology_snap":
    case "clitic_surgery":
    case "register_swap":
      return null;
    case "type_arabizi":
      return "Type how it sounds";
    case "type_arabic":
      return "Type in Arabic";
    default: {
      const cleaned =
        item.promptQuestion
          ?.replace(/\s*\(press \? for a nudge\)/gi, "")
          .replace(/\s*\(hint:\s*Tab\)/gi, "")
          .replace(/\s*\(harakat optional\)/gi, "")
          .replace(/:\s*$/, "")
          .trim() || null;
      if (!cleaned) return null;
      if (item.promptEn && normalizePromptText(cleaned) === normalizePromptText(item.promptEn)) {
        return null;
      }
      return cleaned;
    }
  }
}

const DEFINITE_ARTICLE_MORPHEMES = new Set(["الـ", "الْـ", "ال", "الْ"]);
const DEFINITE_ARTICLE_PROMPT_RE =
  /\b(moon[- ]letter|sun[- ]letter|definite article|el-|il-)\b|الْ?ـ/i;
const DUAL_PROMPT_RE = /\bdual\b/i;
const FUTURE_PROMPT_RE = /\bfuture\b/i;

/**
 * Some curriculum definite-article (`el-` / moon- & sun-letter) drills are
 * stored under `drillKind: "suffix_snap"`. Detect them so we never attach the
 * unrelated "Suffix Snapping" pronoun-ending banner.
 */
export function isDefiniteArticleDrill(
  drill: Pick<MorphologyRow, "drillKind" | "promptEn" | "morphemes">
): boolean {
  if (drill.drillKind !== "suffix_snap") return false;
  if (drill.morphemes.some((m) => DEFINITE_ARTICLE_MORPHEMES.has(m.trim()))) return true;
  return DEFINITE_ARTICLE_PROMPT_RE.test(drill.promptEn);
}

/**
 * Dual-noun drills (`-een` / `-ayn`) are stored under `drillKind: "suffix_snap"`
 * where the generic "Suffix Snapping" pronoun-ending banner would mislead learners.
 */
export function isDualDrill(
  drill: Pick<MorphologyRow, "drillKind" | "promptEn" | "morphemes">
): boolean {
  if (drill.drillKind !== "suffix_snap") return false;
  return DUAL_PROMPT_RE.test(drill.promptEn);
}

/**
 * Future-particle drills (`ra7` / `ra7` + verb) are stored under
 * `drillKind: "prefix_conjugate"` where the "Present-Tense Prefix" banner
 * contradicts the drill.
 */
export function isFutureDrill(
  drill: Pick<MorphologyRow, "drillKind" | "promptEn" | "morphemes">
): boolean {
  if (drill.drillKind !== "prefix_conjugate") return false;
  return FUTURE_PROMPT_RE.test(drill.promptEn);
}

/**
 * Resolves the rule intro banner for a morphology drill, returning `undefined`
 * when no banner accurately matches the drill's concept.
 */
export function resolveMorphRuleIntro(
  drill: Pick<MorphologyRow, "drillKind" | "promptEn" | "morphemes">,
  dialectId: TrackId
): ExerciseItem["grammarRuleIntro"] {
  if (isDefiniteArticleDrill(drill) || isDualDrill(drill) || isFutureDrill(drill)) {
    return undefined;
  }
  const pack = getPackForTrack(dialectId);
  const packRuleDef = pack.morphology?.morphRuleIntros?.[drill.drillKind];
  const ruleDef = MORPH_RULE_INTROS[drill.drillKind];
  const exPair =
    packRuleDef?.examples[dialectId] ??
    (dialectId === "shami" ? ruleDef?.shamiEx : ruleDef?.algEx);
  const introMeta = packRuleDef ?? ruleDef;
  if (!introMeta || !exPair) return undefined;
  return {
    kind: drill.drillKind,
    title: introMeta.title,
    summary: introMeta.summary,
    exampleAr: exPair[0],
    exampleTr: exPair[1],
  };
}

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
  harakatMode: "adaptive" | "full" | "plain",
  trackId?: TrackId
) {
  const pack = getPackForTrack(trackId);
  if (pack.scriptAdapter.applyDisplayFade) {
    return pack.scriptAdapter.applyDisplayFade(
      item.arabicVoweled,
      item.arabicPlain,
      harakatStage,
      harakatMode
    );
  }
  return item.arabicVoweled;
}

function buildGenericProgressiveHints(target: string): {
  nudge: string;
  skeleton: string;
  full: string;
} {
  const full = target.trim();
  const words = full.split(/\s+/).filter(Boolean);
  const firstWord = words[0] ?? "";
  const startChunk = firstWord.slice(0, Math.min(2, firstWord.length));
  const wordLabel = words.length === 1 ? "1 word" : `${words.length} words`;
  const skeleton = words
    .map((w) => {
      if (w.length <= 2) return w[0] + "_".repeat(Math.max(0, w.length - 1));
      const keepStart = w.slice(0, 1);
      const keepEnd = w.length >= 4 ? w.slice(-1) : "";
      const middle = "_".repeat(Math.max(1, w.length - keepStart.length - keepEnd.length));
      return `${keepStart}${middle}${keepEnd}`;
    })
    .join(" ");

  return {
    nudge: `Starts with "${startChunk}…" · ${wordLabel}`,
    skeleton,
    full,
  };
}

function makeHintMeta(
  arabicVoweled: string,
  translit: string | undefined,
  dialectId: TrackId,
  targetScript?: "latin" | "arabic" | "cyrillic"
) {
  const pack = getPackForTrack(dialectId);
  if (!pack.features.hasArabizi) {
    const hintTarget = arabicVoweled.trim() || translit?.trim() || "";
    if (!hintTarget) return {};
    const inferredScript: "latin" | "arabic" | "cyrillic" =
      targetScript ??
      (pack.script === "arabic" ? "arabic" : pack.script === "cyrillic" ? "cyrillic" : "latin");
    return {
      hintLevels:
        inferredScript === "latin"
          ? buildGenericProgressiveHints(hintTarget)
          : buildScriptProgressiveHints(hintTarget, inferredScript),
    };
  }
  if (targetScript === "arabic" && arabicVoweled.trim()) {
    return {
      hintLevels: buildScriptProgressiveHints(arabicVoweled, "arabic"),
    };
  }
  if (!translit) return {};
  const arDialect: DialectId = dialectId === "shami" ? "shami" : "algerian";
  const legend = getArabiziLegend(arabicVoweled, translit);
  return {
    arabiziLegend: legend.length > 0 ? legend : undefined,
    hintLevels: buildProgressiveHints({
      arabicVoweled,
      translit,
      dialectId: arDialect,
      targetScript: targetScript ?? "latin",
    }),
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
  const pack = getPackForTrack(trackId);
  const { features } = pack;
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
    case "type_arabic":
      return pack.script === "arabic";
    case "type_target":
    case "dictation":
      return true;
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
  cardStates?: Array<{ skill: string; stability: number; reps: number }>;
  interleaveDistractors?: boolean;
}): ExerciseItem {
  const {
    item,
    pool,
    dialectId,
    stageNumber = 1,
    harakatStage,
    harakatMode,
    index,
    cardStates,
    interleaveDistractors = false,
  } = params;
  const itemContrastGroupId = resolveContrastGroupId(item);
  const pack = getPackForTrack(dialectId);
  const effectiveStage =
    pack.features.hasHarakatFading && stageNumber >= 4 ? Math.max(2, harakatStage) : harakatStage;
  const displayAr = makeDisplayArabic(item, effectiveStage, harakatMode, dialectId);
  const words = tokenizeForTiles(pack, item.arabicVoweled);
  const exampleWords = item.exampleAr ? tokenizeForTiles(pack, item.exampleAr) : [];
  const normalizeCmp = (w: string) => pack.scriptAdapter.normalizeForComparison(w);
  const clozeLengthEligible =
    Boolean(item.exampleAr) &&
    words.length >= 1 &&
    words.length <= 3 &&
    exampleWords.length >= 3 &&
    exampleWords.length > words.length;
  const clozeMatchIdx = clozeLengthEligible
    ? findExactContiguousMatchIndex(exampleWords, words, normalizeCmp)
    : -1;
  const canExactCloze = clozeLengthEligible && clozeMatchIdx >= 0;

  const typingKind: ExerciseKind = pack.features.hasArabizi ? "type_arabizi" : "type_target";
  const nativeTypingKind: ExerciseKind = pack.features.hasArabizi ? "type_arabic" : "type_target";
  let kind: ExerciseKind;
  if (params.forceKind) {
    if (!isExerciseKindSupported(dialectId, params.forceKind)) {
      kind =
        params.forceKind === "dictation_arabizi"
          ? "dictation"
          : typingKind;
    } else {
      kind = params.forceKind;
    }
    // Never force a broken cloze when the single target word isn't in exampleAr
    if (kind === "cloze" && !canExactCloze) {
      kind = words.length >= 2 && words.length <= 8 ? "tile_build" : typingKind;
    }
  } else if (stageNumber <= 1) {
    const roll = index % 4;
    if (roll === 0) kind = "meaning_choice";
    else if (roll === 1) kind = "arabic_choice";
    else if (roll === 2 && words.length >= 2 && words.length <= 7) kind = "tile_build";
    else kind = typingKind;
  } else if (stageNumber === 2) {
    const roll = index % 5;
    if (roll === 0) kind = "arabic_choice";
    else if (roll === 1) kind = typingKind;
    else if (roll === 2 && words.length >= 2 && words.length <= 7) kind = "tile_build";
    else if (roll === 3 && canExactCloze) kind = "cloze";
    else kind = "meaning_choice";
  } else if (stageNumber === 3) {
    // Per-word mastery ladder: pick exercise kind from the item's weakest/missing FSRS axis when available
    if (cardStates && cardStates.length >= 0) {
      const bySkill = new Map(cardStates.map((c) => [c.skill, c]));
      const scoreAxis = (skillName: string) => {
        const c = bySkill.get(skillName);
        if (!c || c.reps === 0) return -1;
        return c.stability;
      };
      const candidates: Array<{ skill: string; score: number }> = [
        { skill: "recognition", score: scoreAxis("recognition") },
        { skill: "production", score: scoreAxis("production") },
        { skill: "listening", score: scoreAxis("listening") },
      ];
      if (pack.features.hasHarakatFading) {
        candidates.push({ skill: "reading_plain", score: scoreAxis("reading_plain") });
      }
      candidates.sort((a, b) => a.score - b.score);
      const weakest = candidates[0]?.skill;
      if (weakest === "listening" && isExerciseKindSupported(dialectId, "audio_first_pick")) {
        kind = "audio_first_pick";
      } else if (weakest === "reading_plain") {
        kind = canExactCloze ? "cloze" : index % 2 === 0 ? typingKind : "meaning_choice";
      } else if (weakest === "recognition") {
        kind = index % 2 === 0 ? "arabic_choice" : "meaning_choice";
      } else if (weakest === "production") {
        if (words.length >= 2 && words.length <= 8) kind = "tile_build";
        else if (index % 3 === 1 && isExerciseKindSupported(dialectId, nativeTypingKind)) {
          kind = nativeTypingKind;
        } else {
          kind = typingKind;
        }
      } else {
        const roll = index % 5;
        if (roll === 0 && canExactCloze) kind = "cloze";
        else if (roll === 1) kind = typingKind;
        else if (roll === 2 && words.length >= 2 && words.length <= 8) kind = "tile_build";
        else if (roll === 3) kind = nativeTypingKind;
        else kind = "arabic_choice";
      }
    } else {
      const roll = index % 5;
      if (roll === 0 && canExactCloze) kind = "cloze";
      else if (roll === 1) kind = typingKind;
      else if (roll === 2 && words.length >= 2 && words.length <= 8) kind = "tile_build";
      else if (roll === 3) kind = nativeTypingKind;
      else kind = "arabic_choice";
    }
  } else {
    const roll = index % 4;
    if (roll === 0) kind = typingKind;
    else if (roll === 1 && words.length >= 2 && words.length <= 8) kind = "tile_build";
    else if (roll === 2 && canExactCloze) kind = "cloze";
    else kind = "meaning_choice";
  }

  const baseId = `${item.id}:${kind}:${index}:${Date.now().toString(36).slice(-4)}`;
  const hintTargetScript: "latin" | "arabic" | "cyrillic" =
    kind === "type_arabic"
      ? "arabic"
      : kind === "type_target"
        ? pack.script === "arabic"
          ? "arabic"
          : pack.script === "cyrillic"
            ? "cyrillic"
            : "latin"
        : "latin";
  const hintMeta = makeHintMeta(item.arabicVoweled, item.translit[0], dialectId, hintTargetScript);
  const dedupeFn = makeDedupeKeys(dialectId);

  if (kind === "meaning_choice") {
    const targetLen = item.translationEn.trim().length;
    const distractors = pickDistractors(
      pool,
      item.id,
      3,
      (c) => c.pos === item.pos,
      dedupeFn,
      new Set(dedupeFn(item)),
      (cands) =>
        interleaveDistractors
          ? prioritizeCompetingContrastDistractors(cands, itemContrastGroupId, (items) =>
              orderByEnglishLengthProximity(items, targetLen)
            )
          : orderByEnglishLengthProximity(cands, targetLen)
    );
    const options: ExerciseOption[] = shuffle([item, ...distractors]).map((c, optIdx) => ({
      id: `${baseId}:opt:${optIdx}:${c.id}`,
      label: c.translationEn,
      isCorrect: c.id === item.id,
    }));
    const isPlainReading =
      pack.features.hasHarakatFading && (effectiveStage >= 2 || harakatMode === "plain");
    return {
      id: baseId,
      kind,
      skill: isPlainReading ? "reading_plain" : "recognition",
      dialectId,
      lexemeId: item.id,
      contrastGroupId: itemContrastGroupId,
      promptBadge: isPlainReading ? "Plain Reading" : "Meaning",
      promptQuestion: pack.features.hasHarakatFading
        ? "What does this mean in spoken speech?"
        : `What does this mean in ${getTrackMeta(dialectId).shortName}?`,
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
      invisibleInkEligible: pack.features.hasHarakatFading,
      source: (item.source as ExerciseItem["source"]) ?? "speaq",
      regionNote: item.regionNote,
      exampleAr: item.exampleAr,
      exampleTr: item.exampleTr,
      exampleEn: item.exampleEn,
    };
  }

  if (kind === "arabic_choice") {
    const normalizeLen = (text: string) =>
      pack.scriptAdapter.normalizeForComparison(text).replace(/\s+/g, "").length;
    const targetLen = normalizeLen(item.arabicPlain || item.arabicVoweled);
    const distractors = pickDistractors(
      pool,
      item.id,
      3,
      (c) => c.pos === item.pos,
      dedupeFn,
      new Set(dedupeFn(item)),
      (cands) =>
        interleaveDistractors
          ? prioritizeCompetingContrastDistractors(cands, itemContrastGroupId, (items) =>
              orderByTargetLengthProximity(items, targetLen, normalizeLen)
            )
          : orderByTargetLengthProximity(cands, targetLen, normalizeLen)
    );
    const options: ExerciseOption[] = shuffle([item, ...distractors]).map((c, optIdx) => ({
      id: `${baseId}:opt:${optIdx}:${c.id}`,
      label: c.translationEn,
      arabic: makeDisplayArabic(c, effectiveStage, harakatMode, dialectId),
      arabicPlain: c.arabicPlain,
      isCorrect: c.id === item.id,
    }));
    const targetLabel = pack.features.nativeScriptLabel ?? getTrackMeta(dialectId).shortName;
    return {
      id: baseId,
      kind,
      skill: "recognition",
      dialectId,
      lexemeId: item.id,
      contrastGroupId: itemContrastGroupId,
      promptBadge: `Pick ${targetLabel}`,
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
      pack.scriptAdapter.applyDisplayFade
        ? pack.scriptAdapter.applyDisplayFade(
            w,
            pack.scriptAdapter.stripDiacritics(w),
            effectiveStage,
            harakatMode
          )
        : w
    );
    const seenTilePlain = new Set(
      expectedOrder.map((w) => pack.scriptAdapter.normalizeForComparison(w))
    );
    const distractorWords: string[] = [];
    for (const cand of shuffle(pool)) {
      if (distractorWords.length >= 3) break;
      if (cand.id === item.id) continue;
      if (tokenizeForTiles(pack, cand.arabicVoweled).length !== 1) continue;
      const disp = makeDisplayArabic(cand, effectiveStage, harakatMode, dialectId);
      const plainKey = pack.scriptAdapter.normalizeForComparison(
        cand.arabicPlain || cand.arabicVoweled
      );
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
      promptQuestion: `Build this in ${getTrackMeta(dialectId).shortName} (${pack.dir === "rtl" ? "right to left" : "left to right"}):`,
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
    const blankIdx = clozeMatchIdx;
    const blankTokens = exampleWords.slice(blankIdx, blankIdx + words.length);
    const blankWordFull = blankTokens.join(" ");
    const fadeToken = (w: string) =>
      pack.scriptAdapter.applyDisplayFade
        ? pack.scriptAdapter.applyDisplayFade(
            w,
            pack.scriptAdapter.stripDiacritics(w),
            effectiveStage,
            harakatMode
          )
        : w;
    const blankDisplay = blankTokens.map(fadeToken).join(" ");
    const before = exampleWords.slice(0, blankIdx).map(fadeToken).join(" ");
    const after = exampleWords.slice(blankIdx + words.length).map(fadeToken).join(" ");

    const blankPlain = blankTokens.map((w) => pack.scriptAdapter.stripDiacritics(w)).join(" ");
    const arDialect: DialectId = dialectId === "shami" ? "shami" : "algerian";
    const blankTrFallback = pack.features.hasArabizi
      ? item.translit[0] ??
        blankTokens
          .map((w) => generateTokenSolutions(buildTokens(w, {}, arDialect), 1)[0] ?? "")
          .filter(Boolean)
          .join(" ")
      : item.translit[0] ?? blankPlain;
    // Only run target-length balancing after matching POS + word count to keep cloze fast.
    const normalizeLen = (text: string) =>
      pack.scriptAdapter.normalizeForComparison(text).replace(/\s+/g, "").length;
    const targetLen = normalizeLen(blankPlain || blankWordFull);
    const distractors = pickDistractors(
      pool,
      item.id,
      3,
      (c) => {
        if (c.pos !== item.pos) return false;
        const approxWords = c.arabicVoweled.trim().split(/\s+/).length;
        if (Math.abs(approxWords - words.length) > 1) return false;
        return tokenizeForTiles(pack, c.arabicVoweled).length === words.length;
      },
      dedupeFn,
      new Set([
        `ar:${pack.scriptAdapter.normalizeForComparison(blankPlain)}`,
        ...dedupeFn(item),
      ]),
      (cands) => orderByTargetLengthProximity(cands, targetLen, normalizeLen)
    ).map((c, optIdx) => ({
      id: `${baseId}:opt:d:${optIdx}:${c.id}`,
      // No English spoiler label on cloze options — forces real target-script comprehension
      label: "",
      arabic: makeDisplayArabic(c, effectiveStage, harakatMode, dialectId),
      arabicPlain: c.arabicPlain,
      sublabel: c.translit[0] ?? undefined,
      isCorrect: false,
    }));

    const options: ExerciseOption[] = shuffle([
      {
        id: `${baseId}:opt:correct:${item.id}`,
        label: "",
        arabic: blankDisplay,
        arabicPlain: blankPlain,
        sublabel: blankTrFallback || undefined,
        isCorrect: true,
      },
      ...distractors,
    ]);

    return {
      id: baseId,
      kind: "cloze",
      skill: pack.features.hasHarakatFading && effectiveStage >= 2 ? "reading_plain" : "recognition",
      dialectId,
      lexemeId: item.id,
      promptBadge: "Fill the Gap",
      promptQuestion: "",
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

  if (kind === "dictation" || (kind === "dictation_arabizi" && pack.features.hasArabizi)) {
    return buildDictationExercise({
      item,
      dialectId,
      index,
      harakatStage: effectiveStage,
    });
  }

  if (kind === "type_arabic" && pack.script === "arabic") {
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

  if (kind === "type_target" || !pack.features.hasArabizi) {
    const targetLabel = pack.features.nativeScriptLabel ?? getTrackMeta(dialectId).shortName;
    return {
      id: baseId,
      kind: "type_target",
      skill: "production",
      dialectId,
      lexemeId: item.id,
      promptBadge: `Type ${targetLabel}`,
      promptQuestion: pack.features.hasTranslitMode
        ? `Type this in ${targetLabel} or ${pack.features.translitLabel ?? "Latin"}:`
        : `Type this in ${targetLabel}:`,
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
  /** When true (Stage 3+), emits a typed conjugation prompt instead of MCQ */
  preferTyped?: boolean;
}): ExerciseItem | null {
  const {
    verb,
    dialectId,
    index,
    harakatMode,
    allowedTenses,
    preferTyped = false,
  } = params;
  const pack = getPackForTrack(dialectId);
  const pronounLabels = pack.morphology?.pronounLabels ?? PRONOUN_LABELS;
  const fadeVerbForm = (ar: string, plain: string) =>
    pack.scriptAdapter.applyDisplayFade
      ? pack.scriptAdapter.applyDisplayFade(ar, plain, 0, harakatMode)
      : ar;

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

  const baseVerbId = `verb:${verb.id}:${tense}:${pronoun}:${index}`;
  const targetDisplay = fadeVerbForm(target.ar, target.plain);

  if (preferTyped) {
    return {
      id: baseVerbId,
      kind: "verb_drill",
      skill: "production",
      dialectId,
      lexemeId: verb.lexemeId ?? verb.id,
      cardKind: "drill",
      cardSubtype: "verb_drill",
      cardKey: formatDrillCardKey("verb_drill", verb.id),
      cardRefId: verb.id,
      promptBadge: `Type Verb · ${TENSE_LABELS[tense] ?? tense}`,
      promptQuestion: `Conjugate "${verb.meaningEn}" for ${pronounLabels[pronoun] ?? pronoun}`,
      promptArabic: verb.lemmaAr,
      promptArabicPlain: verb.lemmaPlain,
      promptArabicFull: verb.lemmaAr,
      promptEn: verb.meaningEn,
      grammarNote: verb.notes ?? undefined,
      harakatStage: 0,
      expectedArabic: target.ar,
      expectedPlain: target.plain,
      expectedTranslit: [target.tr],
      expectedEn: `${pronounLabels[pronoun] ?? pronoun} — ${verb.meaningEn}`,
      ...makeHintMeta(target.ar, target.tr, dialectId),
      verbMeta: {
        lemmaAr: verb.lemmaAr,
        meaningEn: verb.meaningEn,
        pronounLabel: pronounLabels[pronoun] ?? pronoun,
        tenseLabel: TENSE_LABELS[tense] ?? tense,
      },
      invisibleInkEligible: false,
      source: "speaq",
    };
  }

  const confusableTenses: Record<string, string[]> = {
    present: ["past", "negatedPresent", "imperative", "participle"],
    past: ["present", "negatedPast", "participle", "imperative"],
    negatedPresent: ["negatedPast", "present", "past", "imperative"],
    negatedPast: ["negatedPresent", "past", "present", "imperative"],
    imperative: ["present", "negatedPresent", "past", "participle"],
    participle: ["present", "past", "negatedPresent", "negatedPast"],
  };

  const seenPlains = new Set<string>([target.plain]);
  const toOption = (t: string, p: string, form: { ar: string; plain: string }): ExerciseOption => ({
    id: `${verb.id}-${t}-${p}`,
    label: `${pronounLabels[p] ?? p} · ${TENSE_LABELS[t] ?? t}`,
    arabic: fadeVerbForm(form.ar, form.plain),
    arabicPlain: form.plain,
    isCorrect: false,
  });

  // 1) Same target tense, different pronouns (prevents gaming tense/negation morphology)
  const sameTenseCandidates: ExerciseOption[] = [];
  for (const [p, form] of Object.entries(forms)) {
    if (p === pronoun || seenPlains.has(form.plain)) continue;
    seenPlains.add(form.plain);
    sameTenseCandidates.push(toOption(tense, p, form));
  }

  // 2) At most 1 confusable-tense distractor for the same pronoun (negated pairs stay negated!)
  const confusableSamePronoun: ExerciseOption[] = [];
  const otherConfusableTenses = (confusableTenses[tense] ?? []).filter((t) => tenses.includes(t as typeof tense));
  for (const t of otherConfusableTenses) {
    const fMap = verb.conjugations[t as keyof typeof verb.conjugations];
    const form = fMap?.[pronoun];
    if (!form || seenPlains.has(form.plain)) continue;
    seenPlains.add(form.plain);
    confusableSamePronoun.push(toOption(t, pronoun, form));
  }

  // 3) Emergency fallback only if same-tense + same-pronoun cannot reach 3 distractors
  const fallbackCandidates: ExerciseOption[] = [];
  for (const t of otherConfusableTenses) {
    const fMap = verb.conjugations[t as keyof typeof verb.conjugations];
    if (!fMap) continue;
    for (const [p, form] of Object.entries(fMap)) {
      if (seenPlains.has(form.plain)) continue;
      seenPlains.add(form.plain);
      fallbackCandidates.push(toOption(t, p, form));
    }
  }

  const shuffledSameTense = shuffle(sameTenseCandidates);
  const shuffledFallback = shuffle(fallbackCandidates);
  const chosen: ExerciseOption[] = [];
  chosen.push(...shuffledSameTense.slice(0, 2));
  if (chosen.length < 3 && confusableSamePronoun.length > 0) {
    // Prefer the closest confusable tense (e.g., negatedPresent <-> negatedPast)
    chosen.push(confusableSamePronoun[0]!);
  }
  for (const extra of shuffledSameTense.slice(2)) {
    if (chosen.length >= 3) break;
    chosen.push(extra);
  }
  for (const extra of confusableSamePronoun.slice(1)) {
    if (chosen.length >= 3) break;
    chosen.push(extra);
  }
  for (const extra of shuffledFallback) {
    if (chosen.length >= 3) break;
    chosen.push(extra);
  }

  const distractors = chosen.slice(0, 3);
  if (distractors.length < 2) return null;

  const options: ExerciseOption[] = shuffle([
    {
      id: `${baseVerbId}:opt:correct`,
      label: `${pronounLabels[pronoun] ?? pronoun} · ${TENSE_LABELS[tense] ?? tense}`,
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
    cardKind: "drill",
    cardSubtype: "verb_drill",
    cardKey: formatDrillCardKey("verb_drill", verb.id),
    cardRefId: verb.id,
    promptBadge: `Verb · ${TENSE_LABELS[tense] ?? tense}`,
    promptQuestion: `Pick "${verb.meaningEn}" for ${pronounLabels[pronoun] ?? pronoun}`,
    promptArabic: verb.lemmaAr,
    promptArabicPlain: verb.lemmaPlain,
    promptArabicFull: verb.lemmaAr,
    promptEn: verb.meaningEn,
    grammarNote: verb.notes ?? undefined,
    harakatStage: 0,
    expectedArabic: target.ar,
    expectedPlain: target.plain,
    expectedTranslit: [target.tr],
    expectedEn: `${pronounLabels[pronoun] ?? pronoun} — ${verb.meaningEn}`,
    options,
    ...makeHintMeta(target.ar, target.tr, dialectId),
    verbMeta: {
      lemmaAr: verb.lemmaAr,
      meaningEn: verb.meaningEn,
      pronounLabel: pronounLabels[pronoun] ?? pronoun,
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

  const safePromptEn =
    maskMorphologyHint(drill.promptEn, drill.resultTr, drill.resultAr, drill.resultPlain) ??
    drill.promptEn;
  const safeStemAr =
    maskMorphologyHint(drill.stemAr, drill.resultTr, drill.resultAr, drill.resultPlain) ??
    drill.stemAr;
  const baseHints = makeHintMeta(drill.resultAr, drill.resultTr, dialectId);

  return {
    id: `morph:${drill.id}:${index}:${Date.now().toString(36).slice(-4)}`,
    kind: "morphology_snap",
    skill: "production",
    dialectId,
    lexemeId: drill.id,
    promptBadge: reinforcementSource === "remedial_burst" ? `Repair · ${kindLabel}` : kindLabel,
    promptQuestion: "",
    promptEn: safePromptEn,
    grammarNote: drill.explanation,
    memoryTip: drill.memoryTip ?? null,
    harakatStage: 0,
    expectedArabic: drill.resultAr,
    expectedPlain: drill.resultPlain,
    expectedTranslit: [drill.resultTr],
    expectedEn: safePromptEn,
    tiles,
    expectedTileOrder: drill.morphemes,
    ...baseHints,
    ...(baseHints.hintLevels
      ? {
          hintLevels: {
            nudge:
              maskMorphologyHint(
                baseHints.hintLevels.nudge,
                drill.resultTr,
                drill.resultAr,
                drill.resultPlain
              ) ?? "Start with the rightmost piece (←).",
            skeleton: baseHints.hintLevels.skeleton,
            full: baseHints.hintLevels.full,
          },
        }
      : {}),
    grammarRuleIntro: includeRuleIntro
      ? resolveMorphRuleIntro(drill, dialectId)
      : undefined,
    morphMeta: {
      drillKind: drill.drillKind,
      stemAr: safeStemAr,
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
  const pack = getPackForTrack(dialectId);
  const exampleWordCount = item.exampleAr ? tokenizeForTiles(pack, item.exampleAr).length : 0;
  const useExample =
    Boolean(item.exampleAr && item.exampleEn) && unitNumber >= 4 && exampleWordCount > 0 && exampleWordCount <= 6;
  const expAr = useExample ? item.exampleAr! : item.arabicVoweled;
  const expPlain = useExample
    ? (item.examplePlain ?? pack.scriptAdapter.stripDiacritics(expAr))
    : item.arabicPlain;
  const expTr = useExample && item.exampleTr ? [item.exampleTr] : item.translit;
  const expEn = useExample ? item.exampleEn! : item.translationEn;
  const dialectLabel = getTrackMeta(dialectId).shortName;
  const scriptHint = pack.features.hasArabizi
    ? " (Arabic or Arabizi)"
    : pack.features.hasTranslitMode
      ? ` (${pack.features.nativeScriptLabel ?? "Native"} or ${pack.features.translitLabel ?? "Latin"})`
      : "";

  return {
    id: `free:${item.id}:${index}`,
    kind: "free_translate",
    skill: "production",
    dialectId,
    lexemeId: item.id,
    contrastGroupId: resolveContrastGroupId(item),
    promptBadge: unitNumber <= 2 ? "Free Recall" : "Production",
    promptQuestion: useExample
      ? `Say this in natural ${dialectLabel}${scriptHint}:`
      : `Recall & type in ${dialectLabel}${scriptHint}:`,
    promptEn: expEn,
    promptArabicFull: expAr,
    grammarNote: useExample ? `Key word: ${item.translationEn}` : (item.notes ?? undefined),
    literalGloss: useExample ? null : (item.literalGloss ?? null),
    harakatStage: pack.features.hasHarakatFading
      ? unitNumber <= 2
        ? 0
        : unitNumber === 3
          ? 1
          : 2
      : 0,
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
  const pack = getPackForTrack(dialectId);
  const tr = item.translit[0] ?? "";
  const legend = pack.features.hasArabizi ? getArabiziLegend(item.arabicVoweled, tr) : [];

  return {
    id: `teach:${item.id}:${index}`,
    kind: "teach_card",
    skill: "recognition",
    dialectId,
    lexemeId: item.id,
    promptBadge: "Learn",
    promptQuestion: pack.features.hasArabizi
      ? "Connect script, sound & meaning — no test yet:"
      : "See it, hear it, and lock in the meaning — no test yet:",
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
  const pack = getPackForTrack(dialectId);
  const targetLabel = pack.features.nativeScriptLabel ?? getTrackMeta(dialectId).shortName;
  const safePool = pool.length >= 4 ? pool : items;
  const out: ExerciseItem[] = [];
  let seqIdx = 0;

  // Step 1 & 2: Micro-waves of 2 items (Teach -> Meaning Check -> Reverse Pick)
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

    // Reverse target recognition for EVERY item in the pair (never skip pair[1]!)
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
        promptBadge: `Pick ${targetLabel}`,
        reinforcementSource: "current",
      });
    }
  }

  // Step 3: Gentle wrap-up check for EVERY word in the wave!
  // On Unit 0 (Lesson 1), avoid overwhelming beginners with cold Arabizi typing:
  // use audio_first_pick / arabic_choice / tile_build, with at most 1 gentle typing prompt
  // that includes the Arabizi legend.
  const typingKind: ExerciseKind = pack.features.hasArabizi ? "type_arabizi" : "type_target";
  let unit0TypingUsed = false;
  for (let wIdx = 0; wIdx < focus.length; wIdx += 1) {
    const item = focus[wIdx]!;
    const wordCount = tokenizeForTiles(pack, item.arabicVoweled).length;
    if (unitNumber === 0) {
      let wrapEx: ExerciseItem;
      if (wordCount >= 2) {
        wrapEx = {
          ...buildLexemeExercise({
            item,
            pool: safePool,
            dialectId,
            stageNumber: 1,
            harakatStage: 0,
            harakatMode: harakatMode === "plain" ? "plain" : "full",
            forceKind: "tile_build",
            index: seqIdx++,
          }),
          promptBadge: "Build It",
          reinforcementSource: "current",
        };
      } else if (!unit0TypingUsed && wIdx === focus.length - 1) {
        unit0TypingUsed = true;
        wrapEx = {
          ...buildLexemeExercise({
            item,
            pool: safePool,
            dialectId,
            stageNumber: 1,
            harakatStage: 0,
            harakatMode: harakatMode === "plain" ? "plain" : "full",
            forceKind: typingKind,
            index: seqIdx++,
          }),
          promptBadge: pack.features.hasArabizi ? "Try Typing" : `Type ${targetLabel}`,
          reinforcementSource: "current",
        };
      } else if (wIdx % 2 === 0 && isExerciseKindSupported(dialectId, "audio_first_pick")) {
        wrapEx = {
          ...buildAudioFirstExercise({
            item,
            pool: safePool,
            dialectId,
            harakatStage: 0,
            harakatMode: "full",
            index: seqIdx++,
            reinforcementSource: "current",
          }),
          promptBadge: "Ear Check",
        };
      } else {
        wrapEx = {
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
          promptBadge: `Pick ${targetLabel}`,
          reinforcementSource: "current",
        };
      }
      out.push(wrapEx);
    } else {
      const kind: ExerciseKind =
        wordCount >= 2
          ? "tile_build"
          : wIdx < 3
            ? typingKind
            : isExerciseKindSupported(dialectId, "audio_first_pick")
              ? "audio_first_pick"
              : "arabic_choice";
      if (kind === "audio_first_pick") {
        out.push({
          ...buildAudioFirstExercise({
            item,
            pool: safePool,
            dialectId,
            harakatStage: 0,
            harakatMode: "full",
            index: seqIdx++,
            reinforcementSource: "current",
          }),
          promptBadge: "Ear Check",
        });
      } else {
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
          promptBadge:
            kind === "tile_build"
              ? "Build It"
              : kind === typingKind
                ? pack.features.hasArabizi
                  ? "Type Sound"
                  : `Type ${targetLabel}`
                : `Pick ${targetLabel}`,
          reinforcementSource: "current",
        });
      }
    }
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
  interleaveDistractors?: boolean;
}): ExerciseItem {
  const {
    item,
    pool,
    dialectId,
    harakatStage = 0,
    harakatMode = "full",
    index,
    reinforcementSource = "current",
    interleaveDistractors = false,
  } = params;
  const baseId = `audio:${item.id}:${index}:${Date.now().toString(36).slice(-4)}`;
  const pack = getPackForTrack(dialectId);
  const dedupeFn = makeDedupeKeys(dialectId);
  const itemContrastGroupId = resolveContrastGroupId(item);
  const targetLen = item.translationEn.trim().length;
  const distractors = pickDistractors(
    pool,
    item.id,
    3,
    (c) => c.pos === item.pos,
    dedupeFn,
    new Set(dedupeFn(item)),
    (cands) =>
      interleaveDistractors
        ? prioritizeCompetingContrastDistractors(cands, itemContrastGroupId, (items) =>
            orderByEnglishLengthProximity(items, targetLen)
          )
        : orderByEnglishLengthProximity(cands, targetLen)
  );
  const options: ExerciseOption[] = shuffle([item, ...distractors]).map((c, optIdx) => ({
    id: `${baseId}:opt:${optIdx}:${c.id}`,
    label: c.translationEn,
    isCorrect: c.id === item.id,
  }));
  const displayAr = pack.scriptAdapter.applyDisplayFade
    ? pack.scriptAdapter.applyDisplayFade(
        item.arabicVoweled,
        item.arabicPlain,
        harakatStage,
        harakatMode
      )
    : item.arabicVoweled;

  return {
    id: baseId,
    kind: "audio_first_pick",
    skill: "listening",
    dialectId,
    lexemeId: item.id,
    contrastGroupId: itemContrastGroupId,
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
  const pack = getPackForTrack(dialectId);
  const isArabizi = pack.features.hasArabizi;
  const targetLabel = pack.features.nativeScriptLabel ?? getTrackMeta(dialectId).shortName;

  return {
    id: baseId,
    kind: isArabizi ? "dictation_arabizi" : "dictation",
    skill: "listening",
    dialectId,
    lexemeId: item.id,
    promptBadge: "Dictation",
    promptQuestion: isArabizi
      ? "Listen and transcribe what you hear in Arabizi:"
      : pack.features.hasTranslitMode
        ? `Listen and type what you hear (${targetLabel} or ${pack.features.translitLabel ?? "Latin"}):`
        : `Listen and type what you hear in ${targetLabel}:`,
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
  const pack = getPackForTrack(dialectId);

  type BuiltTurn = NonNullable<ExerciseItem["dialogueTurns"]>[number] & { hint?: string };
  const builtTurns: BuiltTurn[] = [];
  let userDecisions = 0;
  let lastBestUserTurn: ScenarioRow["turns"][number] | null = null;
  let firstUserTurn: ScenarioRow["turns"][number] | null = null;

  // Follow nextTurnId along the happy path instead of stitching recovery turns or mutually exclusive branches.
  const turnById = new Map(scenario.turns.map((t) => [t.id, t]));
  const hasGraphLinks = scenario.turns.some(
    (t) => Boolean(t.nextTurnId) || Boolean(t.choices?.some((c) => Boolean(c.nextTurnId)))
  );
  const visitedIds = new Set<string>();
  const pathTurns: ScenarioRow["turns"] = [];
  if (hasGraphLinks && scenario.turns.length > 0) {
    let cursor: ScenarioRow["turns"][number] | undefined = scenario.turns[0];
    while (cursor && !visitedIds.has(cursor.id) && pathTurns.length < scenario.turns.length + 2) {
      visitedIds.add(cursor.id);
      pathTurns.push(cursor);
      let nextId: string | undefined;
      if (cursor.speaker === "user" && cursor.choices && cursor.choices.length > 0) {
        const bestChoice = cursor.choices.find((c) => c.isBest) ?? cursor.choices[0];
        nextId = bestChoice?.nextTurnId ?? cursor.nextTurnId;
      } else {
        nextId = cursor.nextTurnId;
      }
      cursor = nextId ? turnById.get(nextId) : undefined;
    }
  } else {
    pathTurns.push(...scenario.turns);
  }

  for (let tIdx = 0; tIdx < pathTurns.length; tIdx += 1) {
    const turn = pathTurns[tIdx]!;
    if (turn.speaker === "user" && turn.choices && turn.choices.length >= 2) {
      if (userDecisions >= maxUserTurns) break;
      const hasBest = turn.choices.some((c) => c.isBest);
      const targetPlain = pack.scriptAdapter.normalizeForComparison(turn.plain);
      const options: ExerciseOption[] = shuffle(turn.choices).map((choice, cIdx) => {
        const isCorrect = hasBest
          ? choice.isBest
          : pack.scriptAdapter.normalizeForComparison(choice.plain) === targetPlain || cIdx === 0;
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
        hint: turn.hint,
        options,
      });
      if (!firstUserTurn) firstUserTurn = turn;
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
  const activeHintTurn = firstUserTurn ?? lastBestUserTurn;
  const previewVocab = extractDialoguePreviewWords(pathTurns, 4);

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
    dialoguePreviewVocab: previewVocab.length > 0 ? previewVocab : undefined,
    expectedArabic: lastBestUserTurn.ar,
    expectedPlain: lastBestUserTurn.plain,
    expectedTranslit: [lastBestUserTurn.tr],
    expectedEn: lastBestUserTurn.en,
    ...makeHintMeta(activeHintTurn.ar, activeHintTurn.tr, dialectId),
    ...(activeHintTurn.hint
      ? {
          hintLevels: {
            nudge: activeHintTurn.hint,
            skeleton:
              makeHintMeta(activeHintTurn.ar, activeHintTurn.tr, dialectId).hintLevels?.skeleton ??
              activeHintTurn.tr,
            full:
              makeHintMeta(activeHintTurn.ar, activeHintTurn.tr, dialectId).hintLevels?.full ??
              activeHintTurn.ar,
          },
        }
      : {}),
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
