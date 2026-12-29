import { describe, expect, it } from "vitest";
import { splitBidiSegments, splitScriptSegments } from "../src/lib/bidi";
import {
  applyHarakatStage,
  matchArabiziInput,
  matchArabicScript,
  normalizeArabicForComparison,
  stripArabicDiacritics,
  tokenizeArabicSentence,
} from "../src/lib/arabic/translit";
import { classifyAnswerError, errorTagsForGrammarTag } from "../src/lib/arabic/diagnostics";
import { defaultVoiceForDialect, TTS_VOICES } from "../src/lib/ai/tts";
import { friendlyErrorTag, friendlyErrorTip, ERROR_TAG_LABELS } from "../src/lib/copy";
import { DIALECT_META } from "../src/lib/types-client";
import {
  allowedVerbTensesForUnit,
  isExerciseKindSupported,
} from "../src/lib/engine/exercise-generator";
import { arabicPack } from "../src/lib/languages/arabic";
import {
  createGenericDiagnosticsAdapter,
  createGenericScriptAdapter,
  GENERIC_ERROR_TAG_LABELS,
  GENERIC_ERROR_TAG_TIPS,
  genericAllowedVerbTensesForUnit,
  matchLatinNormalized,
  stripLatinDiacritics,
} from "../src/lib/languages/defaults";
import {
  DEFAULT_TRACK_ID,
  getDiagnosticsForTrack,
  getPack,
  getPackForTrack,
  getTrackMeta,
  isValidTrackId,
  LANGUAGE_PACKS,
  listLanguages,
  listTracks,
  parseTrackId,
  REGISTERED_TRACK_IDS,
  resolveTrackId,
  selectionFromTrackId,
  trackIdFromSelection,
  trackIdSchema,
} from "../src/lib/languages/registry";
import type { LanguagePack } from "../src/lib/languages/types";

describe("LanguagePack registry", () => {
  it("registers arabicPack plus German, Bulgarian, and Lithuanian starter packs", () => {
    expect(LANGUAGE_PACKS).toHaveLength(4);
    expect(listLanguages().map((p) => p.id)).toEqual([
      "arabic",
      "german",
      "bulgarian",
      "lithuanian",
    ]);
    expect(REGISTERED_TRACK_IDS).toEqual([
      "shami",
      "algerian",
      "german",
      "bulgarian",
      "lithuanian",
    ]);
    expect(listTracks().map((t) => t.id)).toEqual([
      "shami",
      "algerian",
      "german",
      "bulgarian",
      "lithuanian",
    ]);
    expect(DEFAULT_TRACK_ID).toBe("algerian");
  });

  it("validates and resolves track IDs strictly", () => {
    expect(isValidTrackId("shami")).toBe(true);
    expect(isValidTrackId("algerian")).toBe(true);
    expect(isValidTrackId("german")).toBe(true);
    expect(isValidTrackId("bulgarian")).toBe(true);
    expect(isValidTrackId("lithuanian")).toBe(true);
    expect(isValidTrackId("msa")).toBe(false);
    expect(isValidTrackId(null)).toBe(false);

    expect(parseTrackId("shami")).toBe("shami");
    expect(parseTrackId("german")).toBe("german");
    expect(parseTrackId("msa")).toBeNull();

    expect(resolveTrackId("shami", "algerian")).toBe("shami");
    expect(resolveTrackId("german", "shami")).toBe("german");
    expect(resolveTrackId("msa", "shami")).toBe("shami");
    expect(resolveTrackId(null, "shami")).toBe("shami");
    expect(resolveTrackId(null, "invalid")).toBe("algerian");
    expect(resolveTrackId(undefined, undefined)).toBe("algerian");

    expect(trackIdSchema.safeParse("shami").success).toBe(true);
    expect(trackIdSchema.safeParse("algerian").success).toBe(true);
    expect(trackIdSchema.safeParse("german").success).toBe(true);
    expect(trackIdSchema.safeParse("msa").success).toBe(false);
  });

  it("maps bidirectionally between flat trackId and structured LanguageSelection", () => {
    expect(selectionFromTrackId("algerian")).toEqual({
      languageId: "arabic",
      dialectId: "algerian",
    });
    expect(selectionFromTrackId("shami")).toEqual({
      languageId: "arabic",
      dialectId: "shami",
    });
    expect(trackIdFromSelection({ languageId: "arabic", dialectId: "shami" })).toBe("shami");
    expect(trackIdFromSelection({ languageId: "arabic", dialectId: "algerian" })).toBe("algerian");
    expect(trackIdFromSelection({ languageId: "arabic" })).toBe("algerian");
    expect(trackIdFromSelection({ languageId: "german" })).toBe("german");
  });

  it("looks up packs and throws on unregistered language IDs", () => {
    expect(getPack("arabic")).toBe(arabicPack);
    expect(getPackForTrack("shami")).toBe(arabicPack);
    expect(getPackForTrack("algerian")).toBe(arabicPack);
    expect(getPackForTrack("unknown")).toBe(arabicPack);
    expect(() => getPack("klingon" as never)).toThrow(/not registered/i);
  });
});

