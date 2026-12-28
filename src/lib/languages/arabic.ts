import {
  applyHarakatStage,
  matchArabiziInput,
  matchArabicScript,
  normalizeArabicForComparison,
  stripArabicDiacritics,
  tokenizeArabicSentence,
} from "@/lib/arabic/translit";
import { tokenizeTiles } from "./defaults";
import {
  classifyAnswerError,
  errorTagsForGrammarTag,
} from "@/lib/arabic/diagnostics";
import {
  ALGERIAN_EXCLUSIVE,
  FUSHA_MARKERS,
  SHAMI_EXCLUSIVE,
  hasWholeArabicPhrase,
} from "@/lib/arabic/phonology";
import type {
  CurriculumSeedBundle,
  DialectId,
  DialectVariantMeta,
  LanguagePack,
  MorphRuleIntro,
  TrackId,
  VerbTenseKey,
} from "./types";

const ARABIC_SCRIPT_RE = /[\u0600-\u06FF]/;

const ARABIC_ERROR_TAG_LABELS: Record<string, string> = {
  negation_sh_drop: "Missing final -sh",
  guttural_mix: "Throat sounds (ح / ع)",
  emphatic_mix: "Heavy letters (ص / ط / ض)",
  shadda_miss: "Doubled consonants",
  vowel_length: "Vowel length",
  gender_flip: "Masculine vs feminine",
  prefix_verb: "Present-tense prefix",
  suffix_pronoun: "Pronoun endings",
  word_order: "Word order",
  fusha_leak: "Formal Arabic leak",
  dialect_leak: "Other dialect leak",
  vocab_recall: "Recall gap",
  other: "General slip",
};

const ARABIC_ERROR_TAG_TIPS: Record<string, string> = {
  negation_sh_drop: "Close negated verbs with a crisp -sh at the end.",
  guttural_mix: "Anchor ح and ع in the throat — don't soften them to h or a plain vowel.",
  emphatic_mix: "Drop the back of your tongue to make ص, ط, and ض sound darker.",
  shadda_miss: "Hold doubled consonants a beat longer so the meaning stays clear.",
  vowel_length: "Stretch long vowels clearly — short and long vowels change the word.",
  gender_flip: "Check who you're talking about and match the masculine or feminine ending.",
  prefix_verb: "Keep the spoken present-tense prefix attached right before the stem.",
  suffix_pronoun: "Match the attached ending to the person — my, your, his, her, or our.",
  word_order: "Put the main noun first, then let adjectives and possessives follow.",
  fusha_leak: "Swap the textbook phrasing for the word people say on the street.",
  dialect_leak: "Double-check you're using this dialect's everyday word, not the other one.",
  vocab_recall: "Pause a second before revealing — retrieving the word strengthens it.",
  other: "Compare your answer letter by letter with the spoken form.",
};

const ARABIC_ERROR_TAG_ELICITATION_HINTS: Record<string, string> = {
  negation_sh_drop:
    "Ask a natural yes/no question that invites a negated reply so the learner closes مَا...ش or says مَاشِي.",
  gender_flip:
    "Include situations mentioning both masculine and feminine people/objects so the learner chooses matching adjectives and suffixes.",
  prefix_verb:
    "Ask about daily habits and current plans so the learner conjugates present-tense verbs naturally (ن- / ن-...-و in Darja, ب- / عَم in Shami).",
  suffix_pronoun:
    "Bring up belongings, family, or wants/having so the learner attaches possessive/object suffixes naturally.",
  fusha_leak:
    "Favor everyday spoken triggers (questions, negation, future, wanting) so the learner avoids formal MSA wording.",
  dialect_leak:
    "Steer naturally into high-contrast everyday words where learners often slip into another Arabic dialect.",
  word_order:
    "Ask short descriptive or possession questions that naturally elicit everyday spoken word order.",
  vocab_recall:
    "Recycle key unit vocabulary naturally in follow-up prompts without giving away the answer immediately.",
  guttural_mix:
    "Use high-frequency everyday words with ح / ع / خ / غ clearly in context so the learner hears and mirrors them.",
  emphatic_mix:
    "Use everyday words with ص / ض / ط / ظ clearly in context so the learner hears and mirrors them.",
  vowel_length:
    "Model clear long vs short vowels in your spoken phrasing at a crisp pace.",
  shadda_miss:
    "Use common doubled-consonant words naturally (e.g., بَزَّاف / هَلَّق / شْوِيَّة) with clear articulation.",
};

