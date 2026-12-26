import type { DialectId } from "@/db/schema";
import {
  normalizeArabicForComparison,
  stripArabicDiacritics,
  uniqueStrings,
} from "./translit";

/**
 * The 14 Arabic sun letters (الحروف الشمسية).
 * The `l` of the definite article (`el-` / `il-` / `ال`) assimilates fully
 * into a following sun letter, doubling it.
 */
export const SUN_LETTERS: ReadonlySet<string> = new Set([
  "ت",
  "ث",
  "د",
  "ذ",
  "ر",
  "ز",
  "س",
  "ش",
  "ص",
  "ض",
  "ط",
  "ظ",
  "ل",
  "ن",
]);

const SUN_AR_TO_LATIN_SHAMI: Record<string, string> = {
  ت: "t",
  ث: "th",
  د: "d",
  ذ: "dh",
  ر: "r",
  ز: "z",
  س: "s",
  ش: "sh",
  ص: "S",
  ض: "D",
  ط: "T",
  ظ: "Z",
  ل: "l",
  ن: "n",
};

const SUN_AR_TO_LATIN_DARJA: Record<string, string> = {
  ...SUN_AR_TO_LATIN_SHAMI,
  ش: "ch",
};

const LATIN_SUN_DIGRAPHS = ["sh", "ch", "th", "dh"] as const;
const LATIN_SUN_SINGLES = new Set([
  "t",
  "d",
  "r",
  "z",
  "s",
  "l",
  "n",
  "S",
  "D",
  "T",
  "Z",
]);

const DIACRITIC_CHAR_RE =
  /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08E1\u08E3-\u08FF]/;
const ARABIC_LETTER_RE = /[\u0621-\u064A]/;
const SUKUN = "\u0652";
const FATHA = "\u064E";
const KASRA = "\u0650";
const DAMMA = "\u064F";
const SHADDA = "\u0651";

const SHORT_VOWEL_NAME: Record<string, "a" | "i" | "u"> = {
  [FATHA]: "a",
  [KASRA]: "i",
  [DAMMA]: "u",
};

/**
 * Shared dialect & register markers (single source of truth for both
 * `phonology.ts` and `diagnostics.ts`).
 *
 * NOTE: Words shared across both dialects (most notably `راح` — "went" in
 * Shami and future marker in Algerian Darja) are intentionally excluded from
 * both dialect-exclusive lists so they never trigger false-positive leaks.
 */
export const FUSHA_MARKERS: Record<string, string> = {
  هل: "Use intonation (or شُو / وَاش) instead of Fusha هَلْ.",
  ماذا: "Use شُو (Shami) or وَاش (Algerian), never Fusha مَاذَا.",
  لماذا: "Use لِيش (Shami) or عْلَاش (Algerian), never Fusha لِمَاذَا.",
  سوف: "Use رَح (Shami) or رَاح/غَادِي (Algerian), never Fusha سَوْفَ.",
  ليس: "Use مِش/مُو (Shami) or مَاشِي (Algerian), never Fusha لَيْسَ.",
  لكنني: "Use بَسّ أَنَا (Shami) or بَصَّحْ أَنَا (Algerian) instead of Fusha لٰكِنَّنِي.",
  اريد: "Use بِدِّي (Shami) or نَحَبّ/بْغِيت (Algerian), never Fusha أُرِيدُ.",
  اين: "Use وِين in both Shami and Algerian instead of Fusha أَيْنَ.",
  "كيف حالك": "Say كِيفَك/كِيفِك (Shami) or وَاش رَاك / لَابَاس (Algerian).",
};

export const SHAMI_EXCLUSIVE: readonly string[] = [
  "بدي",
  "بدك",
  "هلق",
  "هلا",
  "شو",
  "ليش",
  "منيح",
  "كتير",
  "تبع",
  "عم",
  "مش",
  "اديش",
  "ايمتى",
];

export const ALGERIAN_EXCLUSIVE: readonly string[] = [
  "راني",
  "راك",
  "راهو",
  "راها",
  "بزاف",
  "واش",
  "علاش",
  "شحال",
  "وقتاش",
  "ماشي",
  "تاع",
  "بغيت",
  "غادي",
  "بصح",
  "زعما",
  "خويا",
  "صحا",
  "دروك",
  "درك",
  "دركا",
  "كاين",
  "ماكاينش",
];