describe("arabicPack parity", () => {
  it("delegates scriptAdapter helpers identically to translit.ts", () => {
    const voweled = "وَاشْ رَاكْ اليُوم؟";
    const plain = "واش راك اليوم؟";
    expect(arabicPack.dir).toBe("rtl");
    expect(arabicPack.script).toBe("arabic");
    expect(arabicPack.scriptAdapter.hasNonLatinScript(voweled)).toBe(true);
    expect(arabicPack.scriptAdapter.hasNonLatinScript("wach rak")).toBe(false);
    expect(arabicPack.scriptAdapter.stripDiacritics(voweled)).toBe(stripArabicDiacritics(voweled));
    expect(arabicPack.scriptAdapter.normalizeForComparison(voweled)).toBe(
      normalizeArabicForComparison(voweled)
    );
    expect(arabicPack.scriptAdapter.tokenizeSentence(voweled)).toEqual(
      tokenizeArabicSentence(voweled)
    );
    expect(arabicPack.scriptAdapter.applyDisplayFade?.(voweled, plain, 2, "adaptive")).toBe(
      applyHarakatStage(voweled, plain, 2, "adaptive")
    );
  });

  it("grades Arabic script and Arabizi identically to existing matcher functions", () => {
    const arabicTarget = "مَرْحَبًا";
    const translits = ["mar7aba", "marhaba"];

    const arDirect = matchArabicScript(arabicTarget, "مرحبا");
    const arPack = arabicPack.matcher.gradeTextInput({
      trackId: "shami",
      expectedTarget: arabicTarget,
      expectedTranslit: translits,
      userInput: "مرحبا",
    });
    expect(arPack.scriptMode).toBe("arabic");
    expect(arPack.complete).toBe(arDirect.complete);

    const latDirect = matchArabiziInput(arabicTarget, translits, "mar7aba", "shami", undefined, true);
    const latPack = arabicPack.matcher.gradeTextInput({
      trackId: "shami",
      expectedTarget: arabicTarget,
      expectedTranslit: translits,
      userInput: "mar7aba",
    });
    expect(latPack.scriptMode).toBe("latin");
    expect(latPack.complete).toBe(latDirect.complete);
  });

  it("delegates diagnostics identically to src/lib/arabic/diagnostics.ts", () => {
    const direct = classifyAnswerError({
      dialectId: "algerian",
      userAnswer: "ما نعرف",
      expectedArabic: "مَا نَعْرَفْش",
      expectedTranslit: "ma na3refch",
      scriptMode: "arabic",
    });
    const packed = getDiagnosticsForTrack("algerian").classifyAnswerError({
      trackId: "algerian",
      userAnswer: "ما نعرف",
      expectedTarget: "مَا نَعْرَفْش",
      expectedTranslit: "ma na3refch",
      scriptMode: "arabic",
    });
    expect(packed).toEqual(direct);
    expect(getDiagnosticsForTrack("shami").errorTagsForGrammarTag("b-present")).toEqual(
      errorTagsForGrammarTag("b-present")
    );
  });

  it("aligns TTS voices, Web Speech priorities, theme tokens, and DIALECT_META", () => {
    const shami = getTrackMeta("shami");
    const algerian = getTrackMeta("algerian");

    expect(shami.tts.geminiVoice).toBe(TTS_VOICES.shami);
    expect(algerian.tts.geminiVoice).toBe(TTS_VOICES.algerian);
    expect(defaultVoiceForDialect("shami")).toBe("Kore");
    expect(defaultVoiceForDialect("algerian")).toBe("Puck");
    expect(shami.tts.bcp47Priority[0]).toBe("ar-lb");
    expect(algerian.tts.bcp47Priority[0]).toBe("ar-dz");

    expect(algerian.theme.accent).toBe("#df7d54");
    expect(algerian.theme.accentStrong).toBe("#f2a482");
    expect(shami.theme.accent).toBe("#1ea67a");
    expect(shami.theme.accentStrong).toBe("#68d4ae");

    expect(DIALECT_META.algerian.accent).toBe(algerian.theme.accent);
    expect(DIALECT_META.shami.accent).toBe(shami.theme.accent);
  });

  it("preserves copy labels, verb tense progression, and feature flags", () => {
    expect(friendlyErrorTag("negation_sh_drop")).toBe(ERROR_TAG_LABELS.negation_sh_drop);
    expect(friendlyErrorTag("negation_sh_drop", "algerian")).toBe("Missing final -sh");
    expect(friendlyErrorTip("negation_sh_drop", "algerian")).toMatch(/-sh/i);
    expect(friendlyErrorTag("custom_error_code", "shami")).toBe("Custom error code");

    expect(allowedVerbTensesForUnit(1, "algerian")).toEqual(["present"]);
    expect(allowedVerbTensesForUnit(5, "shami")).toEqual(["present", "negatedPresent"]);
    expect(allowedVerbTensesForUnit(12, "algerian")).toHaveLength(6);

    expect(isExerciseKindSupported("shami", "minimal_pair_snipe")).toBe(true);
    expect(isExerciseKindSupported("algerian", "clitic_surgery")).toBe(true);
    expect(isExerciseKindSupported("algerian", "morphology_snap")).toBe(true);
    expect(isExerciseKindSupported("shami", "type_arabizi")).toBe(true);
  });
});

