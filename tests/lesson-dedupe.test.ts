import { describe, expect, it } from "vitest";
import {
  buildMorphologyExercise,
  getVisiblePromptQuestion,
  isDefiniteArticleDrill,
  resolveMorphRuleIntro,
} from "../src/lib/engine/exercise-generator";
import type { MorphologyRow } from "../src/lib/engine/types";

describe("getVisiblePromptQuestion", () => {
  it("suppresses morphology_snap even when promptQuestion is distinct", () => {
    expect(
      getVisiblePromptQuestion({
        kind: "morphology_snap",
        promptQuestion: "Assemble the morpheme tiles",
        promptEn: "Build: 'my work / my job' (Algerian!)",
      })
    ).toBeNull();
  });

  it("suppresses duplicate promptQuestion matching promptEn (case, whitespace, punctuation-insensitive)", () => {
    expect(
      getVisiblePromptQuestion({
        kind: "free_translate",
        promptQuestion: "  Build: 'my work / my job' (Algerian!) : ",
        promptEn: "build my work my job algerian",
      })
    ).toBeNull();

    expect(
      getVisiblePromptQuestion({
        kind: "cloze",
        promptQuestion: "The book is on the table.",
        promptEn: "the book is on the table",
      })
    ).toBeNull();
  });

  it("keeps distinct promptQuestion after stripping keyboard hint suffixes", () => {
    expect(
      getVisiblePromptQuestion({
        kind: "free_translate",
        promptQuestion: "Translate this phrase naturally (press ? for a nudge):",
        promptEn: "Good morning",
      })
    ).toBe("Translate this phrase naturally");
  });

  it("returns null when promptQuestion is empty", () => {
    expect(
      getVisiblePromptQuestion({
        kind: "cloze",
        promptQuestion: "   ",
        promptEn: "Where is the coffee?",
      })
    ).toBeNull();
  });
});

describe("definite article / moon- & sun-letter rule intro matching", () => {
  const moonLetterBookDrill: MorphologyRow = {
    id: "algerian-m69",
    dialectId: "algerian",
    unitId: "algerian-u00",
    skillId: null,
    drillKind: "suffix_snap",
    root: null,
    promptEn: "Build: 'the book' (attach moon-letter الـ)",
    memoryTip: "Moon letters like k keep l audible, and Darja trims the opening vowel: le-ktab.",
    stemAr: "___ + كْتَاب",
    morphemes: ["الْـ", "كْتَاب"],
    distractors: ["وْ", "ـَة", "هَـ"],
    resultAr: "الْكْتَاب",
    resultPlain: "الكتاب",
    resultTr: "le-ktab",
    explanation: "Before moon letters like ك, ل stays crisp: الْكْتَاب (le-ktab).",
    germanTip: null,
    errorTagTarget: "vowel_length",
  };

  const sunLetterHouseDrill: MorphologyRow = {
    id: "algerian-m70",
    dialectId: "algerian",
    unitId: "algerian-u00",
    skillId: null,
    drillKind: "suffix_snap",
    root: null,
    promptEn: "Build: 'the house' (sun-letter doubling!)",
    memoryTip: "Sun letter d swallows the l and doubles up with a shadda: ed-dar.",
    stemAr: "___ + دَار",
    morphemes: ["الـ", "دَّار"],
    distractors: ["دَار", "وْ", "ـَة"],
    resultAr: "الدَّار",
    resultPlain: "الدار",
    resultTr: "ed-dar",
    explanation: "Before sun letter د, ل merges into a doubled دّ (shadda).",
    germanTip: null,
    errorTagTarget: "shadda_miss",
  };

  const trueSuffixDrill: MorphologyRow = {
    id: "shami-m13",
    dialectId: "shami",
    unitId: "shami-u02",
    skillId: null,
    drillKind: "suffix_snap",
    root: null,
    promptEn: "Build: 'my house'",
    memoryTip: "Suffix -i already makes a noun definite — putting il- in front is a double-definite crash.",
    stemAr: "بَيْت-",
    morphemes: ["بَيْت-", "-ي"],
    distractors: ["الْـ", "-نِي", "-َك"],
    resultAr: "بَيْتِي",
    resultPlain: "بيتي",
    resultTr: "bayti",
    explanation: "Adding -ي (-i) already makes بَيْتِي definite. Never add الْـ in front of a possessed noun.",
    germanTip: null,
    errorTagTarget: "suffix_pronoun",
  };

  it("identifies definite-article drills without false positives on possessed-noun distractors", () => {
    expect(isDefiniteArticleDrill(moonLetterBookDrill)).toBe(true);
    expect(isDefiniteArticleDrill(sunLetterHouseDrill)).toBe(true);
    expect(isDefiniteArticleDrill(trueSuffixDrill)).toBe(false);
  });

  it("does NOT attach Suffix Snapping banner to el- / moon-letter / sun-letter drills", () => {
    expect(resolveMorphRuleIntro(moonLetterBookDrill, "algerian")).toBeUndefined();
    expect(resolveMorphRuleIntro(sunLetterHouseDrill, "algerian")).toBeUndefined();

    const moonExercise = buildMorphologyExercise({
      drill: moonLetterBookDrill,
      dialectId: "algerian",
      index: 0,
      includeRuleIntro: true,
    });
    expect(moonExercise.grammarRuleIntro).toBeUndefined();
    expect(moonExercise.promptQuestion).toBe("");
    expect(moonExercise.promptEn).toBe(moonLetterBookDrill.promptEn);
  });

  it("still attaches Suffix Snapping banner to genuine pronoun-suffix drills", () => {
    const intro = resolveMorphRuleIntro(trueSuffixDrill, "shami");
    expect(intro?.kind).toBe("suffix_snap");
    expect(intro?.title).toBe("Suffix Snapping");
  });
});