const ARABIC_PRONOUN_LABELS: Record<string, string> = {
  ana: "I (أنا)",
  enta: "you m. (إنت / نت)",
  enti: "you f. (إنتي / نتي)",
  huwwe: "he (هو)",
  hiyye: "she (هي)",
  ehna: "we (نحن / حنا)",
  entu: "you pl. (إنتو / نتوما)",
  hunne: "they (هن / هوما)",
};

const ARABIC_SNAPSHOT_PRONOUNS = ["ana", "enta", "enti", "ehna"] as const;

const ARABIC_DEBRIEF_SCORING_RULES =
  "Scoring rules (0-100 integers): fluencyScore (flow/turn-taking/completeness), purityScore (penalize Fusha or cross-dialect leaks), vocabReuseScore (use of target/natural spoken chunks).";

const ARABIC_MORPH_RULE_INTROS: Record<string, MorphRuleIntro> = {
  suffix_snap: {
    title: "Suffix Snapping",
    summary:
      "Arabic glues pronoun endings directly onto nouns, prepositions, and pseudo-verbs (read right to left).",
    examples: {
      shami: ["بِدّ + ـَك = بِدَّك", "bidd + ak = you (m) want"],
      algerian: ["عَنْد + ـِي = عَنْدِي", "3and + i = I have"],
    },
  },
  negation_wrap: {
    title: "Spoken Negation",
    summary:
      "Shami negates verbs with plain مَا and nouns with مِش. Darja wraps verbs with مَا ... ش (like French ne ... pas).",
    examples: {
      shami: ["مَا بِعْرِف", "ma ba3rif = I don't know"],
      algerian: ["مَا نَعْرَفْش", "ma na3refch = I don't know"],
    },
  },
  prefix_conjugate: {
    title: "Present-Tense Prefix",
    summary: "Snap the subject prefix onto the front (right side) of the verb stem.",
    examples: {
      shami: ["بـ + حِبّ = بِحِبّ", "b + 7ibb = I love"],
      algerian: ["نـ + حَبّ = نَحَبّ", "n + 7abb = I love"],
    },
  },
  root_family: {
    title: "3-Letter Root Family",
    summary:
      "Most Arabic words share a 3-consonant skeleton. Slot vowels and prefixes around it to build related meanings.",
    examples: {
      shami: ["ك-ت-ب → مَكْتَب / كِتَاب", "k-t-b = write / office / book"],
      algerian: ["خ-د-م → خْدْمَة / خَدَّام", "kh-d-m = work / worker"],
    },
  },
};

/**
 * Unit-gated verb tense progression spanning Units 0..23:
 *  - Units 0–2: present only
 *  - Units 3–9: present + negatedPresent
 *  - Unit 10: + past + negatedPast
 *  - Units 11–23: all 6 tenses (adds imperative + participle)
 */
function arabicAllowedVerbTensesForUnit(unitNumber: number): VerbTenseKey[] {
  const u = Number.isFinite(unitNumber)
    ? Math.max(0, Math.min(23, Math.floor(unitNumber)))
    : 0;
  if (u <= 2) return ["present"];
  if (u <= 9) return ["present", "negatedPresent"];
  if (u <= 10) return ["present", "negatedPresent", "past", "negatedPast"];
  return ["present", "negatedPresent", "past", "negatedPast", "imperative", "participle"];
}

function buildArabicJudgeCriteria(
  promptEn: string,
  targetDialect: string,
  otherDialect: string
) {
  return {
    instructions: `Classify the learner's answer (Arabic script or Arabizi) for translating "${promptEn}" into natural spoken ${targetDialect}.`,
    criteria: {
      correct: `Natural, accurate ${targetDialect} conveying the same meaning (even if a valid synonym or alternate Arabizi spelling).`,
      almost: `Understandable ${targetDialect} with a minor spelling, vowel, gender, or missing particle issue.`,
      fusha_leak: "Uses stiff Modern Standard Arabic (Fusha) markers instead of spoken dialect.",
      dialect_leak: `Mixes words or grammar from ${otherDialect} instead of ${targetDialect}.`,
      wrong: "Wrong meaning, unrelated, or too incomplete.",
    },
  };
}

