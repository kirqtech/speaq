import type { ArabiziSettings, DialectId } from "@/db/schema";

export const DEFAULT_ARABIZI_SETTINGS: ArabiziSettings = {
  gh: "gh",
  kh: "kh",
  qaf: "q",
  haa: "7",
};

const SHORT_VOWELS: Record<string, string> = {
  "\u064E": "a", // fatha
  "\u0650": "i", // kasra
  "\u064F": "u", // damma
};

const TANWEEN: Record<string, string> = {
  "\u064B": "an",
  "\u064D": "in",
  "\u064C": "un",
};

const SHADDA = "\u0651";
const SUKUN = "\u0652";
const TATWEEL = "\u0640";

const DIACRITIC_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08E1\u08E3-\u08FF]/;
export const STRIP_DIACRITICS_RE =
  /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08E1\u08E3-\u08FF\u0640]/g;
const ARABIC_RE = /[\u0621-\u064A\u066E-\u0674\u0679-\u06D3\u06FA-\u06FF]/;

const SIMPLE_LETTERS: Record<string, string> = {
  "\u0628": "b",
  "\u062A": "t",
  "\u062B": "th",
  "\u062C": "j",
  "\u062F": "d",
  "\u0630": "dh",
  "\u0631": "r",
  "\u0632": "z",
  "\u0633": "s",
  "\u0634": "sh",
  "\u0635": "S",
  "\u0636": "D",
  "\u0637": "T",
  "\u0639": "3",
  "\u0641": "f",
  "\u0643": "k",
  "\u0644": "l",
  "\u0645": "m",
  "\u0646": "n",
  "\u0647": "h",
  "\u067E": "p",
  "\u0686": "ch",
  "\u0698": "zh",
  "\u06AF": "g",
  "\u06A4": "v",
  "\u06A9": "k",
};

export interface TranslitToken {
  variants: string[];
  canonical: string;
  source: string;
}

export interface MatchResult {
  input: string;
  target: string;
  complete: boolean;
  validPrefix: boolean;
  matched: number;
  leftover: string;
  remaining: string;
  solutions: string[];
  softNote?: string | null;
}

const SUN_LETTERS = new Set([
  "ت", "ث", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ل", "ن",
]);

export interface ArabiziLegendEntry {
  symbol: string;
  arabic: string;
  sound: string;
}

