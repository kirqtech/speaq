import { normalizeArabicForComparison } from "@/lib/arabic/translit";

export type MorphMatchKind =
  | "exact"
  | "verb_form"
  | "proclitic"
  | "enclitic"
  | "negation_circumfix"
  | "inflection"
  | "preposition_clitic"
  | "unseen";

export interface MorphMatchResult {
  matched: boolean;
  kind: MorphMatchKind;
  matchedBase?: string;
  appliedRules?: string[];
}

export interface KnownLexicon {
  /** Exact normalized tokens introduced via lexemes (used for baseline exact% metric). */
  exactForms: Set<string>;
  /** Exact normalized forms introduced via verb conjugations (present/past/imperative/negated/participle). */
  verbForms: Set<string>;
  /** Combined lookup (exactForms ∪ verbForms). */
  allForms: Set<string>;
  /** Language / script mode. */
  script: "arabic" | "other";
}

export interface MorphMatchOptions {
  /** Enable dialect-specific rules like Darja negation circumfix `ما...ش` / `-ش` and `-و` 3ms enclitic. */
  dialect?: "algerian" | "shami" | "generic";
}

interface LexemeEntryLike {
  arabicPlain: string;
}

interface VerbEntryLike {
  lemmaPlain?: string;
  conjugations?: Record<string, Record<string, { plain?: string } | undefined> | undefined>;
}

const HAS_ARABIC_LETTER_RE = /[\u0621-\u064A]/;

export function tokenizeArabicForMatch(text: string): string[] {
  return normalizeArabicForComparison(text)
    .split(/[^\u0621-\u064A]+/)
    .filter((tok) => HAS_ARABIC_LETTER_RE.test(tok));
}

/**
 * Builds a cumulative lexicon from actually introduced lexemes and verbs.
 * Keeps `exactForms` (lexeme tokens only) separate from `verbForms` so validators
 * can report both exact-token unseen% and morphology-aware unseen% transparently.
 */
export function buildKnownLexicon(
  lexemes: LexemeEntryLike[],
  verbs: VerbEntryLike[] = [],
  script: "arabic" | "other" = "arabic"
): KnownLexicon {
  const exactForms = new Set<string>();
  const verbForms = new Set<string>();

  for (const lex of lexemes) {
    for (const tok of tokenizeArabicForMatch(lex.arabicPlain)) {
      exactForms.add(tok);
    }
  }

  for (const verb of verbs) {
    if (verb.lemmaPlain) {
      for (const tok of tokenizeArabicForMatch(verb.lemmaPlain)) {
        verbForms.add(tok);
      }
    }
    const conjugations = verb.conjugations;
    if (!conjugations || typeof conjugations !== "object") continue;
    for (const table of Object.values(conjugations)) {
      if (!table || typeof table !== "object") continue;
      for (const form of Object.values(table)) {
        if (!form?.plain) continue;
        for (const tok of tokenizeArabicForMatch(form.plain)) {
          verbForms.add(tok);
        }
      }
    }
  }

  const allForms = new Set<string>(exactForms);
  for (const vf of verbForms) allForms.add(vf);

  return { exactForms, verbForms, allForms, script };
}

/**
 * Ordered longest-first Arabic proclitics.
 * `minStem`: minimum remaining stem length to guard against accidental short-stem matches.
 * `prependAl`: when set, also tests `ال + stem` (for contracted `لل` -> `ل + ال`).
 */
const PROCLITICS: Array<{ prefix: string; minStem: number; prependAl?: boolean; label: string }> = [
  { prefix: "وبال", minStem: 2, label: "و+ب+ال" },
  { prefix: "فبال", minStem: 2, label: "ف+ب+ال" },
  { prefix: "وكال", minStem: 2, label: "و+ك+ال" },
  { prefix: "ولل", minStem: 2, prependAl: true, label: "و+ل+ال" },
  { prefix: "فلل", minStem: 2, prependAl: true, label: "ف+ل+ال" },
  { prefix: "وعال", minStem: 2, label: "و+ع+ال" },
  { prefix: "وال", minStem: 2, label: "و+ال" },
  { prefix: "فال", minStem: 2, label: "ف+ال" },
  { prefix: "بال", minStem: 2, label: "ب+ال" },
  { prefix: "كال", minStem: 2, label: "ك+ال" },
  { prefix: "لال", minStem: 2, label: "ل+ال" },
  { prefix: "عال", minStem: 2, label: "ع+ال" },
  { prefix: "لل", minStem: 2, prependAl: true, label: "ل+ال" },
  { prefix: "ال", minStem: 2, label: "ال" },
  { prefix: "وب", minStem: 3, label: "و+ب" },
  { prefix: "فب", minStem: 3, label: "ف+ب" },
  { prefix: "ول", minStem: 3, label: "و+ل" },
  { prefix: "فل", minStem: 3, label: "ف+ل" },
  { prefix: "وك", minStem: 3, label: "و+ك" },
  { prefix: "فك", minStem: 3, label: "ف+ك" },
  { prefix: "و", minStem: 3, label: "و" },
  { prefix: "ف", minStem: 3, label: "ف" },
  { prefix: "ب", minStem: 3, label: "ب" },
  { prefix: "ل", minStem: 3, label: "ل" },
  { prefix: "ك", minStem: 3, label: "ك" },
];