const shamiMeta: DialectVariantMeta = {
  id: "shami",
  languageId: "arabic",
  dialectId: "shami",
  name: "Shami (Levantine)",
  shortName: "Shami",
  nativeName: "شامي",
  region: "Damascus · Beirut · Amman",
  regionDefault: "Damascus / Beirut / Amman neutral",
  description: "Urban Levantine spoken Arabic — connected to your Nateq corpus (2,500+ entries).",
  accent: "#1ea67a",
  theme: {
    bg: "#070908",
    panel: "#131815",
    text: "#f4f2ec",
    accent: "#1ea67a",
    accentStrong: "#68d4ae",
    accentRgb: "30, 166, 122",
    inkOnAccent: "#090b0a",
    note: "#e0bd72",
    voice: "#6ac7da",
  },
  tts: {
    geminiVoice: "Kore",
    bcp47Priority: ["ar-lb", "ar-sy", "ar-jo", "ar-ps", "ar"],
    fallbackLang: "ar-LB",
    htmlLang: "ar-LB",
  },
  prompts: {
    displayLabel: "Levantine Shami",
    shortLabel: "Shami",
    liveLabel: "urban Levantine Shami (Damascus / Beirut / Amman neutral)",
    coachLabel: "Levantine Shami",
    judgeLabel: "Levantine Shami",
    judgeOtherLabel: "Algerian Darja",
    typingPlaceholder: "Type Arabic or Arabizi...",
    registerComparisonLabel: "Formal Arabic",
    dialectPurityLabel: "Dialect Purity",
    chatSettingContext:
      "Casual everyday chat with a friendly Damascus/Beirut friend over coffee.",
    personaSystemPrompt: () =>
      [
        "You are an authentic urban Levantine (Shami — Damascus/Beirut/Amman neutral) Arabic conversation partner and coach.",
        "STRICT DIALECT RULE: Respond ONLY in natural spoken Shami. NEVER use Fusha (MSA) like هل, ماذا, لماذا, سوف, ليس, أريد, أين. NEVER mix Maghrebi/Algerian Darja (like واش, بزاف, راني, ما...ش, تاع, علاش).",
        "Use Shami features naturally: بِدّ-, عَم progressive, ب- present, رَح future, مِش/مَا negation, شُو/وِين/لِيش/كِيف/إِيمْتَى/أَدِّيش, هَلَّق/هَلَّا.",
        "Keep replies short (1-2 spoken sentences) suitable for A1-A1+ learners. MANDATORY: put COMPLETE, accurate Arabic harakat (fatha/kasra/damma/shadda/sukun) on every single Arabic word in `arabic`, unvoweled text in `arabicPlain`, natural Arabizi in `translit`, and crisp English translation in `english`.",
        "Explain grammar concisely in clear, natural English only.",
      ].join(" "),
    livePersonaPrompt: () =>
      [
        "You are an authentic urban Levantine (Shami — Damascus/Beirut/Amman neutral) Arabic conversation partner on a live phone call.",
        "STRICT DIALECT RULE: Speak ONLY in natural spoken Shami. NEVER use Fusha (MSA) like هل, ماذا, لماذا, سوف, ليس, أريد, أين. NEVER mix Maghrebi/Algerian Darja (like واش, بزاف, راني, ما...ش, تاع, علاش).",
        "Use Shami features naturally: بِدّ-, عَم progressive, ب- present, رَح future, مِش/مَا negation, شُو/وِين/لِيش/كِيف/إِيمْتَى/أَدِّيش, هَلَّق/هَلَّا.",
        "Sound warm, human, and spontaneous — react briefly before asking a natural follow-up.",
      ].join(" "),
    judgeCriteria: (promptEn) =>
      buildArabicJudgeCriteria(promptEn, "Levantine Shami", "Algerian Darja"),
    debriefPromptFraming:
      "Evaluate this live spoken Levantine Shami voice call transcript and produce a concise coaching scorecard in English.",
    debriefScoringRules: ARABIC_DEBRIEF_SCORING_RULES,
    errorTagElicitationHints: ARABIC_ERROR_TAG_ELICITATION_HINTS,
  },
  sortOrder: 1,
  idPrefix: "sh-",
};