describe("splitScriptSegments", () => {
  it("keeps splitBidiSegments behavior unchanged and segments RTL text", () => {
    const mixed = "Say كِيفَكْ today";
    expect(splitBidiSegments(mixed)).toEqual([
      { text: "Say ", isArabic: false },
      { text: "كِيفَكْ", isArabic: true },
      { text: " today", isArabic: false },
    ]);
    expect(splitScriptSegments(mixed, "rtl")).toEqual([
      { text: "Say ", isRtl: false },
      { text: "كِيفَكْ", isRtl: true },
      { text: " today", isRtl: false },
    ]);
  });

  it("does not greedily swallow trailing hyphens into RTL spans", () => {
    expect(splitBidiSegments("كِيفَك - hello")).toEqual([
      { text: "كِيفَك", isArabic: true },
      { text: " - hello", isArabic: false },
    ]);
    expect(splitBidiSegments("قَهْوَة-")).toEqual([
      { text: "قَهْوَة", isArabic: true },
      { text: "-", isArabic: false },
    ]);
    expect(splitBidiSegments("مَا-شَاء")).toEqual([
      { text: "مَا-شَاء", isArabic: true },
    ]);
  });

  it("passes LTR text through cleanly without RTL segmentation", () => {
    expect(splitScriptSegments("Guten Morgen, wie geht's?", "ltr")).toEqual([
      { text: "Guten Morgen, wie geht's?", isRtl: false },
    ]);
    expect(splitScriptSegments("Labas rytas! Ačiū labai.", "ltr")).toEqual([
      { text: "Labas rytas! Ačiū labai.", isRtl: false },
    ]);
    expect(splitScriptSegments("", "ltr")).toEqual([]);
  });
});

describe("Generic fallback helpers for minimal LTR packs", () => {
  it("provides clean fallback diagnostics, labels, tips, and verb tenses when omitted", () => {
    const minimalLtrPack: LanguagePack = {
      id: "lithuanian",
      name: "Lithuanian",
      nativeName: "Lietuvių",
      dir: "ltr",
      script: "latin",
      tracks: [],
      features: {
        hasHarakatFading: false,
        hasArabizi: false,
        hasMorphologyLab: false,
        hasCliticSurgery: false,
        hasMinimalPairs: false,
        hasDialectContrast: false,
        hasNateqSync: false,
        hasVerbLab: false,
      },
      scriptAdapter: createGenericScriptAdapter("latin", "ltr"),
      matcher: {
        matchNativeScript: matchLatinNormalized,
        matchTranslit: (p) => matchLatinNormalized(p.expectedTarget, p.userInput),
        gradeTextInput: (p) => ({
          ...matchLatinNormalized(p.expectedTarget, p.userInput),
          scriptMode: "latin",
        }),
      },
      async loadCurriculum() {
        return {
          trackId: "lithuanian",
          units: [],
          grammarNotes: [],
          skills: [],
          lexemes: [],
          verbs: [],
          scenarios: [],
        };
      },
    };

    const diag = minimalLtrPack.diagnostics ?? createGenericDiagnosticsAdapter();
    expect(diag.errorTagLabels).toEqual(GENERIC_ERROR_TAG_LABELS);
    expect(diag.errorTagTips).toEqual(GENERIC_ERROR_TAG_TIPS);

    expect(
      diag.classifyAnswerError({
        trackId: "lithuanian",
        userAnswer: "rytas labas",
        expectedTarget: "labas rytas",
        scriptMode: "tiles",
      }).tag
    ).toBe("word_order");

    expect(
      diag.classifyAnswerError({
        trackId: "lithuanian",
        userAnswer: "viso gero",
        expectedTarget: "labas rytas",
        scriptMode: "latin",
      }).tag
    ).toBe("vocab_recall");

    expect(diag.errorTagsForGrammarTag("verb_present")).toEqual(["prefix_verb"]);
    expect(genericAllowedVerbTensesForUnit(1)).toEqual(["present"]);
    expect(genericAllowedVerbTensesForUnit(12)).toEqual([
      "present",
      "negatedPresent",
      "past",
      "negatedPast",
    ]);

    expect(stripLatinDiacritics("Ačiū")).toBe("Aciu");
    expect(matchLatinNormalized("Ačiū", "aciu")).toMatchObject({ complete: true });
    expect(matchLatinNormalized("Ačiū", "labas").complete).toBe(false);
    expect(minimalLtrPack.scriptAdapter.tokenizeSentence("Labas rytas!")).toEqual([
      "Labas",
      "rytas!",
    ]);
  });
});