/**
 * Closed-class 2-letter function words that safely take bare `و`/`ف`/`ب`/`ل`.
 */
const SAFE_SHORT_AFTER_CONJ = new Set([
  "ما",
  "لا",
  "في",
  "هو",
  "هي",
  "هم",
  "هن",
  "لو",
  "كي",
  "لي",
  "بي",
  "دي",
  "من",
  "عن",
  "ان",
  "يا",
  "ها",
]);

/**
 * Ordered longest-first possessive / object enclitics.
 */
const ENCLITICS: Array<{ suffix: string; minStem: number; label: string }> = [
  { suffix: "هم", minStem: 2, label: "-هم" },
  { suffix: "هن", minStem: 2, label: "-هن" },
  { suffix: "كم", minStem: 2, label: "-كم" },
  { suffix: "كن", minStem: 2, label: "-كن" },
  { suffix: "نا", minStem: 2, label: "-نا" },
  { suffix: "ها", minStem: 2, label: "-ها" },
  { suffix: "ني", minStem: 2, label: "-ني" },
  { suffix: "ي", minStem: 3, label: "-ي" },
  { suffix: "ك", minStem: 3, label: "-ك" },
  { suffix: "ه", minStem: 3, label: "-ه" },
  { suffix: "و", minStem: 3, label: "-و" },
];

/**
 * Arabic / Darja indirect-object (dative) enclitics, optionally preceded by a
 * direct-object pronoun (e.g. نبعتهالك = نبعت + ها + لك, رجعهملي = رجع + هم + لي).
 * Strictly requires remaining stem length >= 3 and an introduced base form.
 */
const IO_PRON_SUFFIXES = ["لهم", "لهن", "لكم", "لكن", "لنا", "لها", "لي", "لك", "له", "لو"];
const DO_BEFORE_IO_SUFFIXES = ["هم", "هن", "ها", "هو", "ه", ""];

const DATIVE_ENCLITICS: Array<{ suffix: string; minStem: number; label: string }> = [];
for (const doPart of DO_BEFORE_IO_SUFFIXES) {
  for (const ioPart of IO_PRON_SUFFIXES) {
    DATIVE_ENCLITICS.push({
      suffix: `${doPart}${ioPart}`,
      minStem: 3,
      label: doPart ? `-${doPart}+-${ioPart}` : `-${ioPart}`,
    });
  }
}
DATIVE_ENCLITICS.sort((a, b) => b.suffix.length - a.suffix.length);

/**
 * Safe regular inflectional suffixes (checked strictly against known stems).
 */
const INFLECTION_SUFFIXES: Array<{
  suffix: string;
  minStem: number;
  label: string;
  tryFemBase?: boolean;
}> = [
  { suffix: "ين", minStem: 3, label: "-ين (pl)" },
  { suffix: "ون", minStem: 3, label: "-ون (pl)" },
  { suffix: "ات", minStem: 3, label: "-ات (f.pl)", tryFemBase: true },
  { suffix: "ه", minStem: 3, label: "-ة (f.sg)" },
];

/**
 * High-frequency preposition + pronoun clitic pairs.
 * Matched ONLY if the base preposition itself is present in `lexicon.allForms`.
 */
const PREP_CLITIC_BASES: Array<{ surfacePrefix: string; requiredBases: string[] }> = [
  { surfacePrefix: "معا", requiredBases: ["مع", "معا"] },
  { surfacePrefix: "علي", requiredBases: ["علي", "على"] },
  { surfacePrefix: "في", requiredBases: ["في"] },
  { surfacePrefix: "لي", requiredBases: ["ل", "لي", "الي"] },
  { surfacePrefix: "بي", requiredBases: ["ب"] },
  { surfacePrefix: "من", requiredBases: ["من"] },
];

const PREP_PRON_SUFFIXES = ["هم", "هن", "كم", "كن", "نا", "ها", "ي", "ك", "ه", "و"];

