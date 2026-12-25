import { describe, expect, it } from "vitest";
import { classifyAnswerError, errorTagsForGrammarTag } from "@/lib/arabic/diagnostics";

describe("Arabic dialect error diagnostics", () => {
  it("catches Algerian negation dropping final ش (including multi-word phrases)", () => {
    const diag = classifyAnswerError({
      dialectId: "algerian",
      userAnswer: "ما نعرف وين",
      expectedArabic: "مَا نَعْرَفْش وِين",
      expectedTranslit: "ma na3rafch win",
      scriptMode: "arabic",
    });
    expect(diag.tag).toBe("negation_sh_drop");
  });

  it("catches Shami incorrectly wrapping -ش", () => {
    const diag = classifyAnswerError({
      dialectId: "shami",
      userAnswer: "ما بعرفش",
      expectedArabic: "مَا بِعْرِف",
      expectedTranslit: "ma ba3rif",
      scriptMode: "arabic",
    });
    expect(diag.tag).toBe("negation_sh_drop");
  });

  it("catches cross-dialect leaks in both directions", () => {
    expect(
      classifyAnswerError({
        dialectId: "algerian",
        userAnswer: "بدي قهوة",
        expectedArabic: "نَحَبّ قَهْوَة",
        scriptMode: "arabic",
      }).tag
    ).toBe("dialect_leak");

    expect(
      classifyAnswerError({
        dialectId: "shami",
        userAnswer: "واش بدك",
        expectedArabic: "شُو بِدَّك",
        scriptMode: "arabic",
      }).tag
    ).toBe("dialect_leak");
  });

  it("catches Fusha leaks", () => {
    expect(
      classifyAnswerError({
        dialectId: "shami",
        userAnswer: "أريد قهوة",
        expectedArabic: "بِدِّي قَهْوِة",
        scriptMode: "arabic",
      }).tag
    ).toBe("fusha_leak");
  });

  it("catches wrong 1st-person present prefix in Arabic and Arabizi", () => {
    expect(
      classifyAnswerError({
        dialectId: "algerian",
        userAnswer: "بحب",
        expectedArabic: "نْحَبّ",
        scriptMode: "arabic",
      }).tag
    ).toBe("prefix_verb");

    expect(
      classifyAnswerError({
        dialectId: "shami",
        userAnswer: "na7ibb",
        expectedArabic: "بَحِبّ",
        expectedTranslit: "ba7ibb",
        scriptMode: "latin",
      }).tag
    ).toBe("prefix_verb");
  });

  it("maps curriculum grammarTags to diagnostic ErrorTags", () => {
    expect(errorTagsForGrammarTag("b-present")).toContain("prefix_verb");
    expect(errorTagsForGrammarTag("negation_mash")).toContain("negation_sh_drop");
    expect(errorTagsForGrammarTag("pseudo-verb")).toContain("suffix_pronoun");
  });
});