/**
 * Authentic everyday Algiers Darja French loanwords (code-switching staples,
 * NOT errors!). Stored normalized (lowercase, diacritic-stripped accents).
 */
export const ALGERIAN_FRENCH_LOANS: ReadonlySet<string> = new Set([
  "probleme",
  "normal",
  "normalement",
  "telephone",
  "portable",
  "weekend",
  "facture",
  "bricole",
  "bricoler",
  "bricoli",
  "charji",
  "charger",
  "chargeur",
  "merci",
  "pardon",
  "bonjour",
  "bonsoir",
  "tranquille",
  "serieux",
  "grave",
  "sympa",
  "voila",
  "deja",
  "direct",
  "attention",
  "courage",
  "chance",
  "service",
  "niveau",
  "systeme",
  "solution",
  "idee",
  "habitude",
  "ambiance",
  "bureau",
  "travail",
  "conge",
  "retard",
  "avance",
  "parking",
  "garage",
  "voiture",
  "metro",
  "tramway",
  "taxi",
  "station",
  "billet",
  "ticket",
  "marche",
  "supermarche",
  "pharmacie",
  "medecin",
  "rendez-vous",
  "rendezvous",
  "contrat",
  "papier",
  "dossier",
  "banque",
  "compte",
  "carte",
  "credit",
  "reseau",
  "internet",
  "message",
  "connexion",
  "application",
  "commander",
  "livraison",
  "annuler",
  "confirmer",
  "reserver",
  "verifier",
  "profiter",
  "decider",
  "essayer",
  "garer",
  "brancher",
  "bloquer",
  "changer",
  "couper",
  "demarrer",
  "gerer",
  "lancer",
  "cuisine",
  "balcon",
  "douche",
  "machine",
  "frigidaire",
  "climatiseur",
  "chauffage",
  "appartement",
  "quartier",
  "lycee",
  "stage",
  "examen",
  "valise",
  "cadeau",
  "surprise",
  "vacances",
  "plage",
  "piscine",
  "poubelle",
  "trottoir",
  "tomate",
  "sandwich",
  "pizza",
  "match",
  "equipe",
  "film",
  "serie",
  "musique",
  "photo",
  "video",
  "bref",
  "exactement",
  "tilifun",
  "wikand",
  "faktur",
  "nurmal",
  "brikul",
  "prublam",
  // Common Arabic-script spellings of Algiers French loans (normalized)
  "تليفون",
  "بروبلام",
  "نورمال",
  "ويكاند",
  "فاكتور",
  "بريكول",
  "بورطابل",
  "كونجي",
  "دوسي",
  "مارشي",
  "كارطه",
  "رونديفو",
]);

export function isSunLetter(ch: string): boolean {
  return SUN_LETTERS.has(ch);
}

/**
 * Checks whether a normalized Arabic phrase or word occurs on token boundaries
 * (so `هل` never matches inside `اهلا` and `اين` never matches inside `كاين`).
 */