function tryDirectMatch(
  candidate: string,
  lexicon: KnownLexicon
): { kind: "exact" | "verb_form"; base: string } | null {
  if (lexicon.exactForms.has(candidate)) {
    return { kind: "exact", base: candidate };
  }
  if (lexicon.verbForms.has(candidate)) {
    return { kind: "verb_form", base: candidate };
  }
  return null;
}

function tryStemWithInflection(
  stem: string,
  lexicon: KnownLexicon
): { base: string; rule?: string } | null {
  if (lexicon.allForms.has(stem)) {
    return { base: stem };
  }
  // Construct state for ta-marbuta: e.g. خدمتي -> خدمت -> خدمه (normalized from خدمة)
  if (stem.length >= 3 && stem.endsWith("ت")) {
    const fem = `${stem.slice(0, -1)}ه`;
    if (lexicon.exactForms.has(fem)) {
      return { base: fem, rule: "ة→ت" };
    }
  }
  for (const inf of INFLECTION_SUFFIXES) {
    if (!stem.endsWith(inf.suffix)) continue;
    const base = stem.slice(0, -inf.suffix.length);
    if (base.length < inf.minStem) continue;
    if (lexicon.allForms.has(base)) {
      return { base, rule: inf.label };
    }
    if (inf.tryFemBase) {
      const fem = `${base}ه`;
      if (lexicon.exactForms.has(fem)) {
        return { base: fem, rule: `${inf.label}(ة)` };
      }
    }
  }
  return null;
}

function tryEncliticAndInflection(
  word: string,
  lexicon: KnownLexicon,
  allowDarjaWaw: boolean
): { base: string; kind: MorphMatchKind; rules: string[] } | null {
  const direct = tryStemWithInflection(word, lexicon);
  if (direct) {
    return {
      base: direct.base,
      kind: direct.rule ? "inflection" : lexicon.verbForms.has(direct.base) && !lexicon.exactForms.has(direct.base) ? "verb_form" : "exact",
      rules: direct.rule ? [direct.rule] : [],
    };
  }

  for (const enc of ENCLITICS) {
    if (enc.suffix === "و" && !allowDarjaWaw) continue;
    if (!word.endsWith(enc.suffix)) continue;
    const stem = word.slice(0, -enc.suffix.length);
    if (stem.length < enc.minStem) continue;
    const hit = tryStemWithInflection(stem, lexicon);
    if (hit) {
      return {
        base: hit.base,
        kind: "enclitic",
        rules: hit.rule ? [enc.label, hit.rule] : [enc.label],
      };
    }
  }

  for (const dEnc of DATIVE_ENCLITICS) {
    if (!word.endsWith(dEnc.suffix)) continue;
    const stem = word.slice(0, -dEnc.suffix.length);
    if (stem.length < dEnc.minStem) continue;
    if (lexicon.allForms.has(stem)) {
      return {
        base: stem,
        kind: "enclitic",
        rules: [dEnc.label],
      };
    }
  }

  return null;
}

function tryNegationCircumfix(
  token: string,
  lexicon: KnownLexicon,
  allowDarjaWaw: boolean
): MorphMatchResult | null {
  if (token.startsWith("ما") && token.endsWith("ش") && token.length >= 5) {
    const inner = token.slice(2, -1);
    const innerHit = tryEncliticAndInflection(inner, lexicon, allowDarjaWaw);
    if (innerHit) {
      return {
        matched: true,
        kind: "negation_circumfix",
        matchedBase: innerHit.base,
        appliedRules: ["ما...ش", ...innerHit.rules],
      };
    }
    const prepHit = tryPrepositionClitic(inner, lexicon);
    if (prepHit) {
      return {
        matched: true,
        kind: "negation_circumfix",
        matchedBase: prepHit.matchedBase,
        appliedRules: ["ما...ش", ...(prepHit.appliedRules ?? [])],
      };
    }
  } else if (token.endsWith("ش") && token.length >= 4) {
    const inner = token.slice(0, -1);
    const innerHit = tryEncliticAndInflection(inner, lexicon, allowDarjaWaw);
    if (innerHit) {
      return {
        matched: true,
        kind: "negation_circumfix",
        matchedBase: innerHit.base,
        appliedRules: ["-ش", ...innerHit.rules],
      };
    }
  }
  return null;
}

function tryPrepositionClitic(word: string, lexicon: KnownLexicon): MorphMatchResult | null {
  for (const entry of PREP_CLITIC_BASES) {
    if (!word.startsWith(entry.surfacePrefix)) continue;
    const rest = word.slice(entry.surfacePrefix.length);
    // For "في" + "ي" = "في" (already exact), for "من" + "ي" = "مني"
    if (!PREP_PRON_SUFFIXES.includes(rest)) continue;
    const matchedBase = entry.requiredBases.find((b) => lexicon.allForms.has(b));
    if (matchedBase) {
      return {
        matched: true,
        kind: "preposition_clitic",
        matchedBase,
        appliedRules: [`${entry.surfacePrefix}+-${rest}`],
      };
    }
  }
  return null;
}

