import { describe, expect, it } from "vitest";
import { READING_PASSAGES } from "@/data/passages";
import { buildKnownLexicon } from "@/lib/curriculum/morph-match";
import {
  FLUENCY_PASSAGE_MIN_COVERAGE_PCT,
  INPUT_PASSAGE_MIN_COVERAGE_PCT,
  evaluatePassageCoverage,
  isPassageFluencyEligible,
  resolvePassageStrand,
} from "@/lib/curriculum/passage-coverage";

describe("resolvePassageStrand", () => {
  it("defaults omitted or null strand to input", () => {
    expect(resolvePassageStrand(undefined)).toBe("input");
    expect(resolvePassageStrand(null)).toBe("input");
    expect(resolvePassageStrand("input")).toBe("input");
    expect(resolvePassageStrand("fluency")).toBe("fluency");
  });
});

describe("evaluatePassageCoverage", () => {
  const lexicon = buildKnownLexicon([
    { arabicPlain: "سلام" },
    { arabicPlain: "كيف" },
    { arabicPlain: "راك" },
    { arabicPlain: "مليح" },
    { arabicPlain: "دار" },
  ]);

  it("defaults omitted strand to input and passes at 100% coverage", () => {
    const result = evaluatePassageCoverage(
      {
        id: "test-input-ok",
        dialectId: "algerian",
        unitId: "algerian-u01",
        lines: [{ plain: "سلام كيف راك مليح" }],
      },
      lexicon,
      new Set()
    );

    expect(result.strand).toBe("input");
    expect(result.unseenTokens).toBe(0);
    expect(result.coveragePct).toBe(100);
    expect(result.severity).toBe("ok");
    expect(result.rule).toBeNull();
    expect(result.fluencyEligible).toBe(false);
  });

  it("passes input passages in the 95-98% cumulative coverage band", () => {
    const tokens = Array.from({ length: 19 }, () => "سلام").concat("كلمهجديده");
    const result = evaluatePassageCoverage(
      {
        id: "test-input-95",
        dialectId: "algerian",
        unitId: "algerian-u01",
        strand: "input",
        lines: [{ plain: tokens.join(" ") }],
      },
      lexicon,
      new Set(),
      { unitNumber: 1 }
    );

    expect(result.totalTokens).toBe(20);
    expect(result.unseenTokens).toBe(1);
    expect(result.coveragePct).toBe(INPUT_PASSAGE_MIN_COVERAGE_PCT);
    expect(result.severity).toBe("ok");
    expect(result.rule).toBeNull();
  });

  it("warns when input passage cumulative coverage falls below 95%", () => {
    const tokens = Array.from({ length: 18 }, () => "سلام").concat(["كلمهجديده", "تانيجديده"]);
    const result = evaluatePassageCoverage(
      {
        id: "test-input-low",
        dialectId: "shami",
        unitId: "shami-u01",
        lines: [{ plain: tokens.join(" ") }],
      },
      lexicon,
      new Set(),
      { unitNumber: 1 }
    );

    expect(result.strand).toBe("input");
    expect(result.coveragePct).toBe(90);
    expect(result.severity).toBe("warning");
    expect(result.rule).toBe("i_plus_1_coverage");
    expect(result.message).toContain("90%");
  });

  it("passes fluency passages at 100% coverage reusing morph-match clitic analysis", () => {
    // "والدار" matches known "دار" via proclitic و+ال in morph-match.ts
    const result = evaluatePassageCoverage(
      {
        id: "test-fluency-ok",
        dialectId: "algerian",
        unitId: "algerian-u01",
        strand: "fluency",
        lines: [{ plain: "سلام كيف راك مليح والدار" }],
      },
      lexicon,
      new Set(),
      { unitNumber: 1 }
    );

    expect(result.strand).toBe("fluency");
    expect(result.knownTokens).toBe(5);
    expect(result.unseenTokens).toBe(0);
    expect(result.coveragePct).toBe(FLUENCY_PASSAGE_MIN_COVERAGE_PCT);
    expect(result.fluencyEligible).toBe(true);
    expect(result.severity).toBe("ok");
    expect(result.rule).toBeNull();
  });

  it("hard-fails fluency passages with even a single unseen token", () => {
    const result = evaluatePassageCoverage(
      {
        id: "test-fluency-fail",
        dialectId: "algerian",
        unitId: "algerian-u01",
        strand: "fluency",
        lines: [{ plain: "سلام كيف راك كلمهغريبه" }],
      },
      lexicon,
      new Set(),
      { unitNumber: 1 }
    );

    expect(result.strand).toBe("fluency");
    expect(result.unseenTokens).toBe(1);
    expect(result.sampleUnseen).toContain("كلمهغريبه");
    expect(result.fluencyEligible).toBe(false);
    expect(result.severity).toBe("error");
    expect(result.rule).toBe("fluency_coverage");
    expect(result.message).toContain("requires 100%");
  });

  it("recognizes inline glossed tokens when evaluating coverage", () => {
    const result = evaluatePassageCoverage(
      {
        id: "test-glossed-fluency",
        dialectId: "algerian",
        unitId: "algerian-u01",
        strand: "fluency",
        lines: [{ plain: "سلام امين" }],
      },
      lexicon,
      new Set(["امين"]),
      { unitNumber: 1 }
    );

    expect(result.knownTokens).toBe(1);
    expect(result.glossedTokens).toBe(1);
    expect(result.unseenTokens).toBe(0);
    expect(result.severity).toBe("ok");
    expect(result.fluencyEligible).toBe(true);
  });
});

describe("isPassageFluencyEligible", () => {
  it("gates fluency reread eligibility on introduced unit lexemes", () => {
    const introduced = new Set(["algerian-u01"]);

    expect(
      isPassageFluencyEligible({ strand: "fluency", unitId: "algerian-u01" }, introduced)
    ).toBe(true);
    expect(
      isPassageFluencyEligible({ strand: "fluency", unitId: "algerian-u02" }, introduced)
    ).toBe(false);
    expect(
      isPassageFluencyEligible({ strand: "input", unitId: "algerian-u01" }, introduced)
    ).toBe(false);
    expect(isPassageFluencyEligible({ unitId: "algerian-u01" }, introduced)).toBe(false);
    expect(isPassageFluencyEligible({ strand: "fluency", unitId: null }, introduced)).toBe(false);
  });
});

describe("READING_PASSAGES strand metadata", () => {
  it("tags algerian-rp01 as fluency while defaulting other passages to input", () => {
    const rp01 = READING_PASSAGES.find((p) => p.id === "algerian-rp01");
    expect(rp01?.strand).toBe("fluency");

    const untagged = READING_PASSAGES.filter((p) => p.id !== "algerian-rp01");
    expect(untagged.every((p) => resolvePassageStrand(p.strand) === "input")).toBe(true);
  });
});