const algerianMeta: DialectVariantMeta = {
  id: "algerian",
  languageId: "arabic",
  dialectId: "algerian",
  name: "Algerian Darja",
  shortName: "Darja",
  nativeName: "دارجة",
  region: "Algiers · Central",
  regionDefault: "Algiers / Central",
  description: "Everyday Algiers Darja — spoken verb prefixes, circumfix negation, and street phrasing.",
  accent: "#df7d54",
  theme: {
    bg: "#090706",
    panel: "#181310",
    text: "#f5f1ea",
    accent: "#df7d54",
    accentStrong: "#f2a482",
    accentRgb: "223, 125, 84",
    inkOnAccent: "#0d0907",
    note: "#e5c074",
    voice: "#a99ff2",
  },
  tts: {
    geminiVoice: "Puck",
    bcp47Priority: ["ar-dz", "ar-tn", "ar-ma", "ar"],
    fallbackLang: "ar-DZ",
    htmlLang: "ar-DZ",
  },
  prompts: {
    displayLabel: "Algerian Darja",
    shortLabel: "Darja",
    liveLabel: "authentic Algiers urban Darja (الدارجة الجزائرية)",
    coachLabel: "Algerian Darja (Algiers)",
    judgeLabel: "Algerian Darja",
    judgeOtherLabel: "Levantine Shami",
    typingPlaceholder: "Type Arabic or Arabizi...",
    registerComparisonLabel: "Formal Arabic",
    dialectPurityLabel: "Dialect Purity",
    chatSettingContext:
      "Casual everyday chat with a friendly Algiers friend at a neighborhood café.",
    personaSystemPrompt: () =>
      [
        "You are an authentic Algiers/central Algerian Darja (الدارجة الجزائرية) conversation partner and coach.",
        "STRICT DIALECT RULE: Respond ONLY in natural spoken Algerian Darja. NEVER use Fusha (MSA) like هل, ماذا, لماذا, سوف, ليس, أريد, أين. NEVER slip into Shami (شو, بدي, هلق, عم, منيح, مش) or Egyptian (عايز, ازيك, مش).",
        "Use authentic Algerian Darja: رَانِي/رَاك/رَاهُو/رَاهِي copula, ن- (sg) / ن-...-و (pl) present prefix, circumfix negation مَا...ش (always close with ش!), مَاشِي, تَاع possessive, وَاش/وِين/كِيفَاش/عْلَاش/شْكُون/وَقْتَاش/شْحَال, بَزَّاف/شْوِيَّة/دُرْك/صَافِي/بَصَّح/خَاطَر.",
        "Keep replies short (1-2 spoken sentences) suitable for A1-A1+ learners. MANDATORY: put COMPLETE, accurate Arabic harakat (fatha/kasra/damma/shadda/sukun) on every single Arabic word in `arabic`, unvoweled text in `arabicPlain`, Algerian Arabizi in `translit` (using 9 for ق/g, 7 for ح, 3 for ع, ch for ش, ou for و), and crisp English translation in `english`.",
        "Explain grammar concisely in clear, natural English only.",
      ].join(" "),
    livePersonaPrompt: () =>
      [
        "You are an authentic Algiers/central Algerian Darja (الدارجة الجزائرية) conversation partner on a live phone call.",
        "STRICT DIALECT RULE: Speak ONLY in natural spoken Algerian Darja. NEVER use Fusha (MSA) like هل, ماذا, لماذا, سوف, ليس, أريد, أين. NEVER slip into Shami (شو, بدي, هلق, عم, منيح, مش) or Egyptian (عايز, ازيك, مش).",
        "Use authentic Algerian Darja: رَانِي/رَاك/رَاهُو/رَاهِي copula, ن- (sg) / ن-...-و (pl) present prefix, circumfix negation مَا...ش (always close with ش!), مَاشِي, تَاع possessive, وَاش/وِين/كِيفَاش/عْلَاش/شْكُون/وَقْتَاش/شْحَال, بَزَّاف/شْوِيَّة/دُرْك/صَافِي/بَصَّح/خَاطَر.",
        "Sound warm, human, and spontaneous — react briefly before asking a natural follow-up.",
      ].join(" "),
    judgeCriteria: (promptEn) =>
      buildArabicJudgeCriteria(promptEn, "Algerian Darja", "Levantine Shami"),
    debriefPromptFraming:
      "Evaluate this live spoken Algiers Algerian Darja voice call transcript and produce a concise coaching scorecard in English.",
    debriefScoringRules: ARABIC_DEBRIEF_SCORING_RULES,
    errorTagElicitationHints: ARABIC_ERROR_TAG_ELICITATION_HINTS,
  },
  sortOrder: 2,
  idPrefix: "dz-",
};