/**
 * Conservatively checks whether `rawToken` is known either verbatim or by valid
 * morphological / clitic analysis grounded strictly in `lexicon` (actually
 * introduced lexemes and verb conjugations).
 */
export function matchKnownToken(
  rawToken: string,
  lexicon: KnownLexicon,
  options: MorphMatchOptions = {}
): MorphMatchResult {
  const token =
    lexicon.script === "arabic" ? normalizeArabicForComparison(rawToken) : rawToken.trim().toLowerCase();
  if (!token) return { matched: false, kind: "unseen" };

  // 1. Exact lexeme match
  if (lexicon.exactForms.has(token)) {
    return { matched: true, kind: "exact", matchedBase: token };
  }

  // Non-Arabic tracks currently fall back to exact matching only.
  if (lexicon.script !== "arabic") {
    return { matched: false, kind: "unseen" };
  }

  // 2. Introduced verb conjugation form match
  if (lexicon.verbForms.has(token)) {
    return { matched: true, kind: "verb_form", matchedBase: token };
  }

  const dialect = options.dialect ?? "algerian";
  const allowDarjaWaw = dialect !== "shami";
  const allowNegSh = dialect === "algerian" || dialect === "generic";

  // 3. Darja circumfix negation: ما...ش and trailing -ش (with optional leading و/ف)
  if (allowNegSh) {
    const directNeg = tryNegationCircumfix(token, lexicon, allowDarjaWaw);
    if (directNeg) return directNeg;
    if ((token.startsWith("و") || token.startsWith("ف")) && token.length >= 6) {
      const conjNeg = tryNegationCircumfix(token.slice(1), lexicon, allowDarjaWaw);
      if (conjNeg) {
        return {
          ...conjNeg,
          appliedRules: [token[0]!, ...(conjNeg.appliedRules ?? [])],
        };
      }
    }
  }

  // 4. Direct preposition + pronoun clitic (e.g. فيه, عليك, معاك, بيك, منو)
  const directPrep = tryPrepositionClitic(token, lexicon);
  if (directPrep) return directPrep;

  // 5. Enclitic / regular inflection on unprefixed token
  const directEnc = tryEncliticAndInflection(token, lexicon, allowDarjaWaw);
  if (directEnc) {
    return {
      matched: true,
      kind: directEnc.kind,
      matchedBase: directEnc.base,
      appliedRules: directEnc.rules,
    };
  }

  // 6. Proclitic stripping (with optional enclitic / inflection on stem)
  for (const proc of PROCLITICS) {
    if (!token.startsWith(proc.prefix)) continue;
    const stem = token.slice(proc.prefix.length);

    // Closed-class safe 2-letter function words after و/ف (e.g. وما, ولا, وفي, وهو)
    const isShortConjSafe =
      (proc.prefix === "و" || proc.prefix === "ف") &&
      stem.length === 2 &&
      SAFE_SHORT_AFTER_CONJ.has(stem) &&
      lexicon.allForms.has(stem);
    if (isShortConjSafe) {
      return {
        matched: true,
        kind: "proclitic",
        matchedBase: stem,
        appliedRules: [proc.label],
      };
    }

    if (stem.length < proc.minStem) continue;

    // Special handling for contracted لل -> ال + stem
    if (proc.prependAl && lexicon.allForms.has(`ال${stem}`)) {
      return {
        matched: true,
        kind: "proclitic",
        matchedBase: `ال${stem}`,
        appliedRules: [proc.label],
      };
    }

    const prepAfterProc = tryPrepositionClitic(stem, lexicon);
    if (prepAfterProc && (proc.prefix === "و" || proc.prefix === "ف")) {
      return {
        matched: true,
        kind: "proclitic",
        matchedBase: prepAfterProc.matchedBase,
        appliedRules: [proc.label, ...(prepAfterProc.appliedRules ?? [])],
      };
    }

    const exactOrVerb = tryDirectMatch(stem, lexicon);
    if (exactOrVerb) {
      return {
        matched: true,
        kind: "proclitic",
        matchedBase: exactOrVerb.base,
        appliedRules: [proc.label],
      };
    }

    const stemHit = tryEncliticAndInflection(stem, lexicon, allowDarjaWaw);
    if (stemHit) {
      return {
        matched: true,
        kind: "proclitic",
        matchedBase: stemHit.base,
        appliedRules: [proc.label, ...stemHit.rules],
      };
    }
  }

  return { matched: false, kind: "unseen" };
}
