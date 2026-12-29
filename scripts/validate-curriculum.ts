import fs from "node:fs";
import path from "node:path";
import type {
  ConjForm,
  DialectId,
  GrammarRule,
  ScenarioTurn,
  VerbConjugations,
} from "../src/db/schema";
import {
  hasHarakat,
  normalizeArabicForComparison,
  stripArabicDiacritics,
} from "../src/lib/arabic/translit";
import {
  ALGERIAN_EXCLUSIVE,
  FUSHA_MARKERS,
  SHAMI_EXCLUSIVE,
} from "../src/lib/arabic/phonology";

import { LANGUAGE_PACKS } from "../src/lib/languages/registry";
import type { LanguagePack } from "../src/lib/languages/types";
import { CONTRAST_PAIRS } from "../src/data/contrast-pairs";
import { MORPHOLOGY_DRILLS } from "../src/data/morphology";
import { READING_PASSAGES } from "../src/data/passages";
import {
  buildKnownLexicon,
  matchKnownToken,
  type KnownLexicon,
} from "../src/lib/curriculum/morph-match";

// ---------------------------------------------------------------------------
// Structural types (decoupled from local seed type names in data modules)
// ---------------------------------------------------------------------------

interface UnitLike {
  id: string;
  dialectId: string;
  unitNumber: number;
  slug: string;
  title: string;
}

interface GrammarNoteLike {
  id: string;
  dialectId: string;
  unitId?: string | null;
  slug: string;
  title: string;
  summary?: string;
  rules?: GrammarRule[];
}

interface SkillLike {
  id: string;
  unitId: string;
  dialectId: string;
  slug: string;
  title: string;
  grammarNoteId?: string | null;
}

interface LexemeLike {
  id: string;
  dialectId: string;
  unitId?: string | null;
  skillId?: string | null;
  kind?: string;
  arabicVoweled: string;
  arabicPlain: string;
  translit?: string[];
  translationEn: string;
  pos?: string;
  register?: string;
  exampleAr?: string | null;
  examplePlain?: string | null;
  exampleTr?: string | null;
  exampleEn?: string | null;
  notes?: string | null;
  a1Tier?: number;
}

interface VerbLike {
  id: string;
  dialectId: string;
  unitId?: string | null;
  lexemeId?: string | null;
  lemmaAr: string;
  lemmaPlain: string;
  meaningEn: string;
  conjugations: Partial<VerbConjugations> & Record<string, Record<string, ConjForm> | undefined>;
}

interface ScenarioLike {
  id: string;
  dialectId: string;
  unitId?: string | null;
  slug: string;
  title: string;
  setting?: string;
  turns?: ScenarioTurn[];
}

