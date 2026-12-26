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

  it("catches A2 dialect-exclusive leaks without flagging shared words like راح", () => {
    for (const dzWord of ["بغيت", "غادي", "بصح", "تاع", "زعما", "خويا", "صحا"]) {
      expect(
        classifyAnswerError({
          dialectId: "shami",
          userAnswer: dzWord,
          expectedArabic: "شُو بِدَّك",
          scriptMode: "arabic",
        }).tag
      ).toBe("dialect_leak");
    }

    for (const shamiWord of ["هلق", "كتير", "منيح", "تبع", "بدي"]) {
      expect(
        classifyAnswerError({
          dialectId: "algerian",
          userAnswer: shamiWord,
          expectedArabic: "وَاش بْغِيت",
          scriptMode: "arabic",
        }).tag
      ).toBe("dialect_leak");
    }

    // راح is shared by both Shami ("went") and Darja (future marker)
    expect(
      classifyAnswerError({
        dialectId: "shami",
        userAnswer: "راح عالبيت",
        expectedArabic: "رَاح عَالْبَيْت",
        scriptMode: "arabic",
      }).tag
    ).not.toBe("dialect_leak");

    expect(
      classifyAnswerError({
        dialectId: "algerian",
        userAnswer: "راح نروح",
        expectedArabic: "غَادِي نْرُوح",
        scriptMode: "arabic",
      }).tag
    ).not.toBe("dialect_leak");
  });

  it("catches A2 Fusha markers without substring false positives", () => {
    for (const marker of ["سوف", "لماذا", "ماذا", "أين", "ليس", "لكنني"]) {
      expect(
        classifyAnswerError({
          dialectId: "algerian",
          userAnswer: marker,
          expectedArabic: "غَادِي نْرُوح",
          scriptMode: "arabic",
        }).tag
      ).toBe("fusha_leak");
    }

    // Substring traps: اين inside كاين, هل inside أهلاً, عم inside عمي
    expect(
      classifyAnswerError({
        dialectId: "algerian",
        userAnswer: "كاين قهوة",
        expectedArabic: "مَا كَايَنْش قَهْوَة",
        scriptMode: "arabic",
      }).tag
    ).not.toBe("fusha_leak");

    expect(
      classifyAnswerError({
        dialectId: "algerian",
        userAnswer: "أهلاً عمي",
        expectedArabic: "مَرْحْبَا خُويَا",
        scriptMode: "arabic",
      }).tag
    ).not.toBe("fusha_leak");

    // Regression tests: هلق, أهلين, سهل must NOT falsely trigger fusha_leak on هل
    for (const word of ["هلق", "أهلين", "سهل"]) {
      expect(
        classifyAnswerError({
          dialectId: "shami",
          userAnswer: word,
          expectedArabic: "تَمَام",
          scriptMode: "arabic",
        }).tag
      ).not.toBe("fusha_leak");
    }

    // هلق in Algerian Darja is a dialect_leak, NOT a fusha_leak
    expect(
      classifyAnswerError({
        dialectId: "algerian",
        userAnswer: "هلق",
        expectedArabic: "دُرْكَا",
        scriptMode: "arabic",
      }).tag
    ).toBe("dialect_leak");
  });

  it("prioritizes gender_flip over vowel_length for Arabizi -ak vs -ik pairs", () => {
    const cases: Array<[string, string, string]> = [
      ["biddak", "بِدِّك", "biddik"],
      ["3andak", "عِنْدِك", "3andik"],
      ["keefak", "كِيفِك", "keefik"],
      ["biddik", "بِدَّك", "biddak"],
      ["rak", "رَاكِي", "raki"],
    ];
    for (const [userAnswer, expectedArabic, expectedTranslit] of cases) {
      expect(
        classifyAnswerError({
          dialectId: expectedTranslit === "raki" ? "algerian" : "shami",
          userAnswer,
          expectedArabic,
          expectedTranslit,
          scriptMode: "latin",
        }).tag
      ).toBe("gender_flip");
    }
  });

  it("omits deprecated germanTip from ErrorDiagnosis results", () => {
    const diag = classifyAnswerError({
      dialectId: "algerian",
      userAnswer: "بدي قهوة",
      expectedArabic: "نَحَبّ قَهْوَة",
      scriptMode: "arabic",
    });
    expect("germanTip" in diag).toBe(false);
  });
});
