import { describe, expect, it } from "vitest";
import { stripArabicDiacritics } from "@/lib/arabic/translit";
import {
  ALGERIAN_FRENCH_LOANS,
  SUN_LETTERS,
  analyzeDarjaClusters,
  assimilateDefiniteArticle,
  detectRegisterSignals,
  isSunLetter,
} from "@/lib/arabic/phonology";
import {
  MINIMAL_PAIRS,
  getMinimalPairsForDialect,
  pickMinimalPairForError,
  type MinimalPairErrorTag,
} from "@/lib/arabic/minimal-pairs";
import {
  CLITIC_SURGERY_TEMPLATES,
  REQUIRED_PRONOUNS,
  conjugateDarjaFrenchLoan,
  getCliticTemplatesForDialect,
  validateVerbParadigmCompleteness,
} from "@/lib/arabic/morphology-engine";

describe("phonology helpers", () => {
  it("contains all 14 Arabic sun letters", () => {
    expect(SUN_LETTERS.size).toBe(14);
    for (const ch of ["ت", "ث", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ل", "ن"]) {
      expect(isSunLetter(ch)).toBe(true);
    }
    for (const ch of ["ب", "م", "ك", "ق", "ح", "ع", "ف"]) {
      expect(isSunLetter(ch)).toBe(false);
    }
  });

  it("assimilates sun-letter definite articles in Darja and leaves moon letters alone", () => {
    expect(assimilateDefiniteArticle("el-dar", "algerian").output).toBe("ed-dar");
    expect(assimilateDefiniteArticle("el-chems", "algerian").output).toBe("ech-chems");
    expect(assimilateDefiniteArticle("el-zin", "algerian").output).toBe("ez-zin");
    expect(assimilateDefiniteArticle("el-rajel", "algerian").output).toBe("er-rajel");
    expect(assimilateDefiniteArticle("el-tarik", "algerian").output).toBe("et-tarik");

    const moon = assimilateDefiniteArticle("el-bab", "algerian");
    expect(moon.output).toBe("el-bab");
    expect(moon.assimilated).toBe(false);
    expect(moon.sunLetter).toBeNull();
  });

  it("assimilates emphatic Latin sun letters preserving uppercase contrast", () => {
    expect(assimilateDefiniteArticle("el-Sba7", "algerian").output).toBe("eS-Sba7");
    expect(assimilateDefiniteArticle("il-Dar", "shami").output).toBe("iD-Dar");
  });

  it("assimilates sun-letter definite articles in Shami and across phrases", () => {
    expect(assimilateDefiniteArticle("il-shams", "shami").output).toBe("ish-shams");
    expect(assimilateDefiniteArticle("il-daar", "shami").output).toBe("id-daar");
    expect(assimilateDefiniteArticle("il-noor", "shami").output).toBe("in-noor");
    expect(assimilateDefiniteArticle("fi il-shams w il-noor", "shami").output).toBe(
      "fi ish-shams w in-noor"
    );
  });

  it("assimilates Arabic-script definite articles and adds shadda when missing", () => {
    const plainSun = assimilateDefiniteArticle("الشمس", "algerian");
    expect(plainSun.assimilated).toBe(true);
    expect(plainSun.sunLetter).toBe("ش");
    expect(plainSun.articlePrefix).toBe("ech-");
    expect(plainSun.output).toContain("\u0651");

    const voweledSun = assimilateDefiniteArticle("الدَّار", "shami");
    expect(voweledSun.assimilated).toBe(true);
    expect(voweledSun.articlePrefix).toBe("id-");
    expect(voweledSun.output).toBe("الدَّار");

    const moonAr = assimilateDefiniteArticle("الباب", "algerian");
    expect(moonAr.assimilated).toBe(false);
    expect(moonAr.output).toBe("الباب");
  });

  it("annotates Darja CCvC / CCaC consonant clusters", () => {
    const ktab = analyzeDarjaClusters("كْتَاب");
    expect(ktab.hasClusters).toBe(true);
    expect(ktab.clusters[0]?.pattern).toBe("CCaC");
    expect(ktab.clusters[0]?.droppedVowel).toBeNull();

    const shrab = analyzeDarjaClusters("شْرَب");
    expect(shrab.hasClusters).toBe(true);
    expect(shrab.clusters[0]?.pattern).toBe("CCvC");

    const reduced = analyzeDarjaClusters("كِتَاب");
    expect(reduced.hasClusters).toBe(true);
    expect(reduced.clusters[0]?.pattern).toBe("CCaC");
    expect(reduced.clusters[0]?.droppedVowel).toBe("i");

    const triq = analyzeDarjaClusters("طْرِيق");
    expect(triq.clusters[0]?.pattern).toBe("CCiC");

    const definite = analyzeDarjaClusters("الْبْلَاد");
    expect(definite.hasClusters).toBe(true);
    expect(definite.clusters[0]?.pattern).toBe("CCaC");
    expect(definite.clusters[0]?.cluster).toBe("بل");

    const noCluster = analyzeDarjaClusters("بَاب");
    expect(noCluster.hasClusters).toBe(false);
  });

  it("detects register signals while treating authentic Algiers French loans as non-errors", () => {
    const loans = [
      "problème",
      "normal",
      "téléphone",
      "weekend",
      "facture",
      "bricole",
    ];
    for (const w of loans) {
      expect(ALGERIAN_FRENCH_LOANS.size).toBeGreaterThan(20);
      const sig = detectRegisterSignals(w, "algerian");
      expect(sig.fushaHits).toEqual([]);
      expect(sig.otherDialectHits).toEqual([]);
      expect(sig.frenchLoanHints.length).toBe(1);
    }

    const mixed = detectRegisterSignals("بصح عندك problème فال weekend", "algerian");
    expect(mixed.fushaHits).toEqual([]);
    expect(mixed.otherDialectHits).toEqual([]);
    expect(mixed.frenchLoanHints).toEqual(["probleme", "weekend"]);

    const shamiLeak = detectRegisterSignals("هلق بدي قهوة كتير منيح", "algerian");
    expect(shamiLeak.otherDialectHits).toEqual(["بدي", "هلق", "منيح", "كتير"]);

    const darjaLeak = detectRegisterSignals("بغيت تاع خويا صحا بصح غادي زعما", "shami");
    expect(darjaLeak.otherDialectHits).toEqual([
      "تاع",
      "بغيت",
      "غادي",
      "بصح",
      "زعما",
      "خويا",
      "صحا",
    ]);

    const fusha = detectRegisterSignals("لماذا سوف أذهب ولكنني أريد؟ ماذا أين ليس؟", "algerian");
    expect(fusha.fushaHits).toContain("لماذا");
    expect(fusha.fushaHits).toContain("سوف");
    expect(fusha.fushaHits).toContain("ماذا");
    expect(fusha.fushaHits).toContain("اين");
    expect(fusha.fushaHits).toContain("ليس");

    const fushaExact = detectRegisterSignals("سوف لكنني لماذا ماذا أين ليس", "shami");
    expect(fushaExact.fushaHits).toEqual(["ماذا", "لماذا", "سوف", "ليس", "لكنني", "اين"]);

    // Shared words & substring traps must NOT false-positive
    expect(detectRegisterSignals("راح نروح للدار", "algerian").otherDialectHits).toEqual([]);
    expect(detectRegisterSignals("راح عالبيت", "shami").otherDialectHits).toEqual([]);
    expect(detectRegisterSignals("كاين مشكل؟", "algerian").fushaHits).toEqual([]);
    expect(detectRegisterSignals("أهلاً وسهلاً عمي", "algerian").fushaHits).toEqual([]);
    expect(detectRegisterSignals("أهلاً وسهلاً عمي", "algerian").otherDialectHits).toEqual([]);
  });
});

describe("minimal pairs library", () => {
  const requiredTags: MinimalPairErrorTag[] = [
    "guttural_mix",
    "emphatic_mix",
    "shadda_miss",
    "vowel_length",
    "gender_flip",
  ];

  it("provides at least 20 authentic minimal pairs per dialect (40+ total)", () => {
    const shami = getMinimalPairsForDialect("shami");
    const dz = getMinimalPairsForDialect("algerian");
    expect(shami.length).toBeGreaterThanOrEqual(20);
    expect(dz.length).toBeGreaterThanOrEqual(20);
    expect(MINIMAL_PAIRS.length).toBeGreaterThanOrEqual(40);
  });

  it("covers all 5 diagnostic error tags in both dialects with unique IDs and valid plain forms", () => {
    const seenIds = new Set<string>();
    for (const pair of MINIMAL_PAIRS) {
      expect(seenIds.has(pair.id)).toBe(false);
      seenIds.add(pair.id);

      expect(pair.a.ar.trim().length).toBeGreaterThan(0);
      expect(pair.b.ar.trim().length).toBeGreaterThan(0);
      expect(pair.a.ar).not.toBe(pair.b.ar);
      expect(pair.a.plain).toBe(stripArabicDiacritics(pair.a.ar));
      expect(pair.b.plain).toBe(stripArabicDiacritics(pair.b.ar));
      expect(pair.a.tr.trim().length).toBeGreaterThan(0);
      expect(pair.b.tr.trim().length).toBeGreaterThan(0);
      expect(pair.a.en.trim().length).toBeGreaterThan(0);
      expect(pair.b.en.trim().length).toBeGreaterThan(0);
    }

    for (const dialect of ["shami", "algerian"] as const) {
      for (const tag of requiredTags) {
        const subset = getMinimalPairsForDialect(dialect, tag);
        expect(subset.length).toBeGreaterThanOrEqual(4);
        expect(pickMinimalPairForError(dialect, tag, 0)?.id).toBe(subset[0]?.id);
        expect(pickMinimalPairForError(dialect, tag, subset.length)?.id).toBe(subset[0]?.id);
      }
      expect(pickMinimalPairForError(dialect, "nonexistent_tag", 0)).toBeNull();
    }
  });
});

describe("morphology engine", () => {
  it("provides at least 26 Darja and 20 Shami clitic surgery templates including 10 A2 templates", () => {
    const dz = getCliticTemplatesForDialect("algerian");
    const shami = getCliticTemplatesForDialect("shami");
    expect(dz.length).toBeGreaterThanOrEqual(26);
    expect(shami.length).toBeGreaterThanOrEqual(20);

    const a2Dz = dz.filter((t) => t.unitMin >= 16 && t.unitMin <= 20);
    const a2Shami = shami.filter((t) => t.unitMin >= 16 && t.unitMin <= 20);
    expect(a2Dz.length).toBe(6);
    expect(a2Shami.length).toBe(4);
    expect(a2Dz.some((t) => t.resultTr.includes("iw"))).toBe(true);

    const roleOrder = ["neg_open", "prefix", "stem", "object", "indirect", "neg_close"];
    for (const tpl of [...a2Dz, ...a2Shami]) {
      const slotMap = new Map(tpl.slots.map((s) => [s.id, s]));
      const ranks = tpl.expectedOrder.map((id) => roleOrder.indexOf(slotMap.get(id)!.slotRole));
      for (const r of ranks) expect(r).toBeGreaterThanOrEqual(0);
      for (let i = 1; i < ranks.length; i += 1) {
        expect(ranks[i]).toBeGreaterThanOrEqual(ranks[i - 1]!);
      }
    }
  });

  it("validates integrity of every clitic surgery template and slot order", () => {
    const seenIds = new Set<string>();
    for (const tpl of CLITIC_SURGERY_TEMPLATES) {
      expect(seenIds.has(tpl.id)).toBe(false);
      seenIds.add(tpl.id);

      expect(tpl.resultPlain).toBe(stripArabicDiacritics(tpl.resultAr));
      expect(tpl.expectedOrder.length).toBeGreaterThanOrEqual(2);
      expect(tpl.unitMin).toBeGreaterThanOrEqual(1);

      const slotMap = new Map(tpl.slots.map((s) => [s.id, s]));
      expect(slotMap.size).toBe(tpl.slots.length);

      const expectedSet = new Set(tpl.expectedOrder);
      expect(expectedSet.size).toBe(tpl.expectedOrder.length);

      for (const id of tpl.expectedOrder) {
        const slot = slotMap.get(id);
        expect(slot).toBeDefined();
        expect(slot?.isDistractor).not.toBe(true);
      }

      for (const slot of tpl.slots) {
        if (!slot.isDistractor) {
          expect(expectedSet.has(slot.id)).toBe(true);
        }
      }
    }
  });

  it("conjugates Algiers Darja French loan verbs across present, past, and negated forms", () => {
    const charj = conjugateDarjaFrenchLoan("charj", "to charge");
    expect(charj.stem).toBe("charj");
    expect(charj.present.ana).toBe("ncharji");
    expect(charj.present.enta).toBe("tcharji");
    expect(charj.present.huwwe).toBe("ycharji");
    expect(charj.present.ehna).toBe("ncharjiw");
    expect(charj.past.ana).toBe("charjit");
    expect(charj.past.huwwe).toBe("charja");
    expect(charj.past.hunne).toBe("charjaw");
    expect(charj.negatedPresent.ana).toBe("ma ncharjich");
    expect(charj.negatedPast.ana).toBe("ma charjitch");

    const bricol = conjugateDarjaFrenchLoan("bricoler", "to tinker");
    expect(bricol.stem).toBe("bricol");
    expect(bricol.present.enta).toBe("tbricoli");
    expect(bricol.negatedPresent.huwwe).toBe("ma ybricolich");

    const charjiNormalized = conjugateDarjaFrenchLoan("charji", "to charge");
    expect(charjiNormalized.stem).toBe("charj");
    expect(charjiNormalized.present.ana).toBe("ncharji");
  });

  it("validates verb paradigm completeness across all 8 required pronouns", () => {
    const makeFullTable = () =>
      Object.fromEntries(
        REQUIRED_PRONOUNS.map((p) => [p, { ar: "كْتَب", plain: "كتب", tr: "ktab" }])
      );

    const completeVerb = {
      id: "v-ok",
      conjugations: {
        present: makeFullTable(),
        past: makeFullTable(),
      },
    };
    const okResult = validateVerbParadigmCompleteness(completeVerb);
    expect(okResult.complete).toBe(true);
    expect(okResult.missingTenses).toEqual([]);
    expect(okResult.issues).toEqual([]);

    const incompletePast = makeFullTable();
    delete incompletePast.hunne;
    incompletePast.enti = { ar: "   ", plain: "كتب", tr: "" };

    const brokenResult = validateVerbParadigmCompleteness(
      {
        id: "v-bad",
        conjugations: {
          present: makeFullTable(),
          past: incompletePast,
        },
      },
      ["present", "past", "negatedPresent"]
    );
    expect(brokenResult.complete).toBe(false);
    expect(brokenResult.missingTenses).toEqual(["negatedPresent"]);
    expect(brokenResult.issues.some((i) => i.tense === "past" && i.pronoun === "hunne")).toBe(true);
    expect(
      brokenResult.issues.some((i) => i.tense === "past" && i.pronoun === "enti" && i.field === "ar")
    ).toBe(true);
    expect(
      brokenResult.issues.some((i) => i.tense === "past" && i.pronoun === "enti" && i.field === "tr")
    ).toBe(true);
  });
});