interface ContrastPairLike {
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

interface DialectBundle {
  dialectId: DialectId;
  units: UnitLike[];
  grammarNotes: GrammarNoteLike[];
  skills: SkillLike[];
  lexemes: LexemeLike[];
  verbs: VerbLike[];
  scenarios: ScenarioLike[];
}

interface Issue {
  scope: string;
  rule: string;
  itemId: string;
  message: string;
}

// ---------------------------------------------------------------------------
// Rules & constants
// ---------------------------------------------------------------------------

const FUSHA_MARKER_KEYS = Object.keys(FUSHA_MARKERS);
const FUSHA_SINGLE_MARKERS = new Set(FUSHA_MARKER_KEYS.filter((m) => !m.includes(" ")));
const FUSHA_PHRASE_MARKERS = FUSHA_MARKER_KEYS.filter((m) => m.includes(" "));

// Narrow explicit allowlist for meta-linguistic quoting/mocking of Fusha slips inside dialogue turns.
// Key format: `${scenarioId}:${turnId}:${normalizedMarker}`
const META_FUSHA_QUOTE_ALLOWLIST = new Map<string, string>([
  [
    "algerian-sc10:t2_rec:سوف",
    "Meta-linguistic joke mocking the learner's Fusha slip ('sawfa'?) from t2.c2",
  ],
]);

const SCENARIO_MAX_STRICT_LONGEST = 0.5;
const SCENARIO_MAX_MEAN_RATIO = 1.25;
const DIALECT_MAX_GLOBAL_STRICT_AR_TR = 0.38;
const DIALECT_MAX_GLOBAL_STRICT_EN = 0.45;
const DIALECT_MAX_GLOBAL_MEAN_RATIO = 1.15;
const TWO_CHOICE_MAX_STRICT_SHORTEST = 0.65;
const TWO_CHOICE_MIN_MEAN_RATIO = 0.85;
const TWO_CHOICE_MAX_MEAN_RATIO = 1.18;
const PASSAGE_Q_MIN_STRICT_LONGEST = 0.15;
const PASSAGE_Q_MAX_STRICT_LONGEST = 0.4;
const PASSAGE_Q_MAX_STRICT_SHORTEST = 0.4;
const PASSAGE_Q_MIN_MEAN_RATIO = 0.85;
const PASSAGE_Q_MAX_MEAN_RATIO = 1.25;
const BANG_RATE_MAX_DIFF_PP = 12;

/**
 * Explicit allowlist for proper nouns, Algerian/Levantine cities, people names,
 * demonyms, and non-lexicalized interjections in i+1 scenario coverage audits.
 * Kept intentionally narrow and verified against real scenario lines.
 */
const PROPER_NOUN_AND_INTERJECTION_ALLOWLIST: Record<string, ReadonlySet<string>> = {
  algerian: new Set([
    // Interjections / laughter / formulas
    "اه",
    "هاها",
    "امين",
    "لطيف",
    "اي",
    "فوالا",
    "اون",
    // People names in dialogues
    "سامي",
    "ايناس",
    "مراد",
    "رياض",
    "نوال",
    // Cities, neighborhoods, streets, countries & demonym
    "لبجايه",
    "بجايه",
    "حيدره",
    "القبه",
    "ديدوش",
    "تيبازا",
    "لتيبازا",
    "وهران",
    "المانيا",
    "الدزايريين",
  ]),
  shami: new Set([]),
};

const SHAMI_EXCLUSIVE_SET = new Set(SHAMI_EXCLUSIVE);
const ALGERIAN_EXCLUSIVE_SET = new Set(ALGERIAN_EXCLUSIVE);

const ALLOWED_TENSE_KEYS = new Set([
  "present",
  "past",
  "negatedPresent",
  "negatedPast",
  "imperative",
  "participle",
]);

const REQUIRED_VERB_PRONOUN_KEYS = [
  "ana",
  "enta",
  "enti",
  "huwwe",
  "hiyye",
  "ehna",
  "entu",
  "hunne",
] as const;

const STANDARD_PRONOUN_KEYS = new Set<string>(REQUIRED_VERB_PRONOUN_KEYS);

const IMPERATIVE_KEYS = new Set(["enta", "enti", "entu", "m", "f", "pl", "ms", "fs", "mp"]);
const PARTICIPLE_KEYS = new Set([
  ...STANDARD_PRONOUN_KEYS,
  "m",
  "f",
  "pl",
  "ms",
  "fs",
  "mp",
  "fp",
  "masc",
  "fem",
  "masculine",
  "feminine",
  "plural",
]);

const NUMBER_ONLY_RE =
  /^(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|\d+)([-\s]+(one|two|three|four|five|six|seven|eight|nine))?(\s*\/\s*.*)?$/i;

const NUMBER_DRILL_SLUG_RE = /(^|[-_\s])(numbers?|counting)([-_\s]|$)/i;
const IDIOM_NOTE_RE = /\b(idiom|fixed phrase|fixed expression|fusha|msa|literary|proverb)\b/i;
const ARABIC_WORD_RE = /[\u0621-\u064A\u064B-\u0652\u0670]+/g;
const ARABIC_LETTERS_ONLY_RE = /[\u0621-\u064A]/g;

// ---------------------------------------------------------------------------
// Collector
// ---------------------------------------------------------------------------

const errors: Issue[] = [];
const warnings: Issue[] = [];
const info: Issue[] = [];

function addError(scope: string, rule: string, itemId: string, message: string): void {
  errors.push({ scope, rule, itemId, message });
}

function addWarning(scope: string, rule: string, itemId: string, message: string): void {
  warnings.push({ scope, rule, itemId, message });
}

function addInfo(scope: string, rule: string, itemId: string, message: string): void {
  info.push({ scope, rule, itemId, message });
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function checkVoweledPair(params: {
  scope: string;
  itemId: string;
  fieldLabel: string;
  voweled: string;
  plain: string;
}): void {
  const { scope, itemId, fieldLabel, voweled, plain } = params;

  if (!isNonEmpty(voweled)) {
    addError(scope, "harakat", itemId, `${fieldLabel} is empty`);
    return;
  }

  if (!hasHarakat(voweled)) {
    addError(scope, "harakat", itemId, `${fieldLabel} has no harakat: "${voweled}"`);
  } else {
    const words = voweled.match(ARABIC_WORD_RE) ?? [];
    for (const w of words) {
      const letterCount = (w.match(ARABIC_LETTERS_ONLY_RE) ?? []).length;
      if (letterCount >= 2 && !hasHarakat(w)) {
        addWarning(
          scope,
          "harakat_partial",
          itemId,
          `${fieldLabel} contains unvoweled word "${w}" in "${voweled}"`
        );
      }
    }
  }

  const expectedPlain = stripArabicDiacritics(voweled);
  if (plain !== expectedPlain) {
    addError(
      scope,
      "plain_mismatch",
      itemId,
      `${fieldLabel} plain mismatch: got "${plain}", expected "${expectedPlain}"`
    );
  }
}

function checkFushaLeaks(params: {
  scope: string;
  itemId: string;
  fieldLabel: string;
  text: string;
  allowIdiom?: boolean;
  metaQuotePrefix?: string;
}): void {
  const { scope, itemId, fieldLabel, text, allowIdiom = false, metaQuotePrefix } = params;
  const normalized = normalizeArabicForComparison(text);
  const tokens = normalized.split(/\s+/).filter(Boolean);
  const matched: string[] = [];
  for (const tok of tokens) {
    if (FUSHA_SINGLE_MARKERS.has(tok)) matched.push(tok);
  }
  for (const phrase of FUSHA_PHRASE_MARKERS) {
    if (normalized.includes(phrase)) matched.push(phrase);
  }
  for (const marker of matched) {
    const metaKey = metaQuotePrefix ? `${metaQuotePrefix}:${marker}` : null;
    const metaReason = metaKey ? META_FUSHA_QUOTE_ALLOWLIST.get(metaKey) : undefined;
    if (metaReason) {
      addInfo(
        scope,
        "fusha_meta_quote",
        itemId,
        `${fieldLabel} quotes Fusha marker "${marker}" (${metaReason}): "${text}"`
      );
    } else if (allowIdiom) {
      addWarning(
        scope,
        "fusha_idiom",
        itemId,
        `${fieldLabel} contains Fusha marker "${marker}" (allowed by idiom/register note): "${text}"`
      );
    } else {
      addError(
        scope,
        "fusha_leak",
        itemId,
        `${fieldLabel} contains Fusha-only marker "${marker}": "${text}"`
      );
    }
  }
}

function checkCrossDialectLeaks(params: {
  dialectId: DialectId;
  scope: string;
  itemId: string;
  fieldLabel: string;
  text: string;
  contextText?: string;
  strict: boolean;
}): void {
  const { dialectId, scope, itemId, fieldLabel, text, contextText = "", strict } = params;
  const tokens = normalizeArabicForComparison(text).split(/\s+/).filter(Boolean);
  const ctx = contextText.toLowerCase();
  const forbidden = dialectId === "shami" ? ALGERIAN_EXCLUSIVE_SET : SHAMI_EXCLUSIVE_SET;
  const otherLabel = dialectId === "shami" ? "Algerian" : "Shami";

  for (const tok of tokens) {
    if (!forbidden.has(tok)) continue;

    // Disambiguate genuine homographs shared with different meanings
    if (
      dialectId === "shami" &&
      tok === "ماشي" &&
      /\b(okay|ok|alright|walk|walking|deal|going|fine)\b/.test(ctx)
    ) {
      continue;
    }
    if (dialectId === "algerian" && tok === "عم" && /\buncle\b/.test(ctx)) {
      continue;
    }

    const msg = `${fieldLabel} contains ${otherLabel}-exclusive marker "${tok}": "${text}"`;
    if (strict) {
      addError(scope, "cross_dialect_leak", itemId, msg);
    } else {
      addWarning(scope, "cross_dialect_leak", itemId, msg);
    }
  }
}

function checkUniqueIds(scope: string, label: string, items: Array<{ id: string }>): Set<string> {
  const seen = new Set<string>();
  for (const item of items) {
    if (!isNonEmpty(item.id)) {
      addError(scope, "missing_id", "(empty)", `${label} entry has empty id`);
      continue;
    }
    if (seen.has(item.id)) {
      addError(scope, "duplicate_id", item.id, `Duplicate ${label} id "${item.id}"`);
    }
    seen.add(item.id);
  }
  return seen;
}

interface PassageCoverageStat {
  id: string;
  dialectId: string;
  unitId: string | null;
  unitNumber: number | null;
  totalTokens: number;
  knownTokens: number;
  glossedTokens: number;
  untaughtTokens: number;
  coveragePct: number;
  untaughtPct: number;
  sampleUntaught: string[];
}

interface MorphTipTelemetry {
  total: number;
  withMemoryTip: number;
  withoutMemoryTip: number;
  byDialect: Record<
    string,
    {
      total: number;
      withMemoryTip: number;
      withoutMemoryTip: number;
    }
  >;
}

interface VerbCompletenessStat {
  dialectId: string;
  totalVerbs: number;
  completePresentAndPast: number;
  incompleteVerbIds: string[];
}

interface ScenarioBalanceStat {
  id: string;
  dialectId: string;
  unitId: string | null;
  turns: number;
  strictAr: number;
  strictTr: number;
  strictEn: number;
  strictArRate: number;
  strictTrRate: number;
  strictEnRate: number;
  meanRatioAr: number;
  meanRatioTr: number;
  meanRatioEn: number;
  flagged: boolean;
}

interface DialectPedagogyBalanceStat {
  dialectId: string;
  turns: number;
  globalStrictArRate: number;
  globalStrictTrRate: number;
  globalStrictEnRate: number;
  globalMeanRatioAr: number;
  globalMeanRatioTr: number;
  globalMeanRatioEn: number;
  bestBangCount: number;
  bestTotal: number;
  bestBangPct: number;
  distractorBangCount: number;
  distractorTotal: number;
  distractorBangPct: number;
  bangDiffPp: number;
  scenarios: ScenarioBalanceStat[];
}

interface ScenarioCoverageStat {
  id: string;
  dialectId: string;
  unitId: string | null;
  unitNumber: number | null;
  totalTokens: number;
  knownTokens: number;
  unseenTokens: number;
  unseenPct: number;
  sampleUnseen: string[];
  t1MorphUnseenTokens: number;
  t1MorphUnseenPct: number;
  morphKnownTokens: number;
  morphUnseenTokens: number;
  morphUnseenPct: number;
  sampleMorphUnseen: string[];
}

interface ClozeUnitCoverageStat {
  dialectId: string;
  unitNumber: number;
  clozeItems: number;
  totalCtxTokens: number;
  unseenCtxTokens: number;
  unseenCtxPct: number;
  t1MorphUnseenCtxTokens: number;
  t1MorphUnseenCtxPct: number;
  morphUnseenCtxTokens: number;
  morphUnseenCtxPct: number;
}

interface PassageQuestionBalanceStat {
  dialectId: string;
  questions: number;
  strictLongest: number;
  strictLongestPct: number;
  strictShortest: number;
  strictShortestPct: number;
  meanRatio: number;
}

const HAS_ARABIC_LETTER_RE = /[\u0621-\u064A]/;

function buildCumulativeVocabByUnit(bundle: DialectBundle): {
  unitNumberById: Map<string, number>;
  cumulativeByUnit: Map<number, Set<string>>;
  cumulativeT1LexiconByUnit: Map<number, KnownLexicon>;
  cumulativeLexiconByUnit: Map<number, KnownLexicon>;
} {
  const unitNumberById = new Map<string, number>();
  const lexemesByUnit = new Map<number, LexemeLike[]>();
  const verbsByUnit = new Map<number, VerbLike[]>();

  for (const unit of bundle.units) {
    unitNumberById.set(unit.id, unit.unitNumber);
    lexemesByUnit.set(unit.unitNumber, []);
    verbsByUnit.set(unit.unitNumber, []);
  }

  for (const lex of bundle.lexemes) {
    if (!lex.unitId) continue;
    const uNum = unitNumberById.get(lex.unitId);
    if (uNum === undefined) continue;
    lexemesByUnit.get(uNum)?.push(lex);
  }

  for (const verb of bundle.verbs) {
    if (!verb.unitId) continue;
    const uNum = unitNumberById.get(verb.unitId);
    if (uNum === undefined) continue;
    verbsByUnit.get(uNum)?.push(verb);
  }

  const cumulativeByUnit = new Map<number, Set<string>>();
  const cumulativeT1LexiconByUnit = new Map<number, KnownLexicon>();
  const cumulativeLexiconByUnit = new Map<number, KnownLexicon>();
  const runningT1Lexemes: LexemeLike[] = [];
  const runningLexemes: LexemeLike[] = [];
  const runningVerbs: VerbLike[] = [];
  const sortedUnitNumbers = [...lexemesByUnit.keys()].sort((a, b) => a - b);
  for (const uNum of sortedUnitNumbers) {
    const unitLexemes = lexemesByUnit.get(uNum) ?? [];
    runningLexemes.push(...unitLexemes);
    runningT1Lexemes.push(...unitLexemes.filter((l) => (l.a1Tier ?? 1) === 1));
    runningVerbs.push(...(verbsByUnit.get(uNum) ?? []));
    const t1Lexicon = buildKnownLexicon(runningT1Lexemes, runningVerbs, "arabic");
    const lexicon = buildKnownLexicon(runningLexemes, runningVerbs, "arabic");
    cumulativeT1LexiconByUnit.set(uNum, t1Lexicon);
    cumulativeLexiconByUnit.set(uNum, lexicon);
    cumulativeByUnit.set(uNum, new Set<string>(lexicon.exactForms));
  }

  return { unitNumberById, cumulativeByUnit, cumulativeT1LexiconByUnit, cumulativeLexiconByUnit };
}

function isAllowlistedScenarioToken(dialectId: string, token: string): boolean {
  const allow = PROPER_NOUN_AND_INTERJECTION_ALLOWLIST[dialectId];
  return Boolean(allow?.has(token));
}

function auditScenarioCoverage(bundles: DialectBundle[]): ScenarioCoverageStat[] {
  const stats: ScenarioCoverageStat[] = [];
  for (const bundle of bundles) {
    const dialectOpt = bundle.dialectId === "shami" ? "shami" : "algerian";
    const {
      unitNumberById,
      cumulativeByUnit,
      cumulativeT1LexiconByUnit,
      cumulativeLexiconByUnit,
    } = buildCumulativeVocabByUnit(bundle);
    const ordered = [...bundle.scenarios].sort((a, b) => {
      const ua = a.unitId ? (unitNumberById.get(a.unitId) ?? 999) : 999;
      const ub = b.unitId ? (unitNumberById.get(b.unitId) ?? 999) : 999;
      return ua - ub || a.id.localeCompare(b.id);
    });

    for (const sc of ordered) {
      const uNum = sc.unitId ? (unitNumberById.get(sc.unitId) ?? null) : null;
      const knownSet =
        uNum !== null ? (cumulativeByUnit.get(uNum) ?? new Set<string>()) : new Set<string>();
      const t1Lexicon =
        uNum !== null
          ? (cumulativeT1LexiconByUnit.get(uNum) ?? buildKnownLexicon([], [], "arabic"))
          : buildKnownLexicon([], [], "arabic");
      const knownLexicon =
        uNum !== null
          ? (cumulativeLexiconByUnit.get(uNum) ?? buildKnownLexicon([], [], "arabic"))
          : buildKnownLexicon([], [], "arabic");
      let totalTokens = 0;
      let knownTokens = 0;
      let t1MorphKnownTokens = 0;
      let morphKnownTokens = 0;
      const unseenSet = new Set<string>();
      const morphUnseenSet = new Set<string>();

      for (const turn of sc.turns ?? []) {
        for (const tok of tokenizeNormalizedArabic(turn.plain)) {
          totalTokens += 1;
          const allowlisted = isAllowlistedScenarioToken(bundle.dialectId, tok);
          if (knownSet.has(tok) || allowlisted) knownTokens += 1;
          else unseenSet.add(tok);

          if (allowlisted || matchKnownToken(tok, t1Lexicon, { dialect: dialectOpt }).matched) {
            t1MorphKnownTokens += 1;
          }

          if (allowlisted || matchKnownToken(tok, knownLexicon, { dialect: dialectOpt }).matched) {
            morphKnownTokens += 1;
          } else {
            morphUnseenSet.add(tok);
          }
        }
      }

      const unseenTokens = totalTokens - knownTokens;
      const unseenPct = totalTokens > 0 ? Number(((unseenTokens / totalTokens) * 100).toFixed(1)) : 0;
      const t1MorphUnseenTokens = totalTokens - t1MorphKnownTokens;
      const t1MorphUnseenPct =
        totalTokens > 0 ? Number(((t1MorphUnseenTokens / totalTokens) * 100).toFixed(1)) : 0;
      const morphUnseenTokens = totalTokens - morphKnownTokens;
      const morphUnseenPct =
        totalTokens > 0 ? Number(((morphUnseenTokens / totalTokens) * 100).toFixed(1)) : 0;
      stats.push({
        id: sc.id,
        dialectId: sc.dialectId,
        unitId: sc.unitId ?? null,
        unitNumber: uNum,
        totalTokens,
        knownTokens,
        unseenTokens,
        unseenPct,
        sampleUnseen: [...unseenSet].slice(0, 6),
        t1MorphUnseenTokens,
        t1MorphUnseenPct,
        morphKnownTokens,
        morphUnseenTokens,
        morphUnseenPct,
        sampleMorphUnseen: [...morphUnseenSet].slice(0, 6),
      });
    }
  }
  return stats;
}

function auditClozeCoverage(bundles: DialectBundle[]): ClozeUnitCoverageStat[] {
  const stats: ClozeUnitCoverageStat[] = [];
  for (const bundle of bundles) {
    const dialectOpt = bundle.dialectId === "shami" ? "shami" : "algerian";
    const {
      unitNumberById,
      cumulativeByUnit,
      cumulativeT1LexiconByUnit,
      cumulativeLexiconByUnit,
    } = buildCumulativeVocabByUnit(bundle);
    const sortedUnitNumbers = [...cumulativeByUnit.keys()].sort((a, b) => a - b);

    for (const uNum of sortedUnitNumbers) {
      const knownSet = cumulativeByUnit.get(uNum) ?? new Set<string>();
      const t1Lexicon =
        cumulativeT1LexiconByUnit.get(uNum) ?? buildKnownLexicon([], [], "arabic");
      const knownLexicon = cumulativeLexiconByUnit.get(uNum) ?? buildKnownLexicon([], [], "arabic");
      let clozeItems = 0;
      let totalCtxTokens = 0;
      let unseenCtxTokens = 0;
      let t1MorphUnseenCtxTokens = 0;
      let morphUnseenCtxTokens = 0;

      for (const lex of bundle.lexemes) {
        if (!lex.unitId || unitNumberById.get(lex.unitId) !== uNum) continue;
        if (!isNonEmpty(lex.examplePlain)) continue;
        const targetToks = tokenizeNormalizedArabic(lex.arabicPlain);
        if (targetToks.length !== 1) continue;
        const exToks = tokenizeNormalizedArabic(lex.examplePlain);
        if (exToks.length < 3 || !exToks.includes(targetToks[0]!)) continue;
        clozeItems += 1;
        for (const tok of exToks) {
          if (tok === targetToks[0]) continue;
          totalCtxTokens += 1;
          if (!knownSet.has(tok)) unseenCtxTokens += 1;
          if (!matchKnownToken(tok, t1Lexicon, { dialect: dialectOpt }).matched) {
            t1MorphUnseenCtxTokens += 1;
          }
          if (!matchKnownToken(tok, knownLexicon, { dialect: dialectOpt }).matched) {
            morphUnseenCtxTokens += 1;
          }
        }
      }

      const unseenCtxPct =
        totalCtxTokens > 0 ? Number(((unseenCtxTokens / totalCtxTokens) * 100).toFixed(1)) : 0;
      const t1MorphUnseenCtxPct =
        totalCtxTokens > 0
          ? Number(((t1MorphUnseenCtxTokens / totalCtxTokens) * 100).toFixed(1))
          : 0;
      const morphUnseenCtxPct =
        totalCtxTokens > 0
          ? Number(((morphUnseenCtxTokens / totalCtxTokens) * 100).toFixed(1))
          : 0;
      stats.push({
        dialectId: bundle.dialectId,
        unitNumber: uNum,
        clozeItems,
        totalCtxTokens,
        unseenCtxTokens,
        unseenCtxPct,
        t1MorphUnseenCtxTokens,
        t1MorphUnseenCtxPct,
        morphUnseenCtxTokens,
        morphUnseenCtxPct,
      });
    }
  }
  return stats;
}

function auditPassageQuestionBalance(bundles: DialectBundle[]): PassageQuestionBalanceStat[] {
  const stats: PassageQuestionBalanceStat[] = [];
  for (const bundle of bundles) {
    const ps = READING_PASSAGES.filter((p) => p.dialectId === bundle.dialectId);
    let questions = 0;
    let strictLongest = 0;
    let strictShortest = 0;
    let sumRatio = 0;

    for (const p of ps) {
      for (const q of p.questions) {
        if (!q.options || q.options.length < 2) continue;
        const lens = q.options.map((o) => o.trim().length);
        const cLen = lens[q.correctIndex];
        if (cLen === undefined) continue;
        const others = lens.filter((_, i) => i !== q.correctIndex);
        if (others.length === 0) continue;
        questions += 1;
        if (others.every((l) => cLen > l)) strictLongest += 1;
        if (others.every((l) => cLen < l)) strictShortest += 1;
        const avgO = others.reduce((a, b) => a + b, 0) / others.length;
        sumRatio += avgO > 0 ? cLen / avgO : 1;
      }
    }

    if (questions === 0) continue;
    const strictLongestPct = Number(((strictLongest / questions) * 100).toFixed(1));
    const strictShortestPct = Number(((strictShortest / questions) * 100).toFixed(1));
    const meanRatio = Number((sumRatio / questions).toFixed(2));

    const passageSkewed =
      strictLongest / questions > PASSAGE_Q_MAX_STRICT_LONGEST ||
      strictLongest / questions < PASSAGE_Q_MIN_STRICT_LONGEST ||
      strictShortest / questions > PASSAGE_Q_MAX_STRICT_SHORTEST ||
      meanRatio < PASSAGE_Q_MIN_MEAN_RATIO ||
      meanRatio > PASSAGE_Q_MAX_MEAN_RATIO;

    if (passageSkewed) {
      addWarning(
        bundle.dialectId,
        "passage_question_length_skew",
        bundle.dialectId,
        `Passage comprehension length skew (n=${questions}): strictLongest=${strictLongest}/${questions} (${strictLongestPct}%, range ${PASSAGE_Q_MIN_STRICT_LONGEST * 100}%..${PASSAGE_Q_MAX_STRICT_LONGEST * 100}%), strictShortest=${strictShortest}/${questions} (${strictShortestPct}%, max ${PASSAGE_Q_MAX_STRICT_SHORTEST * 100}%), meanRatio=${meanRatio}x (range ${PASSAGE_Q_MIN_MEAN_RATIO}x..${PASSAGE_Q_MAX_MEAN_RATIO}x)`
      );
    }

    stats.push({
      dialectId: bundle.dialectId,
      questions,
      strictLongest,
      strictLongestPct,
      strictShortest,
      strictShortestPct,
      meanRatio,
    });
  }
  return stats;
}

function auditScenarioPedagogyBalance(bundles: DialectBundle[]): DialectPedagogyBalanceStat[] {
  const results: DialectPedagogyBalanceStat[] = [];

  for (const bundle of bundles) {
    const scope = bundle.dialectId;
    let totalTurns = 0;
    let gStrictAr = 0;
    let gStrictTr = 0;
    let gStrictEn = 0;
    let gSumRAr = 0;
    let gSumRTr = 0;
    let gSumREn = 0;
    let bestBangCount = 0;
    let bestTotal = 0;
    let distractorBangCount = 0;
    let distractorTotal = 0;
    let twoChoiceCount = 0;
    let twoChoiceStrictShortAr = 0;
    let twoChoiceStrictShortTr = 0;
    let twoChoiceStrictShortEn = 0;
    let twoChoiceSumRatioAr = 0;
    const scenarioStats: ScenarioBalanceStat[] = [];

    for (const sc of bundle.scenarios) {
      let n = 0;
      let strictAr = 0;
      let strictTr = 0;
      let strictEn = 0;
      let sumRAr = 0;
      let sumRTr = 0;
      let sumREn = 0;

      for (const turn of sc.turns ?? []) {
        if (turn.speaker !== "user" || !turn.choices || turn.choices.length < 2) continue;
        const bestChoices = turn.choices.filter((c) => c.isBest);
        const distractors = turn.choices.filter((c) => !c.isBest);
        if (bestChoices.length !== 1 || distractors.length === 0) continue;
        const best = bestChoices[0]!;

        n += 1;
        totalTurns += 1;
        bestTotal += 1;
        if (best.ar.includes("!")) bestBangCount += 1;
        for (const d of distractors) {
          distractorTotal += 1;
          if (d.ar.includes("!")) distractorBangCount += 1;
        }

        const arLen = (c: { ar: string }) => stripArabicDiacritics(c.ar).trim().length;
        const trLen = (c: { tr: string }) => c.tr.trim().length;
        const enLen = (c: { en: string }) => c.en.trim().length;

        const isStrict = (fn: (c: typeof best) => number) => {
          const b = fn(best);
          return distractors.every((d) => b > fn(d));
        };
        const ratio = (fn: (c: typeof best) => number) => {
          const avgD = distractors.reduce((s, d) => s + fn(d), 0) / distractors.length;
          return avgD > 0 ? fn(best) / avgD : 1;
        };

        const rAr = ratio(arLen);
        const rTr = ratio(trLen);
        const rEn = ratio(enLen);
        sumRAr += rAr;
        sumRTr += rTr;
        sumREn += rEn;
        gSumRAr += rAr;
        gSumRTr += rTr;
        gSumREn += rEn;

        if (isStrict(arLen)) {
          strictAr += 1;
          gStrictAr += 1;
        }
        if (isStrict(trLen)) {
          strictTr += 1;
          gStrictTr += 1;
        }
        if (isStrict(enLen)) {
          strictEn += 1;
          gStrictEn += 1;
        }

        if (turn.choices.length === 2) {
          twoChoiceCount += 1;
          const d0 = distractors[0]!;
          if (arLen(best) < arLen(d0)) twoChoiceStrictShortAr += 1;
          if (trLen(best) < trLen(d0)) twoChoiceStrictShortTr += 1;
          if (enLen(best) < enLen(d0)) twoChoiceStrictShortEn += 1;
          twoChoiceSumRatioAr += rAr;
        }
      }

      if (n === 0) continue;
      const strictArRate = Number(((strictAr / n) * 100).toFixed(1));
      const strictTrRate = Number(((strictTr / n) * 100).toFixed(1));
      const strictEnRate = Number(((strictEn / n) * 100).toFixed(1));
      const meanRatioAr = Number((sumRAr / n).toFixed(2));
      const meanRatioTr = Number((sumRTr / n).toFixed(2));
      const meanRatioEn = Number((sumREn / n).toFixed(2));

      const strictBreach =
        strictAr / n > SCENARIO_MAX_STRICT_LONGEST ||
        strictTr / n > SCENARIO_MAX_STRICT_LONGEST ||
        strictEn / n > SCENARIO_MAX_STRICT_LONGEST;
      const ratioBreach =
        sumRAr / n > SCENARIO_MAX_MEAN_RATIO ||
        sumRTr / n > SCENARIO_MAX_MEAN_RATIO ||
        sumREn / n > SCENARIO_MAX_MEAN_RATIO;
      const flagged = strictBreach || ratioBreach;

      if (flagged) {
        addError(
          scope,
          "scenario_length_skew",
          sc.id,
          `Length skew (n=${n}): strictLongest ar=${strictAr}/${n}(${strictArRate}%) tr=${strictTr}/${n}(${strictTrRate}%) en=${strictEn}/${n}(${strictEnRate}%) [max ${SCENARIO_MAX_STRICT_LONGEST * 100}%]; meanRatio ar=${meanRatioAr}x tr=${meanRatioTr}x en=${meanRatioEn}x [max ${SCENARIO_MAX_MEAN_RATIO}x]`
        );
      }

      scenarioStats.push({
        id: sc.id,
        dialectId: scope,
        unitId: sc.unitId ?? null,
        turns: n,
        strictAr,
        strictTr,
        strictEn,
        strictArRate,
        strictTrRate,
        strictEnRate,
        meanRatioAr,
        meanRatioTr,
        meanRatioEn,
        flagged,
      });
    }

    const globalStrictArRate =
      totalTurns > 0 ? Number(((gStrictAr / totalTurns) * 100).toFixed(1)) : 0;
    const globalStrictTrRate =
      totalTurns > 0 ? Number(((gStrictTr / totalTurns) * 100).toFixed(1)) : 0;
    const globalStrictEnRate =
      totalTurns > 0 ? Number(((gStrictEn / totalTurns) * 100).toFixed(1)) : 0;
    const globalMeanRatioAr = totalTurns > 0 ? Number((gSumRAr / totalTurns).toFixed(2)) : 1;
    const globalMeanRatioTr = totalTurns > 0 ? Number((gSumRTr / totalTurns).toFixed(2)) : 1;
    const globalMeanRatioEn = totalTurns > 0 ? Number((gSumREn / totalTurns).toFixed(2)) : 1;

    if (totalTurns > 0) {
      if (gStrictAr / totalTurns > DIALECT_MAX_GLOBAL_STRICT_AR_TR) {
        addError(
          scope,
          "global_length_skew",
          scope,
          `Global strict-longest AR rate ${globalStrictArRate}% exceeds ${DIALECT_MAX_GLOBAL_STRICT_AR_TR * 100}%`
        );
      }
      if (gStrictTr / totalTurns > DIALECT_MAX_GLOBAL_STRICT_AR_TR) {
        addError(
          scope,
          "global_length_skew",
          scope,
          `Global strict-longest TR rate ${globalStrictTrRate}% exceeds ${DIALECT_MAX_GLOBAL_STRICT_AR_TR * 100}%`
        );
      }
      if (gStrictEn / totalTurns > DIALECT_MAX_GLOBAL_STRICT_EN) {
        addError(
          scope,
          "global_length_skew",
          scope,
          `Global strict-longest EN rate ${globalStrictEnRate}% exceeds ${DIALECT_MAX_GLOBAL_STRICT_EN * 100}%`
        );
      }
      if (
        gSumRAr / totalTurns > DIALECT_MAX_GLOBAL_MEAN_RATIO ||
        gSumRTr / totalTurns > DIALECT_MAX_GLOBAL_MEAN_RATIO ||
        gSumREn / totalTurns > DIALECT_MAX_GLOBAL_MEAN_RATIO
      ) {
        addError(
          scope,
          "global_length_ratio",
          scope,
          `Global mean length ratio ar=${globalMeanRatioAr}x tr=${globalMeanRatioTr}x en=${globalMeanRatioEn}x exceeds ${DIALECT_MAX_GLOBAL_MEAN_RATIO}x`
        );
      }
    }

    const bestBangPct = bestTotal > 0 ? Number(((bestBangCount / bestTotal) * 100).toFixed(1)) : 0;
    const distractorBangPct =
      distractorTotal > 0 ? Number(((distractorBangCount / distractorTotal) * 100).toFixed(1)) : 0;
    const bangDiffPp = Number((bestBangPct - distractorBangPct).toFixed(1));

    if (Math.abs(bangDiffPp) > BANG_RATE_MAX_DIFF_PP) {
      addError(
        scope,
        "bang_punctuation_tell",
        scope,
        `Exclamation '!' giveaway: best=${bestBangCount}/${bestTotal} (${bestBangPct}%) vs distractors=${distractorBangCount}/${distractorTotal} (${distractorBangPct}%), diff=${bangDiffPp > 0 ? "+" : ""}${bangDiffPp}pp (max ±${BANG_RATE_MAX_DIFF_PP}pp)`
      );
    }

    if (twoChoiceCount > 0) {
      const sShortArPct = Number(((twoChoiceStrictShortAr / twoChoiceCount) * 100).toFixed(1));
      const sShortTrPct = Number(((twoChoiceStrictShortTr / twoChoiceCount) * 100).toFixed(1));
      const sShortEnPct = Number(((twoChoiceStrictShortEn / twoChoiceCount) * 100).toFixed(1));
      const twoChoiceMeanAr = Number((twoChoiceSumRatioAr / twoChoiceCount).toFixed(2));
      if (
        twoChoiceStrictShortAr / twoChoiceCount > TWO_CHOICE_MAX_STRICT_SHORTEST ||
        twoChoiceMeanAr < TWO_CHOICE_MIN_MEAN_RATIO ||
        twoChoiceMeanAr > TWO_CHOICE_MAX_MEAN_RATIO
      ) {
        addWarning(
          scope,
          "two_choice_shortest_skew",
          scope,
          `2-choice strict-shortest skew (n=${twoChoiceCount}): ar=${twoChoiceStrictShortAr}/${twoChoiceCount}(${sShortArPct}%) tr=${sShortTrPct}% en=${sShortEnPct}% [max ${TWO_CHOICE_MAX_STRICT_SHORTEST * 100}%]; meanRatioAr=${twoChoiceMeanAr}x [${TWO_CHOICE_MIN_MEAN_RATIO}x..${TWO_CHOICE_MAX_MEAN_RATIO}x]`
        );
      }
    }

    results.push({
      dialectId: scope,
      turns: totalTurns,
      globalStrictArRate,
      globalStrictTrRate,
      globalStrictEnRate,
      globalMeanRatioAr,
      globalMeanRatioTr,
      globalMeanRatioEn,
      bestBangCount,
      bestTotal,
      bestBangPct,
      distractorBangCount,
      distractorTotal,
      distractorBangPct,
      bangDiffPp,
      scenarios: scenarioStats,
    });
  }

  return results;
}

function tokenizeNormalizedArabic(text: string): string[] {
  return normalizeArabicForComparison(text)
    .split(/[^\u0621-\u064A]+/)
    .filter((tok) => HAS_ARABIC_LETTER_RE.test(tok));
}

function extractInlineGlossedTokens(passage: {
  culturalNote?: string | null;
  germanNote?: string | null;
  glossary?: Array<{ ar?: string; plain?: string }> | null;
  inlineGlosses?: Array<{ ar?: string; plain?: string }> | null;
  lines: Array<{
    ar: string;
    plain: string;
    glossary?: Array<{ ar?: string; plain?: string }> | null;
    glosses?: Array<{ ar?: string; plain?: string }> | null;
  }>;
}): Set<string> {
  const glossed = new Set<string>();
  const addText = (text: string | null | undefined) => {
    if (!text) return;
    const arabicSpans = text.match(ARABIC_WORD_RE) ?? [];
    for (const span of arabicSpans) {
      for (const tok of tokenizeNormalizedArabic(span)) {
        glossed.add(tok);
      }
    }
  };

  addText(passage.culturalNote);
  addText(passage.germanNote);

  for (const list of [passage.glossary, passage.inlineGlosses]) {
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      addText(entry.plain ?? entry.ar);
    }
  }

  for (const line of passage.lines) {
    for (const list of [line.glossary, line.glosses]) {
      if (!Array.isArray(list)) continue;
      for (const entry of list) {
        addText(entry.plain ?? entry.ar);
      }
    }
  }

  return glossed;
}

function auditPassageCoverage(bundles: DialectBundle[]): PassageCoverageStat[] {
  const stats: PassageCoverageStat[] = [];

  for (const bundle of bundles) {
    const unitNumberById = new Map<string, number>();
    const vocabByUnit = new Map<number, Set<string>>();

    for (const unit of bundle.units) {
      unitNumberById.set(unit.id, unit.unitNumber);
      vocabByUnit.set(unit.unitNumber, new Set<string>());
    }

    for (const lex of bundle.lexemes) {
      if (!lex.unitId) continue;
      const uNum = unitNumberById.get(lex.unitId);
      if (uNum === undefined) continue;
      const bucket = vocabByUnit.get(uNum);
      if (!bucket) continue;
      for (const tok of tokenizeNormalizedArabic(lex.arabicPlain)) {
        bucket.add(tok);
      }
    }

    const cumulativeByUnit = new Map<number, Set<string>>();
    const running = new Set<string>();
    const sortedUnitNumbers = [...vocabByUnit.keys()].sort((a, b) => a - b);
    for (const uNum of sortedUnitNumbers) {
      for (const tok of vocabByUnit.get(uNum)!) {
        running.add(tok);
      }
      cumulativeByUnit.set(uNum, new Set<string>(running));
    }

    const passages = READING_PASSAGES.filter((p) => p.dialectId === bundle.dialectId);
    for (const p of passages) {
      const uNum = p.unitId ? (unitNumberById.get(p.unitId) ?? null) : null;
      const knownSet = uNum !== null ? (cumulativeByUnit.get(uNum) ?? new Set<string>()) : new Set<string>();
      const glossedSet = extractInlineGlossedTokens(
        p as Parameters<typeof extractInlineGlossedTokens>[0]
      );

      let totalTokens = 0;
      let knownTokens = 0;
      let glossedTokens = 0;
      const untaughtSet = new Set<string>();

      for (const line of p.lines) {
        const tokens = tokenizeNormalizedArabic(line.plain);
        for (const tok of tokens) {
          totalTokens += 1;
          if (knownSet.has(tok)) {
            knownTokens += 1;
          } else if (glossedSet.has(tok)) {
            glossedTokens += 1;
          } else {
            untaughtSet.add(tok);
          }
        }
      }

      const untaughtTokens = totalTokens - knownTokens - glossedTokens;
      const coveragePct =
        totalTokens > 0 ? Number((((knownTokens + glossedTokens) / totalTokens) * 100).toFixed(1)) : 0;
      const untaughtPct = totalTokens > 0 ? Number(((untaughtTokens / totalTokens) * 100).toFixed(1)) : 0;
      const sampleUntaught = [...untaughtSet].slice(0, 8);

      stats.push({
        id: p.id,
        dialectId: p.dialectId,
        unitId: p.unitId ?? null,
        unitNumber: uNum,
        totalTokens,
        knownTokens,
        glossedTokens,
        untaughtTokens,
        coveragePct,
        untaughtPct,
        sampleUntaught,
      });

      if (untaughtPct > 25) {
        addWarning(
          "passages",
          "i_plus_1_coverage",
          p.id,
          `Unit ${uNum ?? "?"} passage has ${untaughtPct}% untaught tokens (${knownTokens} known + ${glossedTokens} glossed / ${totalTokens} total, ${coveragePct}% covered). Sample: ${sampleUntaught.slice(0, 5).join(", ")}`
        );
      }
    }
  }

  return stats;
}

function collectMorphTipTelemetry(): MorphTipTelemetry {
  const emptyBucket = () => ({
    total: 0,
    withMemoryTip: 0,
    withoutMemoryTip: 0,
  });

  const telemetry: MorphTipTelemetry = {
    ...emptyBucket(),
    byDialect: {},
  };

  for (const d of MORPHOLOGY_DRILLS) {
    const hasMemory = isNonEmpty(d.memoryTip);
    const bucket = (telemetry.byDialect[d.dialectId] ??= emptyBucket());

    telemetry.total += 1;
    bucket.total += 1;
    if (hasMemory) {
      telemetry.withMemoryTip += 1;
      bucket.withMemoryTip += 1;
    } else {
      telemetry.withoutMemoryTip += 1;
      bucket.withoutMemoryTip += 1;
    }
  }

  return telemetry;
}

// ---------------------------------------------------------------------------
// Dialect validator
// ---------------------------------------------------------------------------

function validateDialect(bundle: DialectBundle): VerbCompletenessStat {
  const { dialectId, units, grammarNotes, skills, lexemes, verbs, scenarios } = bundle;
  const scope = dialectId;

  const unitIds = checkUniqueIds(scope, "unit", units);
  const grammarIds = checkUniqueIds(scope, "grammarNote", grammarNotes);
  const skillIds = checkUniqueIds(scope, "skill", skills);
  const lexemeIds = checkUniqueIds(scope, "lexeme", lexemes);
  checkUniqueIds(scope, "verb", verbs);
  checkUniqueIds(scope, "scenario", scenarios);

  const skillToUnit = new Map<string, string>();
  for (const skill of skills) {
    skillToUnit.set(skill.id, skill.unitId);
  }

  // Units
  for (const unit of units) {
    if (unit.dialectId !== dialectId) {
      addError(scope, "dialect_mismatch", unit.id, `Unit dialectId "${unit.dialectId}" != "${dialectId}"`);
    }
    if (NUMBER_DRILL_SLUG_RE.test(unit.slug) || NUMBER_DRILL_SLUG_RE.test(unit.title)) {
      if (!unit.id.endsWith("-u13")) {
        addWarning(scope, "number_drill", unit.id, `Unit "${unit.title}" looks like a number drill`);
      }
    }
  }

  // Grammar notes
  for (const note of grammarNotes) {
    if (note.dialectId !== dialectId) {
      addError(
        scope,
        "dialect_mismatch",
        note.id,
        `GrammarNote dialectId "${note.dialectId}" != "${dialectId}"`
      );
    }
    if (note.unitId && !unitIds.has(note.unitId)) {
      addError(scope, "fk_unit", note.id, `GrammarNote references missing unitId "${note.unitId}"`);
    }
    const allowUnvoweledNote = /whatsapp|texting|unvoweled/i.test(`${note.title} ${note.summary}`);
    for (const [idx, rule] of (note.rules ?? []).entries()) {
      const label = `rules[${idx}].exampleAr`;
      if (allowUnvoweledNote && /whatsapp|text|unvoweled|no harakat|drop/i.test(`${rule.label} ${rule.note ?? ""}`)) {
        if (stripArabicDiacritics(rule.exampleAr) !== rule.examplePlain.trim()) {
          addError(scope, "plain_mismatch", note.id, `${label} plain mismatch`);
        }
      } else {
        checkVoweledPair({
          scope,
          itemId: note.id,
          fieldLabel: label,
          voweled: rule.exampleAr,
          plain: rule.examplePlain,
        });
      }
      if (!isNonEmpty(rule.exampleTr)) {
        addError(scope, "empty_translit", note.id, `rules[${idx}].exampleTr is empty`);
      }
      if (!isNonEmpty(rule.exampleEn)) {
        addError(scope, "empty_translation", note.id, `rules[${idx}].exampleEn is empty`);
      }
      const allowIdiom = IDIOM_NOTE_RE.test(rule.note ?? "");
      checkFushaLeaks({
        scope,
        itemId: note.id,
        fieldLabel: label,
        text: rule.exampleAr,
        allowIdiom,
      });
      checkCrossDialectLeaks({
        dialectId,
        scope,
        itemId: note.id,
        fieldLabel: label,
        text: rule.exampleAr,
        contextText: `${rule.exampleEn} ${rule.note ?? ""}`,
        strict: false,
      });
    }
  }

  // Skills
  for (const skill of skills) {
    if (skill.dialectId !== dialectId) {
      addError(scope, "dialect_mismatch", skill.id, `Skill dialectId "${skill.dialectId}" != "${dialectId}"`);
    }
    if (!unitIds.has(skill.unitId)) {
      addError(scope, "fk_unit", skill.id, `Skill references missing unitId "${skill.unitId}"`);
    }
    if (skill.grammarNoteId && !grammarIds.has(skill.grammarNoteId)) {
      addError(
        scope,
        "fk_grammar",
        skill.id,
        `Skill references missing grammarNoteId "${skill.grammarNoteId}"`
      );
    }
    if (NUMBER_DRILL_SLUG_RE.test(skill.slug) || NUMBER_DRILL_SLUG_RE.test(skill.title)) {
      if (!skill.unitId.endsWith("-u13")) {
        addError(scope, "number_drill", skill.id, `Skill "${skill.title}" outside u13 looks like a pure number drill`);
      }
    }
  }

  // Lexemes
  const seenPlain = new Map<string, string>();
  const seenNormalizedLexeme = new Map<string, string>();
  for (const lex of lexemes) {
    if (lex.dialectId !== dialectId) {
      addError(scope, "dialect_mismatch", lex.id, `Lexeme dialectId "${lex.dialectId}" != "${dialectId}"`);
    }
    if (lex.unitId && !unitIds.has(lex.unitId)) {
      addError(scope, "fk_unit", lex.id, `Lexeme references missing unitId "${lex.unitId}"`);
    }
    if (lex.skillId && !skillIds.has(lex.skillId)) {
      addError(scope, "fk_skill", lex.id, `Lexeme references missing skillId "${lex.skillId}"`);
    }
    if (lex.unitId && lex.skillId) {
      const expectedUnit = skillToUnit.get(lex.skillId);
      if (expectedUnit && expectedUnit !== lex.unitId) {
        addError(
          scope,
          "fk_mismatch",
          lex.id,
          `Lexeme unitId "${lex.unitId}" does not match skill "${lex.skillId}" unitId "${expectedUnit}"`
        );
      }
    }

    // Harakat + exact stripped plain check
    checkVoweledPair({
      scope,
      itemId: lex.id,
      fieldLabel: "arabicVoweled",
      voweled: lex.arabicVoweled,
      plain: lex.arabicPlain,
    });

    if (isNonEmpty(lex.exampleAr)) {
      checkVoweledPair({
        scope,
        itemId: lex.id,
        fieldLabel: "exampleAr",
        voweled: lex.exampleAr,
        plain: lex.examplePlain ?? "",
      });
      if (!isNonEmpty(lex.exampleTr)) {
        addWarning(scope, "empty_translit", lex.id, "exampleTr is empty when exampleAr is present");
      }
      if (!isNonEmpty(lex.exampleEn)) {
        addWarning(scope, "empty_translation", lex.id, "exampleEn is empty when exampleAr is present");
      }
    }

    // Duplicate arabicPlain within dialect
    const plainKey = lex.arabicPlain.trim();
    if (plainKey) {
      const prev = seenPlain.get(plainKey);
      if (prev) {
        addError(
          scope,
          "duplicate_plain",
          lex.id,
          `Duplicate arabicPlain "${plainKey}" (already used by "${prev}")`
        );
      } else {
        seenPlain.set(plainKey, lex.id);
      }
    }

    // Normalized duplicate lexeme detector (same normalized arabicPlain + lowercase translationEn)
    const normPlain = normalizeArabicForComparison(lex.arabicPlain);
    const normTranslation = isNonEmpty(lex.translationEn) ? lex.translationEn.trim().toLowerCase() : "";
    if (normPlain && normTranslation) {
      const dupKey = `${normPlain}||${normTranslation}`;
      const prevLex = seenNormalizedLexeme.get(dupKey);
      if (prevLex) {
        addError(
          scope,
          "duplicate_lexeme",
          lex.id,
          `Duplicate normalized lexeme "${normPlain}" + "${normTranslation}" (already used by "${prevLex}")`
        );
      } else {
        seenNormalizedLexeme.set(dupKey, lex.id);
      }
    }

    // Non-empty translit[] and translationEn
    if (
      !Array.isArray(lex.translit) ||
      lex.translit.length === 0 ||
      !lex.translit.every((t) => isNonEmpty(t))
    ) {
      addError(scope, "empty_translit", lex.id, "translit[] must be a non-empty array of strings");
    }
    if (!isNonEmpty(lex.translationEn)) {
      addError(scope, "empty_translation", lex.id, "translationEn is empty");
    }

    // Practical A1 numbers are explicitly allowed inside u13 (Numbers, Prices & Clock Time)!
    if (
      isNonEmpty(lex.translationEn) &&
      NUMBER_ONLY_RE.test(lex.translationEn.trim()) &&
      !(lex.unitId?.endsWith("-u13"))
    ) {
      addWarning(
        scope,
        "number_outside_u13",
        lex.id,
        `Pure number-word lexeme outside u13: "${lex.translationEn}" (${lex.arabicVoweled})`
      );
    }

    // POS consistency guard
    if (lex.pos === "pron") {
      addError(scope, "pos_drift", lex.id, `Use standardized pos="pronoun" instead of "pron"`);
    }

    // No punctuation inside lexeme arabicVoweled
    if (/[؟...!?]/.test(lex.arabicVoweled)) {
      addWarning(scope, "lexeme_punctuation", lex.id, `Lexeme arabicVoweled contains punctuation: "${lex.arabicVoweled}"`);
    }

    // Fusha & cross-dialect leaks
    const allowIdiom =
      lex.register === "idiom" ||
      lex.register === "fusha_idiom" ||
      IDIOM_NOTE_RE.test(lex.notes ?? "");

    checkFushaLeaks({
      scope,
      itemId: lex.id,
      fieldLabel: "arabicVoweled",
      text: lex.arabicVoweled,
      allowIdiom,
    });
    if (isNonEmpty(lex.exampleAr)) {
      checkFushaLeaks({
        scope,
        itemId: lex.id,
        fieldLabel: "exampleAr",
        text: lex.exampleAr,
        allowIdiom,
      });
    }

    const ctx = `${lex.translationEn} ${lex.notes ?? ""} ${lex.exampleEn ?? ""}`;
    checkCrossDialectLeaks({
      dialectId,
      scope,
      itemId: lex.id,
      fieldLabel: "arabicVoweled",
      text: lex.arabicVoweled,
      contextText: ctx,
      strict: (lex.a1Tier ?? 1) === 1,
    });
    if (isNonEmpty(lex.exampleAr)) {
      checkCrossDialectLeaks({
        dialectId,
        scope,
        itemId: lex.id,
        fieldLabel: "exampleAr",
        text: lex.exampleAr,
        contextText: ctx,
        strict: false,
      });
    }
  }

  // Verbs
  let completePresentAndPast = 0;
  const incompleteVerbIds: string[] = [];

  for (const verb of verbs) {
    if (verb.dialectId !== dialectId) {
      addError(scope, "dialect_mismatch", verb.id, `Verb dialectId "${verb.dialectId}" != "${dialectId}"`);
    }
    if (verb.unitId && !unitIds.has(verb.unitId)) {
      addError(scope, "fk_unit", verb.id, `Verb references missing unitId "${verb.unitId}"`);
    }
    if (verb.lexemeId && !lexemeIds.has(verb.lexemeId)) {
      addError(scope, "fk_lexeme", verb.id, `Verb references missing lexemeId "${verb.lexemeId}"`);
    } else if (!verb.lexemeId) {
      addError(scope, "missing_verb_lexeme", verb.id, `Verb must link to a valid lexemeId so FSRS tracks verb drills`);
    }
    if (!isNonEmpty(verb.meaningEn)) {
      addError(scope, "empty_translation", verb.id, "Verb meaningEn is empty");
    }

    checkVoweledPair({
      scope,
      itemId: verb.id,
      fieldLabel: "lemmaAr",
      voweled: verb.lemmaAr,
      plain: verb.lemmaPlain,
    });
    checkFushaLeaks({
      scope,
      itemId: verb.id,
      fieldLabel: "lemmaAr",
      text: verb.lemmaAr,
    });
    checkCrossDialectLeaks({
      dialectId,
      scope,
      itemId: verb.id,
      fieldLabel: "lemmaAr",
      text: verb.lemmaAr,
      contextText: verb.meaningEn,
      strict: true,
    });

    const conjugations = verb.conjugations;
    if (!conjugations || typeof conjugations !== "object") {
      addError(scope, "verb_conjugation", verb.id, "Verb conjugations object is missing");
      continue;
    }

    let verbParadigmComplete = true;
    for (const requiredTense of ["present", "past"] as const) {
      const table = conjugations[requiredTense];
      if (!table || Object.keys(table).length === 0) {
        verbParadigmComplete = false;
        addError(
          scope,
          "verb_conjugation",
          verb.id,
          `Missing or empty required conjugation tense "${requiredTense}"`
        );
      } else {
        const missingKeys = REQUIRED_VERB_PRONOUN_KEYS.filter(
          (pronounKey) => !(pronounKey in table) || !table[pronounKey]
        );
        if (missingKeys.length > 0) {
          verbParadigmComplete = false;
          addError(
            scope,
            "verb_paradigm_incomplete",
            verb.id,
            `Tense "${requiredTense}" is missing required pronoun key(s): ${missingKeys.join(", ")}`
          );
        }
      }
    }
    if (verbParadigmComplete) {
      completePresentAndPast += 1;
    } else {
      incompleteVerbIds.push(verb.id);
    }

    for (const [tense, table] of Object.entries(conjugations)) {
      if (!ALLOWED_TENSE_KEYS.has(tense)) {
        addError(scope, "verb_tense_key", verb.id, `Invalid conjugation tense key "${tense}"`);
        continue;
      }
      if (!table || Object.keys(table).length === 0) {
        addError(scope, "verb_conjugation", verb.id, `Tense "${tense}" is present but empty`);
        continue;
      }
      const allowedPronouns =
        tense === "imperative"
          ? IMPERATIVE_KEYS
          : tense === "participle"
            ? PARTICIPLE_KEYS
            : STANDARD_PRONOUN_KEYS;

      for (const [pronoun, form] of Object.entries(table)) {
        if (!allowedPronouns.has(pronoun)) {
          addError(
            scope,
            "verb_pronoun_key",
            verb.id,
            `Invalid pronoun key "${pronoun}" in tense "${tense}"`
          );
        }
        if (!form || !isNonEmpty(form.ar) || !isNonEmpty(form.plain) || !isNonEmpty(form.tr)) {
          addError(
            scope,
            "verb_form_empty",
            verb.id,
            `Empty ar/plain/tr in "${tense}.${pronoun}"`
          );
          continue;
        }
        checkVoweledPair({
          scope,
          itemId: verb.id,
          fieldLabel: `${tense}.${pronoun}.ar`,
          voweled: form.ar,
          plain: form.plain,
        });
        checkFushaLeaks({
          scope,
          itemId: verb.id,
          fieldLabel: `${tense}.${pronoun}.ar`,
          text: form.ar,
        });
        checkCrossDialectLeaks({
          dialectId,
          scope,
          itemId: verb.id,
          fieldLabel: `${tense}.${pronoun}.ar`,
          text: form.ar,
          contextText: verb.meaningEn,
          strict: false,
        });
      }
    }
  }

  // Scenarios
  for (const sc of scenarios) {
    if (sc.dialectId !== dialectId) {
      addError(scope, "dialect_mismatch", sc.id, `Scenario dialectId "${sc.dialectId}" != "${dialectId}"`);
    }
    if (sc.unitId && !unitIds.has(sc.unitId)) {
      addError(scope, "fk_unit", sc.id, `Scenario references missing unitId "${sc.unitId}"`);
    }
    const turns = sc.turns ?? [];
    if (turns.length === 0) {
      addError(scope, "empty_scenario", sc.id, "Scenario has no turns");
      continue;
    }
    const turnIds = new Set(turns.map((t) => t.id));
    const allowUnvoweledScenario = /whatsapp|texting|unvoweled/i.test(`${sc.slug} ${sc.title} ${sc.setting}`);
    for (const [tIdx, turn] of turns.entries()) {
      const label = `turns[${tIdx}]`;
      if (allowUnvoweledScenario) {
        if (stripArabicDiacritics(turn.ar) !== turn.plain.trim()) {
          addError(scope, "plain_mismatch", sc.id, `${label}.ar plain mismatch`);
        }
      } else {
        checkVoweledPair({
          scope,
          itemId: sc.id,
          fieldLabel: `${label}.ar`,
          voweled: turn.ar,
          plain: turn.plain,
        });
      }
      if (!isNonEmpty(turn.tr)) {
        addError(scope, "empty_translit", sc.id, `${label}.tr is empty`);
      }
      if (!isNonEmpty(turn.en)) {
        addError(scope, "empty_translation", sc.id, `${label}.en is empty`);
      }
      checkFushaLeaks({
        scope,
        itemId: sc.id,
        fieldLabel: `${label}.ar`,
        text: turn.ar,
        metaQuotePrefix: `${sc.id}:${turn.id}`,
      });
      checkCrossDialectLeaks({
        dialectId,
        scope,
        itemId: sc.id,
        fieldLabel: `${label}.ar`,
        text: turn.ar,
        contextText: turn.en,
        strict: false,
      });
      for (const [cIdx, choice] of (turn.choices ?? []).entries()) {
        const cLabel = `${label}.choices[${cIdx}]`;
        if (allowUnvoweledScenario) {
          if (stripArabicDiacritics(choice.ar) !== choice.plain.trim()) {
            addError(scope, "plain_mismatch", sc.id, `${cLabel}.ar plain mismatch`);
          }
        } else {
          checkVoweledPair({
            scope,
            itemId: sc.id,
            fieldLabel: `${cLabel}.ar`,
            voweled: choice.ar,
            plain: choice.plain,
          });
        }
        if (!isNonEmpty(choice.tr)) {
          addError(scope, "empty_translit", sc.id, `${cLabel}.tr is empty`);
        }
        if (!isNonEmpty(choice.en)) {
          addError(scope, "empty_translation", sc.id, `${cLabel}.en is empty`);
        }
        if (choice.nextTurnId && !turnIds.has(choice.nextTurnId)) {
          addError(
            scope,
            "fk_turn",
            sc.id,
            `${cLabel}.nextTurnId "${choice.nextTurnId}" does not exist in scenario`
          );
        }
        if (choice.isBest) {
          checkFushaLeaks({ scope, itemId: sc.id, fieldLabel: `${cLabel}.ar`, text: choice.ar });
        }
      }
    }
  }

  return {
    dialectId,
    totalVerbs: verbs.length,
    completePresentAndPast,
    incompleteVerbIds,
  };
}

// ---------------------------------------------------------------------------
// Contrast pairs validator
// ---------------------------------------------------------------------------

const ALLOWED_CONTRAST_CATEGORIES = new Set([
  "question",
  "negation",
  "grammar",
  "vocab",
  "false_friend",
]);

function validateContrastPairs(pairs: ContrastPairLike[]): Record<string, number> {
  const scope = "contrast";
  checkUniqueIds(scope, "contrastPair", pairs);
  const categoryCounts: Record<string, number> = {};

  for (const pair of pairs) {
    categoryCounts[pair.category] = (categoryCounts[pair.category] ?? 0) + 1;
    if (!ALLOWED_CONTRAST_CATEGORIES.has(pair.category)) {
      addError(scope, "contrast_category", pair.id, `Invalid category "${pair.category}"`);
    }

    checkVoweledPair({
      scope,
      itemId: pair.id,
      fieldLabel: "shamiAr",
      voweled: pair.shamiAr,
      plain: pair.shamiPlain,
    });
    checkVoweledPair({
      scope,
      itemId: pair.id,
      fieldLabel: "algerianAr",
      voweled: pair.algerianAr,
      plain: pair.algerianPlain,
    });

    if (!isNonEmpty(pair.shamiTr)) {
      addError(scope, "empty_translit", pair.id, "shamiTr is empty");
    }
    if (!isNonEmpty(pair.algerianTr)) {
      addError(scope, "empty_translit", pair.id, "algerianTr is empty");
    }
    if (!isNonEmpty(pair.english)) {
      addError(scope, "empty_translation", pair.id, "english is empty");
    }
    if (!isNonEmpty(pair.trapNote)) {
      addError(scope, "empty_trap_note", pair.id, "trapNote is empty");
    }

    checkFushaLeaks({ scope, itemId: pair.id, fieldLabel: "shamiAr", text: pair.shamiAr });
    checkFushaLeaks({ scope, itemId: pair.id, fieldLabel: "algerianAr", text: pair.algerianAr });

    checkCrossDialectLeaks({
      dialectId: "shami",
      scope,
      itemId: pair.id,
      fieldLabel: "shamiAr",
      text: pair.shamiAr,
      contextText: `${pair.english} ${pair.concept}`,
      strict: pair.category !== "false_friend",
    });
    checkCrossDialectLeaks({
      dialectId: "algerian",
      scope,
      itemId: pair.id,
      fieldLabel: "algerianAr",
      text: pair.algerianAr,
      contextText: `${pair.english} ${pair.concept}`,
      strict: pair.category !== "false_friend",
    });
  }

  return categoryCounts;
}

// ---------------------------------------------------------------------------
// Reporting & entry point
// ---------------------------------------------------------------------------

function formatIssueList(title: string, items: Issue[], limit = 60): void {
  if (items.length === 0) return;
  console.log(`\n${title} (${items.length}):`);
  const byRule = new Map<string, number>();
  for (const it of items) {
    const k = `${it.scope}:${it.rule}`;
    byRule.set(k, (byRule.get(k) ?? 0) + 1);
  }
  const breakdown = [...byRule.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([k, n]) => `${k}=${n}`)
    .join(", ");
  console.log(`  Breakdown: ${breakdown}`);

  for (const it of items.slice(0, limit)) {
    console.log(`  - [${it.scope}/${it.rule}] ${it.itemId}: ${it.message}`);
  }
  if (items.length > limit) {
    console.log(`  ... and ${items.length - limit} more.`);
  }
}

function validateMorphologyAndPassages(allUnitIds: Set<string>, allSkillIds: Set<string>): void {
  checkUniqueIds("morph", "morphologyDrill", MORPHOLOGY_DRILLS);
  for (const d of MORPHOLOGY_DRILLS) {
    if (d.unitId && !allUnitIds.has(d.unitId)) {
      addError("morph", "fk_unit", d.id, `Morphology drill references missing unitId "${d.unitId}"`);
    }
    if (d.skillId && !allSkillIds.has(d.skillId)) {
      addError("morph", "fk_skill", d.id, `Morphology drill references missing skillId "${d.skillId}"`);
    }
    checkVoweledPair({
      scope: "morph",
      itemId: d.id,
      fieldLabel: "resultAr",
      voweled: d.resultAr,
      plain: d.resultPlain,
    });
  }

  checkUniqueIds("passages", "readingPassage", READING_PASSAGES);
  for (const p of READING_PASSAGES) {
    if (p.unitId && !allUnitIds.has(p.unitId)) {
      addError("passages", "fk_unit", p.id, `Passage references missing unitId "${p.unitId}"`);
    }
    for (const [idx, line] of p.lines.entries()) {
      const allowPlain = /whatsapp|text/i.test(`${p.format} ${p.title}`);
      if (allowPlain) {
        if (stripArabicDiacritics(line.ar) !== line.plain.trim()) {
          addError("passages", "plain_mismatch", p.id, `lines[${idx}].plain mismatch`);
        }
      } else {
        checkVoweledPair({
          scope: "passages",
          itemId: p.id,
          fieldLabel: `lines[${idx}].ar`,
          voweled: line.ar,
          plain: line.plain,
        });
      }
      if (!isNonEmpty(line.tr) || !isNonEmpty(line.en)) {
        addError("passages", "empty_gloss", p.id, `lines[${idx}] missing tr or en`);
      }
    }
  }
}

function validateNateqCorpus(): { total: number; uniqueIds: number } {
  const nateqPath = path.resolve(process.cwd(), "src/data/generated/nateq-levantine.json");
  if (!fs.existsSync(nateqPath)) return { total: 0, uniqueIds: 0 };
  const rows = JSON.parse(fs.readFileSync(nateqPath, "utf8")) as Array<{ id: string; arabicPlain: string }>;
  const seen = new Set<string>();
  for (const r of rows) {
    if (seen.has(r.id)) {
      addError("nateq", "duplicate_id", r.id, `Duplicate Nateq ID "${r.id}" (plain: "${r.arabicPlain}")`);
    }
    seen.add(r.id);
  }
  return { total: rows.length, uniqueIds: seen.size };
}

function checkUnitContiguous(scope: string, unitList: UnitLike[]): void {
  if (unitList.length === 0) {
    addError(scope, "unit_order", scope, "Unit list is empty; expected contiguous units 0..N");
    return;
  }
  const nums = unitList.map((u) => u.unitNumber).sort((a, b) => a - b);
  for (let i = 0; i < nums.length; i += 1) {
    if (nums[i] !== i) {
      addError(scope, "unit_order", scope, `Unit numbers must be contiguous 0..${nums.length - 1}, got [${nums.join(",")}]`);
      break;
    }
  }
}

function validateStarterTrack(pack: LanguagePack, bundle: DialectBundle): VerbCompletenessStat {
  const { dialectId: trackId, units, grammarNotes, skills, lexemes, verbs, scenarios } = bundle;
  const scope = trackId;
  const trackMeta = pack.tracks.find((t) => t.id === trackId);
  const idPrefix = trackMeta?.idPrefix ?? "";

  if (units.length === 0) addError(scope, "empty_units", scope, "Starter track has no units");
  if (grammarNotes.length === 0) {
    addError(scope, "empty_grammar", scope, "Starter track has no grammar notes");
  }
  if (skills.length === 0) addError(scope, "empty_skills", scope, "Starter track has no skills");
  if (lexemes.length === 0) addError(scope, "empty_lexemes", scope, "Starter track has no lexemes");
  if (verbs.length === 0) addError(scope, "empty_verbs", scope, "Starter track has no verbs");
  if (scenarios.length === 0) {
    addError(scope, "empty_scenarios", scope, "Starter track has no scenarios");
  }

  const unitIds = checkUniqueIds(scope, "unit", units);
  const grammarIds = checkUniqueIds(scope, "grammarNote", grammarNotes);
  const skillIds = checkUniqueIds(scope, "skill", skills);
  checkUniqueIds(scope, "lexeme", lexemes);
  checkUniqueIds(scope, "verb", verbs);
  checkUniqueIds(scope, "scenario", scenarios);

  const checkPrefix = (kind: string, id: string) => {
    if (idPrefix && !id.startsWith(idPrefix)) {
      addError(
        scope,
        "id_prefix",
        id,
        `${kind} id "${id}" must start with track prefix "${idPrefix}"`
      );
    }
  };

  for (const unit of units) {
    checkPrefix("unit", unit.id);
    if (unit.dialectId !== trackId) {
      addError(scope, "dialect_mismatch", unit.id, `Unit dialectId "${unit.dialectId}" != "${trackId}"`);
    }
    if (!isNonEmpty(unit.title)) {
      addError(scope, "empty_title", unit.id, "Unit title is empty");
    }
  }

  for (const note of grammarNotes) {
    checkPrefix("grammarNote", note.id);
    if (note.dialectId !== trackId) {
      addError(scope, "dialect_mismatch", note.id, `GrammarNote dialectId "${note.dialectId}" != "${trackId}"`);
    }
    if (note.unitId && !unitIds.has(note.unitId)) {
      addError(scope, "fk_unit", note.id, `GrammarNote references missing unitId "${note.unitId}"`);
    }
    if (!isNonEmpty(note.title) || !isNonEmpty(note.summary)) {
      addError(scope, "empty_grammar_field", note.id, "GrammarNote title or summary is empty");
    }
  }

  for (const skill of skills) {
    checkPrefix("skill", skill.id);
    if (skill.dialectId !== trackId) {
      addError(scope, "dialect_mismatch", skill.id, `Skill dialectId "${skill.dialectId}" != "${trackId}"`);
    }
    if (!unitIds.has(skill.unitId)) {
      addError(scope, "fk_unit", skill.id, `Skill references missing unitId "${skill.unitId}"`);
    }
    if (skill.grammarNoteId && !grammarIds.has(skill.grammarNoteId)) {
      addError(scope, "fk_grammar", skill.id, `Skill references missing grammarNoteId "${skill.grammarNoteId}"`);
    }
  }

  for (const lex of lexemes) {
    checkPrefix("lexeme", lex.id);
    if (lex.dialectId !== trackId) {
      addError(scope, "dialect_mismatch", lex.id, `Lexeme dialectId "${lex.dialectId}" != "${trackId}"`);
    }
    if (lex.unitId && !unitIds.has(lex.unitId)) {
      addError(scope, "fk_unit", lex.id, `Lexeme references missing unitId "${lex.unitId}"`);
    }
    if (lex.skillId && !skillIds.has(lex.skillId)) {
      addError(scope, "fk_skill", lex.id, `Lexeme references missing skillId "${lex.skillId}"`);
    }
    if (!isNonEmpty(lex.arabicVoweled) || !isNonEmpty(lex.arabicPlain)) {
      addError(scope, "empty_target", lex.id, "Lexeme target text is empty");
    }
    if (!isNonEmpty(lex.translationEn)) {
      addError(scope, "empty_translation", lex.id, "Lexeme translationEn is empty");
    }
    if (!Array.isArray(lex.translit) || lex.translit.length === 0 || !lex.translit.every((t) => isNonEmpty(t))) {
      addError(scope, "empty_translit", lex.id, "Lexeme translit[] must be non-empty");
    }
  }

  let completeVerbs = 0;
  const incompleteVerbIds: string[] = [];
  for (const verb of verbs) {
    checkPrefix("verb", verb.id);
    if (verb.dialectId !== trackId) {
      addError(scope, "dialect_mismatch", verb.id, `Verb dialectId "${verb.dialectId}" != "${trackId}"`);
    }
    if (verb.unitId && !unitIds.has(verb.unitId)) {
      addError(scope, "fk_unit", verb.id, `Verb references missing unitId "${verb.unitId}"`);
    }
    if (!isNonEmpty(verb.lemmaAr) || !isNonEmpty(verb.lemmaPlain)) {
      addError(scope, "empty_verb_lemma", verb.id, "Verb lemma is empty");
    }
    if (!isNonEmpty(verb.meaningEn)) {
      addError(scope, "empty_translation", verb.id, "Verb meaningEn is empty");
    }
    const presentTable = verb.conjugations?.present;
    if (!presentTable || Object.keys(presentTable).length < 4) {
      addError(scope, "verb_conjugation", verb.id, "Starter verb must have present tense forms");
      incompleteVerbIds.push(verb.id);
    } else {
      completeVerbs += 1;
      for (const [pronoun, form] of Object.entries(presentTable)) {
        if (!form || !isNonEmpty(form.ar) || !isNonEmpty(form.plain) || !isNonEmpty(form.tr)) {
          addError(scope, "verb_form_empty", verb.id, `Empty ar/plain/tr in present.${pronoun}`);
        }
      }
    }
  }

  for (const sc of scenarios) {
    checkPrefix("scenario", sc.id);
    if (sc.dialectId !== trackId) {
      addError(scope, "dialect_mismatch", sc.id, `Scenario dialectId "${sc.dialectId}" != "${trackId}"`);
    }
    if (sc.unitId && !unitIds.has(sc.unitId)) {
      addError(scope, "fk_unit", sc.id, `Scenario references missing unitId "${sc.unitId}"`);
    }
    const turns = sc.turns ?? [];
    if (turns.length === 0) {
      addError(scope, "empty_scenario", sc.id, "Scenario has no turns");
      continue;
    }
    const turnIds = new Set(turns.map((t) => t.id));
    for (const [tIdx, turn] of turns.entries()) {
      if (!isNonEmpty(turn.ar) || !isNonEmpty(turn.plain) || !isNonEmpty(turn.en)) {
        addError(scope, "empty_turn", sc.id, `turns[${tIdx}] missing text or translation`);
      }
      for (const [cIdx, choice] of (turn.choices ?? []).entries()) {
        if (choice.nextTurnId && !turnIds.has(choice.nextTurnId)) {
          addError(
            scope,
            "fk_turn",
            sc.id,
            `turns[${tIdx}].choices[${cIdx}].nextTurnId "${choice.nextTurnId}" does not exist`
          );
        }
      }
    }
  }

  return {
    dialectId: trackId,
    totalVerbs: verbs.length,
    completePresentAndPast: completeVerbs,
    incompleteVerbIds,
  };
}

async function main(): Promise<void> {
  const jsonOutput = process.argv.includes("--json");

  const loadedEntries: Array<{ pack: LanguagePack; bundle: DialectBundle }> = [];
  for (const pack of LANGUAGE_PACKS) {
    for (const track of pack.tracks) {
      const seed = await pack.loadCurriculum(track.id);
      loadedEntries.push({
        pack,
        bundle: {
          dialectId: track.id as DialectId,
          units: seed.units as unknown as UnitLike[],
          grammarNotes: seed.grammarNotes as unknown as GrammarNoteLike[],
          skills: seed.skills as unknown as SkillLike[],
          lexemes: seed.lexemes as unknown as LexemeLike[],
          verbs: seed.verbs as unknown as VerbLike[],
          scenarios: seed.scenarios as unknown as ScenarioLike[],
        },
      });
    }
  }

  // Cross-pack ID uniqueness checks across all entity types
  const globalOwners: Record<string, Map<string, string>> = {
    unit: new Map<string, string>(),
    grammarNote: new Map<string, string>(),
    skill: new Map<string, string>(),
    lexeme: new Map<string, string>(),
    verb: new Map<string, string>(),
    scenario: new Map<string, string>(),
  };
  const checkGlobalOwner = (kind: keyof typeof globalOwners, trackId: string, items: Array<{ id: string }>) => {
    const map = globalOwners[kind]!;
    for (const item of items) {
      const prev = map.get(item.id);
      if (prev && prev !== trackId) {
        addError(
          "registry",
          `cross_pack_${kind}_id`,
          item.id,
          `${kind} ID "${item.id}" collides across tracks "${prev}" and "${trackId}"`
        );
      } else {
        map.set(item.id, trackId);
      }
    }
  };
  for (const { bundle } of loadedEntries) {
    checkGlobalOwner("unit", bundle.dialectId, bundle.units);
    checkGlobalOwner("grammarNote", bundle.dialectId, bundle.grammarNotes);
    checkGlobalOwner("skill", bundle.dialectId, bundle.skills);
    checkGlobalOwner("lexeme", bundle.dialectId, bundle.lexemes);
    checkGlobalOwner("verb", bundle.dialectId, bundle.verbs);
    checkGlobalOwner("scenario", bundle.dialectId, bundle.scenarios);
  }

  const bundles = loadedEntries.map((e) => e.bundle);
  const arabicBundles = loadedEntries
    .filter((e) => e.pack.id === "arabic")
    .map((e) => e.bundle);
  const verbStats: Record<string, VerbCompletenessStat> = {};

  for (const { pack, bundle } of loadedEntries) {
    checkUnitContiguous(bundle.dialectId, bundle.units);
    if (pack.id === "arabic") {
      verbStats[bundle.dialectId] = validateDialect(bundle);
    } else {
      verbStats[bundle.dialectId] = validateStarterTrack(pack, bundle);
    }
  }

  const contrastCats = validateContrastPairs(CONTRAST_PAIRS);
  const allUnitIds = new Set(bundles.flatMap((b) => b.units.map((u) => u.id)));
  const allSkillIds = new Set(bundles.flatMap((b) => b.skills.map((s) => s.id)));
  validateMorphologyAndPassages(allUnitIds, allSkillIds);
  const passageCoverage = auditPassageCoverage(arabicBundles);
  const passageQuestionBalance = auditPassageQuestionBalance(arabicBundles);
  const scenarioCoverage = auditScenarioCoverage(arabicBundles);
  const clozeCoverage = auditClozeCoverage(arabicBundles);
  const scenarioBalance = auditScenarioPedagogyBalance(arabicBundles);
  const morphTips = collectMorphTipTelemetry();
  const nateqStats = validateNateqCorpus();

  const getTierMap = (items: LexemeLike[]) => {
    const tiers: Record<string, number> = {};
    for (const l of items) {
      const t = `T${l.a1Tier ?? 0}`;
      tiers[t] = (tiers[t] ?? 0) + 1;
    }
    return tiers;
  };

  const countTiers = (items: LexemeLike[]) =>
    Object.entries(getTierMap(items))
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([t, n]) => `${t}:${n}`)
      .join(" ");