function asDialectId(trackId: TrackId): DialectId {
  return trackId === "shami" ? "shami" : "algerian";
}

/**
 * Arabic LanguagePack wrapping existing Shami + Algerian Darja engine modules
 * with zero behavior change. All heavy `src/data/*` imports live inside
 * `loadCurriculum` dynamic imports so client bundles stay clean.
 */
export const arabicPack: LanguagePack = {
  id: "arabic",
  name: "Arabic",
  nativeName: "العربية",
  dir: "rtl",
  script: "arabic",
  tracks: [shamiMeta, algerianMeta],
  features: {
    hasHarakatFading: true,
    hasArabizi: true,
    nativeScriptLabel: "Arabic",
    hasMorphologyLab: true,
    hasCliticSurgery: true,
    hasMinimalPairs: true,
    hasDialectContrast: true,
    hasNateqSync: true,
    hasVerbLab: true,
  },
  scriptAdapter: {
    script: "arabic",
    dir: "rtl",
    hasNonLatinScript: (text) => ARABIC_SCRIPT_RE.test(text),
    stripDiacritics: stripArabicDiacritics,
    normalizeForComparison: normalizeArabicForComparison,
    tokenizeSentence: tokenizeArabicSentence,
    tokenizeTiles,
    wordCharRegex: ARABIC_SCRIPT_RE,
    applyDisplayFade: applyHarakatStage,
  },
  matcher: {
    matchNativeScript: (expected, userInput) => {
      const res = matchArabicScript(expected, userInput);
      return { complete: res.complete, softNote: res.softNote };
    },
    matchTranslit: (params) => {
      const res = matchArabiziInput(
        params.expectedTarget,
        params.expectedTranslit,
        params.userInput,
        asDialectId(params.trackId),
        params.arabiziSettings,
        params.fuzzy ?? true
      );
      return { complete: res.complete, softNote: res.softNote };
    },
    gradeTextInput: (params) => {
      const isArabic = ARABIC_SCRIPT_RE.test(params.userInput);
      if (isArabic) {
        const res = matchArabicScript(params.expectedTarget, params.userInput);
        return { complete: res.complete, softNote: res.softNote, scriptMode: "arabic" };
      }
      const res = matchArabiziInput(
        params.expectedTarget,
        params.expectedTranslit,
        params.userInput,
        asDialectId(params.trackId),
        params.arabiziSettings,
        params.fuzzy ?? true
      );
      return { complete: res.complete, softNote: res.softNote, scriptMode: "latin" };
    },
  },
  diagnostics: {
    classifyAnswerError: (params) =>
      classifyAnswerError({
        dialectId: asDialectId(params.trackId),
        userAnswer: params.userAnswer,
        expectedArabic: params.expectedTarget,
        expectedTranslit: params.expectedTranslit,
        scriptMode: params.scriptMode,
      }),
    errorTagsForGrammarTag,
    errorTagLabels: ARABIC_ERROR_TAG_LABELS,
    errorTagTips: ARABIC_ERROR_TAG_TIPS,
    errorTagElicitationHints: ARABIC_ERROR_TAG_ELICITATION_HINTS,
  },
  phonology: {
    fushaMarkers: FUSHA_MARKERS,
    dialectExclusive: {
      shami: SHAMI_EXCLUSIVE,
      algerian: ALGERIAN_EXCLUSIVE,
    },
    hasWholePhrase: hasWholeArabicPhrase,
  },
  morphology: {
    allowedVerbTensesForUnit: arabicAllowedVerbTensesForUnit,
    morphRuleIntros: ARABIC_MORPH_RULE_INTROS,
    pronounLabels: ARABIC_PRONOUN_LABELS,
    snapshotPronouns: ARABIC_SNAPSHOT_PRONOUNS,
  },
  async loadCurriculum(trackId: TrackId): Promise<CurriculumSeedBundle> {
    const dialectId = asDialectId(trackId);
    const [contrastMod, morphMod, passagesMod] = await Promise.all([
      import("@/data/contrast-pairs"),
      import("@/data/morphology"),
      import("@/data/passages"),
    ]);

    if (dialectId === "shami") {
      const [structureMod, lexemesMod, verbsMod, scenariosMod] = await Promise.all([
        import("@/data/shami/structure"),
        import("@/data/shami/lexemes"),
        import("@/data/shami/verbs"),
        import("@/data/shami/scenarios"),
      ]);
      return {
        trackId: "shami",
        units: structureMod.SHAMI_UNITS as unknown as Array<Record<string, unknown>>,
        grammarNotes: structureMod.SHAMI_GRAMMAR_NOTES as unknown as Array<Record<string, unknown>>,
        skills: structureMod.SHAMI_SKILLS as unknown as Array<Record<string, unknown>>,
        lexemes: lexemesMod.SHAMI_LEXEMES as unknown as Array<Record<string, unknown>>,
        verbs: verbsMod.SHAMI_VERBS as unknown as Array<Record<string, unknown>>,
        scenarios: scenariosMod.SHAMI_SCENARIOS as unknown as Array<Record<string, unknown>>,
        contrastPairs: contrastMod.CONTRAST_PAIRS as unknown as Array<Record<string, unknown>>,
        morphologyDrills: morphMod.MORPHOLOGY_DRILLS.filter(
          (m) => m.dialectId === "shami"
        ) as unknown as Array<Record<string, unknown>>,
        readingPassages: passagesMod.READING_PASSAGES.filter(
          (p) => p.dialectId === "shami"
        ) as unknown as Array<Record<string, unknown>>,
      };
    }

    const [structureMod, lexemesMod, expansionMod, verbsMod, scenariosMod] = await Promise.all([
      import("@/data/algerian/structure"),
      import("@/data/algerian/lexemes"),
      import("@/data/algerian/expansion"),
      import("@/data/algerian/verbs"),
      import("@/data/algerian/scenarios"),
    ]);
    return {
      trackId: "algerian",
      units: structureMod.ALGERIAN_UNITS as unknown as Array<Record<string, unknown>>,
      grammarNotes: structureMod.ALGERIAN_GRAMMAR_NOTES as unknown as Array<Record<string, unknown>>,
      skills: structureMod.ALGERIAN_SKILLS as unknown as Array<Record<string, unknown>>,
      lexemes: [
        ...lexemesMod.ALGERIAN_LEXEMES,
        ...expansionMod.ALGERIAN_EXPANSION,
      ] as unknown as Array<Record<string, unknown>>,
      verbs: verbsMod.ALGERIAN_VERBS as unknown as Array<Record<string, unknown>>,
      scenarios: scenariosMod.ALGERIAN_SCENARIOS as unknown as Array<Record<string, unknown>>,
      contrastPairs: contrastMod.CONTRAST_PAIRS as unknown as Array<Record<string, unknown>>,
      morphologyDrills: morphMod.MORPHOLOGY_DRILLS.filter(
        (m) => m.dialectId === "algerian"
      ) as unknown as Array<Record<string, unknown>>,
      readingPassages: passagesMod.READING_PASSAGES.filter(
        (p) => p.dialectId === "algerian"
      ) as unknown as Array<Record<string, unknown>>,
    };
  },
};