const ARABIZI_LEGEND_RULES: Array<{ test: (ar: string, tr: string) => boolean; entry: ArabiziLegendEntry }> = [
  { test: (ar, tr) => ar.includes("ح") && /7|H/.test(tr), entry: { symbol: "7", arabic: "ح", sound: "sharp breathy h from throat" } },
  { test: (ar, tr) => ar.includes("ع") && tr.includes("3"), entry: { symbol: "3", arabic: "ع", sound: "deep voiced throat consonant" } },
  { test: (ar, tr) => /[أإؤئء]/.test(ar) && tr.includes("2"), entry: { symbol: "2", arabic: "ء/ق", sound: "glottal stop (like 'uh-oh')" } },
  { test: (ar, tr) => ar.includes("ق") && tr.includes("9"), entry: { symbol: "9", arabic: "ق", sound: "deep back k / q (Darja)" } },
  { test: (ar, tr) => ar.includes("خ") && /(kh|5|7')/i.test(tr), entry: { symbol: "kh / 5", arabic: "خ", sound: "raspy 'ch' like loch / Bach" } },
  { test: (ar, tr) => ar.includes("غ") && /(gh|3'|8)/i.test(tr), entry: { symbol: "gh", arabic: "غ", sound: "French rolled 'r' in throat" } },
  { test: (ar, tr) => ar.includes("ص") && /S/.test(tr), entry: { symbol: "S", arabic: "ص", sound: "heavy emphatic s" } },
  { test: (ar, tr) => ar.includes("ض") && /D/.test(tr), entry: { symbol: "D", arabic: "ض", sound: "heavy emphatic d" } },
  { test: (ar, tr) => ar.includes("ط") && /T/.test(tr), entry: { symbol: "T", arabic: "ط", sound: "heavy emphatic t" } },
  { test: (ar, tr) => ar.includes("ظ") && /Z/.test(tr), entry: { symbol: "Z", arabic: "ظ", sound: "heavy emphatic z" } },
];

export function getArabiziLegend(arabicVoweled: string, translit: string): ArabiziLegendEntry[] {
  const out: ArabiziLegendEntry[] = [];
  for (const r of ARABIZI_LEGEND_RULES) {
    if (r.test(arabicVoweled, translit)) out.push(r.entry);
  }
  return out.slice(0, 4);
}

/**
 * Builds a script-aware 3-step progressive hint ladder for target-script typing
 * (Arabic or Cyrillic) without leaking Latin transliteration.
 * Strips Arabic diacritics and Cyrillic combining acute accents when picking
 * the starting letter, counting letters, and masking the skeleton.
 */
export function buildScriptProgressiveHints(
  target: string,
  script: "arabic" | "cyrillic"
): { nudge: string; skeleton: string; full: string } {
  const full = target.trim();
  const normalized =
    script === "arabic"
      ? stripArabicDiacritics(full)
      : full.normalize("NFC").replace(/\u0301/g, "");
  const cleanWords = normalized
    .replace(/[،؛؟,.!?؟"«»()—–\-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const firstWord = cleanWords[0] ?? "";
  const firstChars = Array.from(firstWord);
  const startChar = firstChars[0] ?? "";
  const totalLetters = cleanWords.reduce((sum, w) => sum + Array.from(w).length, 0);
  const countLabel =
    cleanWords.length <= 1
      ? `${totalLetters} ${totalLetters === 1 ? "letter" : "letters"}`
      : `${cleanWords.length} words`;

  const skeleton = cleanWords
    .map((w) => {
      const chars = Array.from(w);
      if (chars.length <= 1) return chars[0] ?? "";
      if (chars.length === 2) return `${chars[0]}_`;
      const keepStart = chars[0]!;
      const keepEnd = chars.length >= 4 ? chars[chars.length - 1]! : "";
      const middle = "_".repeat(Math.max(1, chars.length - 1 - keepEnd.length));
      return `${keepStart}${middle}${keepEnd}`;
    })
    .join(" ");

  return {
    nudge: startChar ? `Starts with "${startChar}…" · ${countLabel}` : countLabel,
    skeleton,
    full,
  };
}

/**
 * Generates a 3-step progressive hint ladder so learners get a gentle nudge
 * before ever seeing the full answer dumped.
 * When `targetScript` is `"arabic"` or `"cyrillic"`, returns target-script hints
 * without leaking Latin transliteration.
 */
export function buildProgressiveHints(params: {
  arabicVoweled: string;
  translit: string;
  dialectId: DialectId;
  targetScript?: "latin" | "arabic" | "cyrillic";
}): { nudge: string; skeleton: string; full: string } {
  if (params.targetScript === "arabic") {
    return buildScriptProgressiveHints(params.arabicVoweled, "arabic");
  }
  if (params.targetScript === "cyrillic") {
    return buildScriptProgressiveHints(params.arabicVoweled, "cyrillic");
  }

  const full = params.translit.trim();
  const words = full.split(/\s+/).filter(Boolean);
  const firstWord = words[0] ?? "";
  const startChunk = firstWord.slice(0, Math.min(2, firstWord.length));
  const legend = getArabiziLegend(params.arabicVoweled, full);
  const specialNote = legend.length > 0 ? ` · uses ${legend.map((l) => `${l.symbol}=${l.arabic}`).join(", ")}` : "";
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
    nudge: `Starts with "${startChunk}…" · ${wordLabel}${specialNote}`,
    skeleton,
    full,
  };
}

export function uniqueStrings(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    if (!item || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
  }
  return out;
}

export function stripArabicDiacritics(text: string): string {
  return String(text || "").replace(STRIP_DIACRITICS_RE, "").trim();
}

export function hasHarakat(text: string): boolean {
  return /[\u064B-\u0652\u0670]/.test(text);
}

/**
 * Adaptive harakat fading for a learner who already reads voweled Arabic (~20 WPM).
 * Stage 0: Full harakat (new / learning items)
 * Stage 1: Partial harakat (keeps shadda + disambiguating kasra/damma/tanween only)
 * Stage 2: Plain unvoweled Arabic (real WhatsApp / street / subtitle script)
 */
export function applyHarakatStage(
  voweled: string,
  plain: string,
  stage: number,
  overrideMode: "adaptive" | "full" | "plain" = "adaptive"
): string {
  if (overrideMode === "full") return voweled;
  if (overrideMode === "plain") return plain || stripArabicDiacritics(voweled);

  if (stage <= 0) return voweled;
  if (stage >= 2) return plain || stripArabicDiacritics(voweled);

  // Stage 1: keep shadda (ّ), damma (ُ), kasra (ِ), dagger alif (ٰ), and tanween.
  // Drop redundant fatha (َ) and sukun (ْ) so the learner transitions naturally.
  return voweled
    .replace(/\u064E/g, "") // fatha
    .replace(/\u0652/g, "") // sukun
    .replace(/\u0670/g, "\u0670");
}

export function normalizeArabicForComparison(text: string): string {
  return stripArabicDiacritics(text)
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ک/g, "ك")
    .replace(/ی/g, "ي")
    .replace(/[،؛؟,.!?؟"«»()\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function matchArabicScript(targetArabic: string, userInput: string): MatchResult {
  const normTarget = normalizeArabicForComparison(targetArabic);
  const normInput = normalizeArabicForComparison(userInput);
  // Also allow skipping silent alif after tanween fathatan
  const altTarget = normalizeArabicForComparison(targetArabic.replace(/\u064B\u0627/g, ""));
  const solutions = uniqueStrings([normTarget, altTarget].filter(Boolean));
  const target = solutions[0] ?? "";

  if (!normInput) {
    return {
      input: userInput,
      target,
      complete: false,
      validPrefix: true,
      matched: 0,
      leftover: "",
      remaining: target,
      solutions,
    };
  }

  const exact = solutions.find((s) => s === normInput);
  const prefixMatches = solutions.filter((s) => s.startsWith(normInput));
  const isPrefix = prefixMatches.length > 0 || Boolean(exact);
  const matchedTarget = exact ?? prefixMatches[0] ?? target;

  let matched = 0;
  while (
    matched < matchedTarget.length &&
    matched < normInput.length &&
    matchedTarget[matched] === normInput[matched]
  ) {
    matched += 1;
  }

  return {
    input: userInput,
    target: matchedTarget,
    complete: Boolean(exact),
    validPrefix: isPrefix,
    matched,
    leftover: isPrefix ? "" : normInput.slice(matched),
    remaining: matchedTarget.slice(matched),
    solutions,
  };
}

function normalizeDiacriticOrder(chars: string[]): string[] {
  const out: string[] = [];
  let i = 0;
  const priority = (mark: string): number => {
    if (mark === SHADDA) return 0;
    if (mark in SHORT_VOWELS || mark in TANWEEN) return 1;
    if (mark === SUKUN) return 2;
    return 3;
  };
  while (i < chars.length) {
    const ch = chars[i]!;
    if (!DIACRITIC_RE.test(ch)) {
      out.push(ch);
      i += 1;
      continue;
    }
    const run: string[] = [];
    while (i < chars.length && DIACRITIC_RE.test(chars[i]!)) {
      run.push(chars[i]!);
      i += 1;
    }
    run.sort((a, b) => priority(a) - priority(b));
    out.push(...run);
  }
  return out;
}

function isShortVowel(ch: string | undefined): boolean {
  return Boolean(ch && ch in SHORT_VOWELS);
}

function hasTashkeel(text: string): boolean {
  return /[\u064B-\u0650\u0652]/.test(text);
}

function isLongWawAt(chars: string[], index: number): boolean {
  const next = chars[index + 1];
  return next !== SHADDA && !isShortVowel(next);
}

function isLongYaaAt(chars: string[], index: number): boolean {
  const next = chars[index + 1];
  return next !== SHADDA && !isShortVowel(next);
}

function previousLetter(chars: string[], index: number): { index: number; char: string } | null {
  for (let i = index; i >= 0; i -= 1) {
    const ch = chars[i];
    if (ch && ARABIC_RE.test(ch)) return { index: i, char: ch };
  }
  return null;
}

function makeToken(variants: string[], canonical: string, source: string): TranslitToken {
  const options = uniqueStrings([canonical, ...variants]);
  return { variants: options, canonical, source };
}

/**
 * Port of NateqTranslit.buildTokens extended for Algerian Darja conventions
 * (e.g. Algerian `ch` for ش, `ou` for و, `g`/`9` for ق, `dj` for ج).
 */
export function buildTokens(
  raw: string,
  settings: Partial<ArabiziSettings> = {},
  dialect: DialectId = "shami"
): TranslitToken[] {
  const s: ArabiziSettings = { ...DEFAULT_ARABIZI_SETTINGS, ...settings };
  const chars = normalizeDiacriticOrder(Array.from(String(raw || "")));
  const tokens: TranslitToken[] = [];
  const skipped = new Set<number>();
  let lastLetterToken: TranslitToken | null = null;
  let lastLetterIndex = -1;

  const pushLetter = (token: TranslitToken) => {
    tokens.push(token);
    lastLetterToken = token;
    lastLetterIndex = tokens.length - 1;
  };

  for (let i = 0; i < chars.length; i += 1) {
    if (skipped.has(i)) continue;
    const ch = chars[i]!;
    const next = chars[i + 1] ?? "";
    const prev = chars[i - 1] ?? "";

    if (ch === SHADDA) {
      const base = previousLetter(chars, i - 1);
      const beforeBase = previousLetter(chars, base ? base.index - 1 : -1);
      const isAlreadyDoubled = Boolean(base && beforeBase && base.char === beforeBase.char);
      if (lastLetterToken && !isAlreadyDoubled && lastLetterIndex >= 0) {
        const doubled = makeToken(
          [...lastLetterToken.variants],
          lastLetterToken.canonical,
          lastLetterToken.source
        );
        tokens.splice(lastLetterIndex + 1, 0, doubled);
        lastLetterToken = doubled;
        lastLetterIndex += 1;
      }
      continue;
    }

    if (ch in TANWEEN) {
      const t = TANWEEN[ch]!;
      tokens.push(makeToken([t], t, ch));
      if (ch === "\u064B" && (next === "\u0627" || next === "\u0671")) skipped.add(i + 1);
      continue;
    }

    if (ch in SHORT_VOWELS) {
      if (ch === "\u064E" && (next === "\u0627" || next === "\u0649" || next === "\u0671" || next === "\u0670")) {
        continue;
      }
      if (ch === "\u064E" && next === "\u0629") continue;
      if (ch === "\u064F" && next === "\u0648" && isLongWawAt(chars, i + 1)) continue;
      if (ch === "\u0650" && next === "\u064A" && isLongYaaAt(chars, i + 1)) continue;

      const vowel = SHORT_VOWELS[ch]!;
      const variants = [vowel];
      if (ch === "\u0650") variants.push("e");
      if (ch === "\u064F") variants.push("o", "ou");
      if (dialect === "algerian" && ch === "\u064E") variants.push("e");
      tokens.push(makeToken(variants, vowel, ch));
      continue;
    }

    if (ch === SUKUN || ch === TATWEEL) continue;

    if (ch === "\u0621" || ch === "\u0623" || ch === "\u0625" || ch === "\u0624" || ch === "\u0626") {
      pushLetter(makeToken(["2", "'", "a", ""], "2", ch));
      continue;
    }
    if (ch === "\u0670") {
      pushLetter(makeToken(["a", "aa"], "a", ch));
      continue;
    }
    if (ch === "\u0622") {
      pushLetter(makeToken(["2a", "aa"], "2a", ch));
      continue;
    }
    if (ch === "\u0627" || ch === "\u0671") {
      const atWordStart = i === 0 || prev === " ";
      const followedByLam = next === "\u0644";
      if (atWordStart && followedByLam) {
        // Definite article (ال): accept il/el/al/l and sun-letter assimilation!
        const afterLam = chars[i + 2] && DIACRITIC_RE.test(chars[i + 2]!) ? chars[i + 3] ?? "" : chars[i + 2] ?? "";
        const skipAfterLamIdx = chars[i + 2] && DIACRITIC_RE.test(chars[i + 2]!) ? i + 2 : -1;
        const isSun = SUN_LETTERS.has(afterLam);
        const articleVowel = makeToken(["il", "el", "al", "l"], dialect === "algerian" ? "l" : "il", ch + next);
        if (isSun) {
          const sunBase = SIMPLE_LETTERS[afterLam] ?? (afterLam === "ش" ? (dialect === "algerian" ? "ch" : "sh") : afterLam);
          const sunVariants = afterLam === "ش" ? ["sh", "ch"] : [sunBase];
          const sunToken = makeToken(
            [
              ...["i", "e", "a", ""].flatMap((v) => sunVariants.map((sv) => `${v}${sv}-`)),
              ...["i", "e", "a", ""].flatMap((v) => sunVariants.map((sv) => `${v}${sv}`)),
              ...articleVowel.variants,
            ],
            `i${sunVariants[0]}-`,
            ch + next
          );
          tokens.push(sunToken);
        } else {
          tokens.push(makeToken([...articleVowel.variants, "il-", "el-", "al-"], dialect === "algerian" ? "l-" : "il-", ch + next));
        }
        skipped.add(i + 1);
        if (skipAfterLamIdx >= 0) skipped.add(skipAfterLamIdx);
        continue;
      }
      if (atWordStart) {
        if (isShortVowel(next)) continue;
        pushLetter(makeToken(["a", "aa", "e", "i"], "a", ch));
      } else {
        pushLetter(makeToken(["aa", "a"], "aa", ch));
      }
      continue;
    }
    if (ch === "\u0649") {
      pushLetter(makeToken(["aa", "a"], "aa", ch));
      continue;
    }
    if (ch === "\u0629") {
      pushLetter(makeToken(["a", "eh", "e", "h"], "a", ch));
      continue;
    }
    if (ch === "\u0648") {
      const waw =
        i === 0 || isShortVowel(next) || next === SHADDA
          ? "w"
          : prev === "\u064F"
            ? dialect === "algerian"
              ? "ou"
              : "oo"
            : !hasTashkeel(raw)
              ? dialect === "algerian"
                ? "ou"
                : "oo"
              : "w";
      pushLetter(makeToken([waw, "oo", "ou", "uu", "u", "w"], waw, ch));
      continue;
    }
    if (ch === "\u064A" || ch === "\u06CC") {
      const yaa =
        i === 0 || isShortVowel(next) || next === SHADDA
          ? "y"
          : prev === "\u0650" || !hasTashkeel(raw)
            ? "ee"
            : "y";
      pushLetter(makeToken([yaa, "ee", "ii", "i", "y"], yaa, ch));
      continue;
    }
    if (ch === "\u063A") {
      pushLetter(makeToken(["gh", "3'", "8"], s.gh, ch));
      continue;
    }
    if (ch === "\u062E") {
      pushLetter(makeToken(["kh", "7'", "5"], s.kh, ch));
      continue;
    }
    if (ch === "\u062D") {
      pushLetter(makeToken(["H", "7"], s.haa, ch));
      continue;
    }
    if (ch === "\u0642") {
      const qafVariants = dialect === "algerian" ? ["q", "9", "g", "k", "2", "'"] : ["q", "9", "2", "'"];
      const defaultQaf = dialect === "algerian" && s.qaf === "q" ? "q" : s.qaf;
      pushLetter(makeToken(qafVariants, defaultQaf, ch));
      continue;
    }
    if (ch === "\u0634") {
      pushLetter(
        makeToken(dialect === "algerian" ? ["ch", "sh"] : ["sh", "ch"], dialect === "algerian" ? "ch" : "sh", ch)
      );
      continue;
    }
    if (ch === "\u062C") {
      pushLetter(makeToken(dialect === "algerian" ? ["dj", "j"] : ["j", "g"], "j", ch));
      continue;
    }
    if (ch === "\u0638") {
      pushLetter(makeToken(["Z", "DH", "z"], "Z", ch));
      continue;
    }
    if (ch === " ") {
      tokens.push(makeToken([" "], " ", " "));
      lastLetterToken = null;
      lastLetterIndex = -1;
      continue;
    }
    if (ch in SIMPLE_LETTERS && SIMPLE_LETTERS[ch]) {
      const simple = SIMPLE_LETTERS[ch]!;
      pushLetter(makeToken([simple], simple, ch));
    }
  }

  return tokens;
}

export function generateTokenSolutions(tokens: TranslitToken[], limit = 240): string[] {
  const out: string[] = [];
  const walk = (index: number, current: string) => {
    if (out.length >= limit) return;
    if (index >= tokens.length) {
      out.push(current);
      return;
    }
    const variants = tokens[index]!.variants;
    for (const v of variants) {
      walk(index + 1, current + v);
      if (out.length >= limit) return;
    }
  };
  walk(0, "");
  return uniqueStrings(out);
}

export function expandSolution(solution: string, limit = 160): string[] {
  const out: string[] = [];
  const groups: Array<{ text: string; options: string[] }> = [
    { text: "ee", options: ["ee", "i", "ii"] },
    { text: "ii", options: ["ii", "i", "ee"] },
    { text: "oo", options: ["oo", "ou", "u", "uu"] },
    { text: "ou", options: ["ou", "oo", "u", "uu"] },
    { text: "uu", options: ["uu", "u", "oo", "ou"] },
    { text: "aa", options: ["aa", "a"] },
    { text: "sh", options: ["sh", "ch"] },
    { text: "ch", options: ["ch", "sh"] },
  ];
  const singles: Record<string, string[]> = {
    a: ["a", "aa"],
    i: ["i", "e", "ee"],
    u: ["u", "o", "oo", "ou"],
    H: ["H", "7"],
    "7": ["7", "H"],
    "2": ["2", "'", "a", ""],
    "9": ["9", "q", "g"],
    q: ["q", "9", "2"],
    "5": ["5", "kh"],
    "-": ["-", ""],
  };

  const walk = (index: number, current: string) => {
    if (out.length >= limit) return;
    if (index >= solution.length) {
      out.push(current);
      return;
    }
    const rest = solution.slice(index);
    for (const g of groups) {
      if (rest.startsWith(g.text)) {
        for (const opt of g.options) {
          walk(index + g.text.length, current + opt);
        }
        return;
      }
    }
    const ch = solution[index]!;
    const options = singles[ch] ?? [ch];
    for (const opt of options) {
      walk(index + 1, current + opt);
    }
  };

  walk(0, "");
  return uniqueStrings(out);
}

export function normalizeSpaces(str: string): string {
  return String(str || "")
    .replace(/^[ \t]+/, "")
    .replace(/[ \t]+/g, " ");
}

function commonPrefixLength(a: string, b: string): number {
  const len = Math.min(a.length, b.length);
  let i = 0;
  while (i < len && a[i] === b[i]) i += 1;
  return i;
}

export function buildAcceptedArabizi(
  arabicVoweled: string,
  curatedTranslit: string[],
  dialect: DialectId,
  settings?: Partial<ArabiziSettings>
): string[] {
  const cleanedCurated = curatedTranslit.map((s) => normalizeSpaces(s).trim()).filter(Boolean);
  const expanded: string[] = [];
  for (const sol of cleanedCurated.slice(0, 6)) {
    expanded.push(...expandSolution(sol, 120));
  }
  // Word-by-word generation avoids left-to-right DFS cap truncation on multi-word phrases
  const arWords = arabicVoweled.replace(/[،؛؟.!?—–]/g, "").trim().split(/\s+/).filter(Boolean);
  let generated: string[] = [];
  if (arWords.length > 1) {
    let combined = [""];
    for (const w of arWords) {
      const wTokens = buildTokens(w, settings, dialect);
      const wSols = generateTokenSolutions(wTokens, 8);
      const next: string[] = [];
      for (const prefix of combined) {
        for (const ws of wSols) {
          next.push(prefix ? `${prefix} ${ws}` : ws);
          if (next.length >= 160) break;
        }
        if (next.length >= 160) break;
      }
      combined = next.length ? next : combined;
    }
    generated = uniqueStrings(combined);
  } else {
    const tokens = buildTokens(arabicVoweled, settings, dialect);
    generated = generateTokenSolutions(tokens, 160);
  }

  // Also accept single-consonant casual Arabizi (e.g. "badi" for "baddi")
  const undoubled = [...cleanedCurated, ...generated.slice(0, 24)]
    .map((s) => s.replace(/([bcdfghjklmnpqrstvwxzDHSTZ])\1+/gi, "$1"))
    .filter(Boolean);
  return uniqueStrings([...cleanedCurated, ...expanded, ...generated, ...undoubled]);
}

function computeSoftNote(params: {
  canonical: string;
  typed: string;
  arabicVoweled: string;
}): string | null {
  const { canonical, typed } = params;
  if (!canonical || !typed) return null;
  const trimmed = typed.trim();
  if (trimmed === canonical) return null;

  // Check if user dropped an emphatic uppercase contrast (S/D/T/Z/H)
  const emphatics = ["S", "D", "T", "Z"].filter((ch) => canonical.includes(ch));
  if (emphatics.length > 0 && trimmed.toLowerCase() === canonical.toLowerCase()) {
    const missing = emphatics.find((ch) => !trimmed.includes(ch));
    if (missing) {
      return `Accepted — tip: "${missing}" marks the heavy emphatic sound here (${canonical}).`;
    }
  }

  // Check if user dropped a doubled consonant (shadda)
  const collapse = (s: string) => s.toLowerCase().replace(/([bcdfghjklmnpqrstvwxz])\1+/g, "$1");
  if (
    canonical.toLowerCase() !== trimmed.toLowerCase() &&
    collapse(canonical) === collapse(trimmed) &&
    canonical.replace(/[^a-zA-Z0-9]/g, "").length > trimmed.replace(/[^a-zA-Z0-9]/g, "").length
  ) {
    return `Accepted — watch the doubled consonant (shadda): ${canonical}.`;
  }
  return null;
}

export function matchArabiziInput(
  arabicVoweled: string,
  curatedTranslit: string[],
  input: string,
  dialect: DialectId = "shami",
  settings?: Partial<ArabiziSettings>,
  allowCaseInsensitive = true
): MatchResult {
  const solutions = buildAcceptedArabizi(arabicVoweled, curatedTranslit, dialect, settings);
  const normTyped = normalizeSpaces(input);
  const trimmed = normTyped.trim();
  const cmpTyped = allowCaseInsensitive ? trimmed.toLowerCase() : trimmed;
  const cmpPrefix = allowCaseInsensitive ? normTyped.toLowerCase() : normTyped;

  const exact = solutions.find((s) => {
    const cmp = allowCaseInsensitive ? s.toLowerCase() : s;
    return cmp === cmpTyped;
  });
  const prefixMatches = solutions.filter((s) => {
    const cmp = allowCaseInsensitive ? s.toLowerCase() : s;
    return cmp.startsWith(cmpPrefix);
  });

  let best = solutions[0] ?? "";
  let bestMatched = -1;
  for (const s of solutions) {
    const m = commonPrefixLength(
      allowCaseInsensitive ? s.toLowerCase() : s,
      cmpPrefix
    );
    if (m > bestMatched) {
      bestMatched = m;
      best = s;
    }
  }

  const target = exact ?? prefixMatches[0] ?? best;
  const validPrefix = input === "" || prefixMatches.length > 0 || Boolean(exact);
  const matched = validPrefix
    ? normTyped.length
    : commonPrefixLength(
        allowCaseInsensitive ? target.toLowerCase() : target,
        cmpPrefix
      );
  const softNote = exact
    ? computeSoftNote({ canonical: curatedTranslit[0] ?? target, typed: trimmed, arabicVoweled })
    : null;

  return {
    input,
    target,
    complete: Boolean(exact),
    validPrefix,
    matched,
    leftover: validPrefix ? "" : normTyped.slice(matched),
    remaining: validPrefix ? target.slice(normTyped.length) : target.slice(matched),
    solutions: solutions.slice(0, 12),
    softNote,
  };
}

export function normalizeWordArray(text: string): string[] {
  return normalizeArabicForComparison(text).split(/\s+/).filter(Boolean);
}

/**
 * Splits a voweled Arabic sentence into selectable word tiles for RTL builder exercises.
 */
export function tokenizeArabicSentence(voweledSentence: string): string[] {
  return String(voweledSentence || "")
    .replace(/[،؛؟.!?—–]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}