  const dialectSummaries = bundles.map((d) => {
    const morphN = MORPHOLOGY_DRILLS.filter((m) => m.dialectId === d.dialectId).length;
    const pStats = passageCoverage.filter((p) => p.dialectId === d.dialectId);
    const avgCoveragePct =
      pStats.length > 0
        ? Number((pStats.reduce((sum, p) => sum + p.coveragePct, 0) / pStats.length).toFixed(1))
        : 0;
    const maxUnitNumber = d.units.length > 0 ? Math.max(...d.units.map((u) => u.unitNumber)) : -1;
    return {
      dialectId: d.dialectId,
      units: d.units.length,
      unitRange: d.units.length > 0 ? `0..${maxUnitNumber}` : "empty",
      grammarNotes: d.grammarNotes.length,
      skills: d.skills.length,
      lexemes: d.lexemes.length,
      tiers: getTierMap(d.lexemes),
      verbs: d.verbs.length,
      verbParadigmsComplete: verbStats[d.dialectId]?.completePresentAndPast ?? 0,
      verbParadigmsIncomplete: verbStats[d.dialectId]?.incompleteVerbIds ?? [],
      scenarios: d.scenarios.length,
      morphologyDrills: morphN,
      passages: pStats.length,
      passageAvgCoveragePct: avgCoveragePct,
      passagesAbove25PctUntaught: pStats.filter((p) => p.untaughtPct > 25).length,
    };
  });