export function hasWholeArabicPhrase(normalizedText: string, phrase: string): boolean {
  const normPhrase = normalizeArabicForComparison(phrase);
  if (!normPhrase || !normalizedText) return false;
  const hay = normalizedText.split(" ").filter(Boolean);
  const needle = normPhrase.split(" ").filter(Boolean);
  if (needle.length === 0 || needle.length > hay.length) return false;
  for (let i = 0; i <= hay.length - needle.length; i += 1) {
    let ok = true;
    for (let j = 0; j < needle.length; j += 1) {
      if (hay[i + j] !== needle[j]) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}

export interface AssimilationResult {
  input: string;
  output: string;
  assimilated: boolean;
  sunLetter: string | null;
  articlePrefix: string | null;
}

function detectLatinSunOnset(rest: string): string | null {
  const lower = rest.toLowerCase();
  for (const digraph of LATIN_SUN_DIGRAPHS) {
    if (lower.startsWith(digraph)) {
      return rest.slice(0, digraph.length);
    }
  }
  const first = rest[0];
  if (first && (LATIN_SUN_SINGLES.has(first) || LATIN_SUN_SINGLES.has(first.toLowerCase()))) {
    return first;
  }
  return null;
}

function assimilateLatinToken(
  token: string,
  dialectId: DialectId
): { output: string; assimilated: boolean; sunLetter: string | null; prefix: string | null } {
  const m = token.match(/^([aei]?l)-(.*)$/i);
  if (!m) {
    return { output: token, assimilated: false, sunLetter: null, prefix: null };
  }
  const rawArticle = m[1]!;
  const stem = m[2]!;
  if (!stem) {
    return { output: token, assimilated: false, sunLetter: null, prefix: null };
  }
  const onset = detectLatinSunOnset(stem);
  const vowel =
    rawArticle.length === 2
      ? rawArticle[0]!.toLowerCase()
      : dialectId === "algerian"
        ? "e"
        : "i";
  if (!onset) {
    const kept = rawArticle.length === 2 ? `${rawArticle.toLowerCase()}-` : "l-";
    return { output: `${kept}${stem}`, assimilated: false, sunLetter: null, prefix: kept };
  }
  const prefixOnset =
    onset.length === 1 && LATIN_SUN_SINGLES.has(onset) && onset !== onset.toLowerCase()
      ? onset
      : onset.toLowerCase();
  const prefix = rawArticle.length === 2 ? `${vowel}${prefixOnset}-` : `${prefixOnset}-`;
  return {
    output: `${prefix}${stem}`,
    assimilated: true,
    sunLetter: prefixOnset,
    prefix,
  };
}

function assimilateArabicToken(
  token: string,
  dialectId: DialectId
): { output: string; assimilated: boolean; sunLetter: string | null; prefix: string | null } {
  const chars = Array.from(token);
  if (chars.length < 3) {
    return { output: token, assimilated: false, sunLetter: null, prefix: null };
  }
  const first = chars[0];
  if (first !== "ا" && first !== "ٱ") {
    return { output: token, assimilated: false, sunLetter: null, prefix: null };
  }
  // Find lam allowing optional diacritics between alif and lam
  let lamIdx = 1;
  while (lamIdx < chars.length && DIACRITIC_CHAR_RE.test(chars[lamIdx]!)) lamIdx += 1;
  if (chars[lamIdx] !== "ل") {
    return { output: token, assimilated: false, sunLetter: null, prefix: null };
  }
  // Find first consonant after lam
  let nextIdx = lamIdx + 1;
  while (nextIdx < chars.length && DIACRITIC_CHAR_RE.test(chars[nextIdx]!)) nextIdx += 1;
  const sunChar = chars[nextIdx];
  if (!sunChar || !SUN_LETTERS.has(sunChar)) {
    return {
      output: token,
      assimilated: false,
      sunLetter: null,
      prefix: dialectId === "algerian" ? "el-" : "il-",
    };
  }
  // Ensure shadda sits right after the sun letter if not already present
  let hasShadda = false;
  let scan = nextIdx + 1;
  while (scan < chars.length && DIACRITIC_CHAR_RE.test(chars[scan]!)) {
    if (chars[scan] === SHADDA) {
      hasShadda = true;
      break;
    }
    scan += 1;
  }
  const map = dialectId === "algerian" ? SUN_AR_TO_LATIN_DARJA : SUN_AR_TO_LATIN_SHAMI;
  const latinSun = map[sunChar] ?? sunChar;
  const prefix = dialectId === "algerian" ? `e${latinSun.toLowerCase()}-` : `i${latinSun.toLowerCase()}-`;
  if (hasShadda) {
    return { output: token, assimilated: true, sunLetter: sunChar, prefix };
  }
  const updated = [...chars.slice(0, nextIdx + 1), SHADDA, ...chars.slice(nextIdx + 1)].join("");
  return { output: updated, assimilated: true, sunLetter: sunChar, prefix };
}

/**
 * Applies cross-word sun-letter definite article assimilation for both Latin
 * (`el-dar` -> `ed-dar`, `el-chems` -> `ech-chems`, `il-shams` -> `ish-shams`)
 * and Arabic script (`الدَّار`, `الشمس` -> `الشّمس`).
 * Moon letters (`el-bab`, `الباب`) stay unassimilated.
 */
export function assimilateDefiniteArticle(
  input: string,
  dialectId: DialectId
): AssimilationResult {
  const parts = input.split(/(\s+)/);
  let assimilated = false;
  let firstSun: string | null = null;
  let firstPrefix: string | null = null;

  const transformed = parts.map((part) => {
    if (!part || /^\s+$/.test(part)) return part;
    const isArabic = /[\u0621-\u064A\u0671]/.test(part);
    const res = isArabic
      ? assimilateArabicToken(part, dialectId)
      : assimilateLatinToken(part, dialectId);
    if (res.assimilated) {
      assimilated = true;
      if (!firstSun) firstSun = res.sunLetter;
      if (!firstPrefix) firstPrefix = res.prefix;
    } else if (!firstPrefix && res.prefix) {
      firstPrefix = res.prefix;
    }
    return res.output;
  });

  return {
    input,
    output: transformed.join(""),
    assimilated,
    sunLetter: firstSun,
    articlePrefix: firstPrefix,
  };
}

export interface DarjaClusterAnnotation {
  word: string;
  plain: string;
  pattern: "CCvC" | "CCaC" | "CCiC" | "CCuC" | "CCv" | "other_cluster";
  cluster: string;
  droppedVowel: "a" | "i" | "u" | null;
  startIndex: number;
  note: string;
}

export interface DarjaClusterAnalysis {
  source: string;
  hasClusters: boolean;
  clusters: DarjaClusterAnnotation[];
  syllableHint: string;
}

interface ParsedUnit {
  letter: string;
  marks: string[];
  rawIndex: number;
}

function parseArabicWordUnits(word: string): ParsedUnit[] {
  const chars = Array.from(word);
  const units: ParsedUnit[] = [];
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i]!;
    if (DIACRITIC_CHAR_RE.test(ch)) {
      if (units.length > 0) units[units.length - 1]!.marks.push(ch);
      continue;
    }
    if (ARABIC_LETTER_RE.test(ch)) {
      units.push({ letter: ch, marks: [], rawIndex: i });
    }
  }
  return units;
}

