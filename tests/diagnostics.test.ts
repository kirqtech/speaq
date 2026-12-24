import { describe, expect, it } from "vitest";
import { classifyAnswerError } from "@/lib/arabic/diagnostics";

describe("Arabic dialect error diagnostics", () => {
  it("catches Algerian negation dropping final ش", () => {
    const diag = classifyAnswerError({
      dialectId: "algerian",
      userAnswer: "ما نعرف",
      expectedArabic: "مَا نَعْرَفْش",
      expectedTranslit: "ma na3rafch",
      scriptMode: "arabic",
    });
    expect(diag.tag).toBe("negation_sh_drop");
    expect(diag.germanTip).toBeTruthy();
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

  it("catches wrong 1st-person present prefix (ب vs ن)", () => {
    expect(
      classifyAnswerError({
        dialectId: "algerian",
        userAnswer: "بحب",
        expectedArabic: "نْحَبّ",
        scriptMode: "arabic",
      }).tag
    ).toBe("prefix_verb");
  });
});