  if (jsonOutput) {
    const report = {
      validatorVersion: 2,
      ok: errors.length === 0,
      errorCount: errors.length,
      warningCount: warnings.length,
      dialects: dialectSummaries,
      nateq: nateqStats,
      contrastPairs: { total: CONTRAST_PAIRS.length, categories: contrastCats },
      morphologyTips: morphTips,
      verbCompleteness: verbStats,
      passageCoverage,
      passageQuestionBalance,
      scenarioCoverage,
      clozeCoverage,
      scenarioBalance,
      info,
      warnings,
      errors,
    };
    console.log(JSON.stringify(report, null, 2));
    if (errors.length > 0) process.exit(1);
    return;
  }

  console.log("=== Speaq Curriculum Validation Report (v2) ===");
  for (const d of bundles) {
    const summary = dialectSummaries.find((s) => s.dialectId === d.dialectId)!;
    console.log(
      `${d.dialectId.toUpperCase().padEnd(9)} | units=${summary.units} (${summary.unitRange}) grammar=${summary.grammarNotes} skills=${summary.skills} lexemes=${summary.lexemes} (${countTiers(d.lexemes)}) verbs=${summary.verbs} (8/8:${summary.verbParadigmsComplete}/${summary.verbs}) scenarios=${summary.scenarios} morph=${summary.morphologyDrills} passages=${summary.passages} (i+1 avg:${summary.passageAvgCoveragePct}%)`
    );
  }
  console.log(`NATEQ     | total=${nateqStats.total} uniqueIds=${nateqStats.uniqueIds}`);
  const catSummary = Object.entries(contrastCats)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, n]) => `${k}:${n}`)
    .join(" ");
  console.log(`CONTRAST  | pairs=${CONTRAST_PAIRS.length} (${catSummary})`);
  console.log(
    `MORPH TIP | total=${morphTips.total} memoryTip=${morphTips.withMemoryTip} missing=${morphTips.withoutMemoryTip}`
  );
  console.log("\nSCENARIO PEDAGOGY BALANCE (strict-longest <=50%, mean-ratio <=1.25x, '!' diff <=±12pp):");
  for (const dBal of scenarioBalance) {
    console.log(
      `  ${dBal.dialectId.toUpperCase()} | turns=${dBal.turns} | global strict ar=${dBal.globalStrictArRate}% tr=${dBal.globalStrictTrRate}% en=${dBal.globalStrictEnRate}% | meanRatio ar=${dBal.globalMeanRatioAr}x tr=${dBal.globalMeanRatioTr}x en=${dBal.globalMeanRatioEn}x | '!' best=${dBal.bestBangPct}% dist=${dBal.distractorBangPct}% (${dBal.bangDiffPp > 0 ? "+" : ""}${dBal.bangDiffPp}pp)`
    );
    for (const s of dBal.scenarios) {
      const flag = s.flagged ? "FAIL" : "OK  ";
      console.log(
        `    [${flag}] ${s.id.padEnd(14)} ${String(s.unitId ?? "").padEnd(13)} | n=${s.turns} | strict ar=${s.strictAr}/${s.turns}(${s.strictArRate.toFixed(0)}%) tr=${s.strictTr}/${s.turns}(${s.strictTrRate.toFixed(0)}%) en=${s.strictEn}/${s.turns}(${s.strictEnRate.toFixed(0)}%) | ratio ar=${s.meanRatioAr.toFixed(2)} tr=${s.meanRatioTr.toFixed(2)} en=${s.meanRatioEn.toFixed(2)}`
      );
    }
  }

  console.log("\nSCENARIO i+1 CUMULATIVE VOCAB AUDIT (exact vs T1-morph vs T1+T2-morph):");
  for (const b of arabicBundles) {
    const rows = scenarioCoverage.filter((s) => s.dialectId === b.dialectId);
    for (const r of rows) {
      console.log(
        `  ${r.id.padEnd(14)} u${String(r.unitNumber ?? "?").padStart(2, "0")} | exact=${String(r.unseenTokens).padStart(3)}/${String(r.totalTokens).padStart(3)} (${r.unseenPct.toFixed(1).padStart(4)}%) T1-morph=${String(r.t1MorphUnseenTokens).padStart(3)}/${String(r.totalTokens).padStart(3)} (${r.t1MorphUnseenPct.toFixed(1).padStart(4)}%) T1+T2-morph=${String(r.morphUnseenTokens).padStart(3)}/${String(r.totalTokens).padStart(3)} (${r.morphUnseenPct.toFixed(1).padStart(4)}%) | sample: ${r.sampleMorphUnseen.slice(0, 5).join(", ")}`
      );
    }
  }

  console.log("\nCLOZE (single-word exampleAr) i+1 CUMULATIVE VOCAB AUDIT (exact / T1-morph / T1+T2-morph):");
  for (const b of arabicBundles) {
    const a1Rows = clozeCoverage.filter((c) => c.dialectId === b.dialectId && c.unitNumber <= 6);
    console.log(
      `  ${b.dialectId.toUpperCase().padEnd(8)} A1 | ` +
        a1Rows
          .map(
            (r) =>
              `u${String(r.unitNumber).padStart(2, "0")}=${r.unseenCtxPct.toFixed(1)}/${r.t1MorphUnseenCtxPct.toFixed(1)}/${r.morphUnseenCtxPct.toFixed(1)}%`
          )
          .join("  ")
    );
    const a2Rows = clozeCoverage.filter(
      (c) => c.dialectId === b.dialectId && c.unitNumber >= 9 && c.clozeItems > 0
    );
    if (a2Rows.length > 0) {
      console.log(
        `  ${b.dialectId.toUpperCase().padEnd(8)} A2 | ` +
          a2Rows
            .map(
              (r) =>
                `u${String(r.unitNumber).padStart(2, "0")}=${r.unseenCtxPct.toFixed(1)}/${r.t1MorphUnseenCtxPct.toFixed(1)}/${r.morphUnseenCtxPct.toFixed(1)}%`
            )
            .join("  ")
      );
    }
  }

  console.log("\nPASSAGE COMPREHENSION QUESTION LENGTH BALANCE (longest 15-40%, shortest <=40%, meanRatio 0.85-1.25x):");
  for (const pb of passageQuestionBalance) {
    const flag =
      pb.strictLongest / pb.questions > PASSAGE_Q_MAX_STRICT_LONGEST ||
      pb.strictLongest / pb.questions < PASSAGE_Q_MIN_STRICT_LONGEST ||
      pb.strictShortest / pb.questions > PASSAGE_Q_MAX_STRICT_SHORTEST ||
      pb.meanRatio < PASSAGE_Q_MIN_MEAN_RATIO ||
      pb.meanRatio > PASSAGE_Q_MAX_MEAN_RATIO
        ? "WARN"
        : "OK  ";
    console.log(
      `  [${flag}] ${pb.dialectId.toUpperCase().padEnd(8)} | n=${pb.questions} | strictLongest=${pb.strictLongest}/${pb.questions}(${pb.strictLongestPct}%) strictShortest=${pb.strictShortest}/${pb.questions}(${pb.strictShortestPct}%) meanRatio=${pb.meanRatio}x`
    );
  }

  console.log("\nPASSAGE i+1 CUMULATIVE VOCAB AUDIT:");
  for (const d of bundles) {
    const rows = passageCoverage
      .filter((p) => p.dialectId === d.dialectId)
      .sort((a, b) => (a.unitNumber ?? 999) - (b.unitNumber ?? 999) || a.id.localeCompare(b.id));
    for (const r of rows) {
      const flag = r.untaughtPct > 25 ? "WARN" : "OK  ";
      console.log(
        `  [${flag}] ${r.id.padEnd(14)} u${String(r.unitNumber ?? "?").padStart(2, "0")} | known=${String(r.knownTokens).padStart(2)} glossed=${String(r.glossedTokens).padStart(2)} untaught=${String(r.untaughtTokens).padStart(2)} / ${String(r.totalTokens).padStart(3)} | covered=${r.coveragePct.toFixed(1)}% untaught=${r.untaughtPct.toFixed(1)}%`
      );
    }
  }

  if (info.length > 0) {
    formatIssueList("INFO (allowlisted)", info, 40);
  }
  formatIssueList("WARNINGS", warnings, 40);
  formatIssueList("ERRORS", errors, 80);

  if (errors.length > 0) {
    console.error(`\nFAIL: ${errors.length} error(s), ${warnings.length} warning(s).`);
    process.exit(1);
  }
  console.log(`\nPASS: 0 errors, ${warnings.length} warning(s).`);
}

void main().catch((err) => {
  console.error("Validation failed:", err);
  process.exit(1);
});