function classifyClusterPattern(
  units: ParsedUnit[],
  c2Idx: number
): DarjaClusterAnnotation["pattern"] {
  const c2 = units[c2Idx];
  const next = units[c2Idx + 1];
  const afterNext = units[c2Idx + 2];
  if (!c2) return "other_cluster";

  const hasFatha = c2.marks.includes(FATHA);
  const hasKasra = c2.marks.includes(KASRA);
  const hasDamma = c2.marks.includes(DAMMA);

  if (next && (next.letter === "ا" || next.letter === "ى")) {
    return "CCaC";
  }
  if (hasKasra && next && next.letter === "ي") {
    return "CCiC";
  }
  if (hasDamma && next && next.letter === "و") {
    return "CCuC";
  }
  if ((hasFatha || hasKasra || hasDamma) && next && next.letter !== "ا" && next.letter !== "و" && next.letter !== "ي") {
    return "CCvC";
  }
  if ((hasFatha || hasKasra || hasDamma) && !next && !afterNext) {
    return "CCv";
  }
  return "other_cluster";
}

/**
 * Annotates consonant clusters (`CCvC` / `CCaC` / `CCiC` / `CCuC`) where
 * Algiers Darja keeps tight initial clusters or drops unstressed short vowels.
 */
export function analyzeDarjaClusters(arabicVoweled: string): DarjaClusterAnalysis {
  const words = arabicVoweled
    .replace(/[،؛؟,.!?()«»"']/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const clusters: DarjaClusterAnnotation[] = [];

  for (const word of words) {
    const units = parseArabicWordUnits(word);
    if (units.length < 3) continue;

    // Skip definite article `ال` prefix so we analyze the word stem itself
    let start = 0;
    if ((units[0]?.letter === "ا" || units[0]?.letter === "ٱ") && units[1]?.letter === "ل") {
      start = 2;
    }
    if (units.length - start < 3) continue;

    const c1 = units[start]!;
    const c2 = units[start + 1]!;
    if (c1.letter === "ا" || c1.letter === "و" || c1.letter === "ي") {
      continue;
    }
    const plain = stripArabicDiacritics(word);

    // Case 1: Explicit sukun on first consonant -> authentic Darja onset cluster
    if (c1.marks.includes(SUKUN)) {
      const pattern = classifyClusterPattern(units, start + 1);
      clusters.push({
        word,
        plain,
        pattern,
        cluster: `${c1.letter}${c2.letter}`,
        droppedVowel: null,
        startIndex: c1.rawIndex,
        note: `Tight Algiers cluster ${c1.letter}${c2.letter} (${pattern}): release cleanly without inserting a full vowel.`,
      });
      continue;
    }

    // Case 2: Unstressed short vowel after C1 before a stressed vowel / long vowel
    const shortVowel = c1.marks.find((m) => m in SHORT_VOWEL_NAME);
    const c2ShortVowel = c2.marks.find((m) => m in SHORT_VOWEL_NAME);
    const c3 = units[start + 2];
    const hasLongStemVowel = Boolean(
      c3 && (c3.letter === "ا" || c3.letter === "ي" || c3.letter === "و")
    );
    if (shortVowel && !c1.marks.includes(SHADDA) && (hasLongStemVowel || Boolean(c2ShortVowel))) {
      const dropped = SHORT_VOWEL_NAME[shortVowel]!;
      const pattern = classifyClusterPattern(units, start + 1);
      clusters.push({
        word,
        plain,
        pattern,
        cluster: `${c1.letter}${c2.letter}`,
        droppedVowel: dropped,
        startIndex: c1.rawIndex,
        note: `Unstressed short vowel '${dropped}' after ${c1.letter} commonly drops in Algiers Darja, producing a tight ${pattern} cluster (${c1.letter}${c2.letter}).`,
      });
    }
  }

  return {
    source: arabicVoweled,
    hasClusters: clusters.length > 0,
    clusters,
    syllableHint:
      clusters.length > 0
        ? clusters.map((c) => `${c.plain}: ${c.pattern}`).join(" · ")
        : "No CCvC/CCaC reduction cluster detected.",
  };
}

export interface RegisterSignals {
  fushaHits: string[];
  otherDialectHits: string[];
  frenchLoanHints: string[];
}

function stripLatinAccents(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/**
 * Inspects learner text for Fusha leaks, cross-dialect leaks, and authentic
 * Algiers Darja French loanwords (which must never be flagged as errors!).
 */
export function detectRegisterSignals(
  text: string,
  targetDialect: DialectId
): RegisterSignals {
  const normArabic = normalizeArabicForComparison(text);
  const fushaHits: string[] = [];
  for (const marker of Object.keys(FUSHA_MARKERS)) {
    if (hasWholeArabicPhrase(normArabic, marker)) {
      fushaHits.push(marker);
    }
  }

  const otherList =
    targetDialect === "shami" ? ALGERIAN_EXCLUSIVE : SHAMI_EXCLUSIVE;
  const otherDialectHits: string[] = [];
  for (const marker of otherList) {
    if (hasWholeArabicPhrase(normArabic, marker)) {
      otherDialectHits.push(marker);
    }
  }

  const frenchLoanHints: string[] = [];
  if (targetDialect === "algerian") {
    const latinCleaned = stripLatinAccents(text)
      .toLowerCase()
      .replace(/[.,!?;:"'()«»؟،؛]/g, " ");
    const latinTokens = latinCleaned.split(/\s+/).filter(Boolean);
    const arabicTokens = normArabic.split(" ").filter(Boolean);
    for (const token of latinTokens) {
      if (ALGERIAN_FRENCH_LOANS.has(token)) {
        frenchLoanHints.push(token);
      }
    }
    for (const token of arabicTokens) {
      if (ALGERIAN_FRENCH_LOANS.has(token)) {
        frenchLoanHints.push(token);
      }
    }
  }

  return {
    fushaHits: uniqueStrings(fushaHits),
    otherDialectHits: uniqueStrings(otherDialectHits),
    frenchLoanHints: uniqueStrings(frenchLoanHints),
  };
}
