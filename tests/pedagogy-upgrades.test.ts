import { describe, expect, it } from "vitest";
import { MORPHOLOGY_DRILLS } from "../src/data/morphology";
import {
  computeDailySessionBudget,
  shouldFadeTranslit,
} from "../src/lib/engine/adaptive-policy";
import {
  buildClozeOptionDisplay,
  buildDialogueSprintExercise,
  buildLexemeExercise,
  buildMorphologyExercise,
  buildVerbDrillExercise,
  extractDialoguePreviewWords,
  isMorphologyDrillAllowedForUnit,
  maskClozeEnglishHint,
  maskMorphologyHint,
  orderByTargetLengthProximity,
  resolveUnitNumberFromId,
} from "../src/lib/engine/exercise-generator";
import {
  gradeDeterministicAnswer,
  gradeFreeTranslateVariants,
} from "../src/lib/engine/grading";
import type { LexemeRow, VerbRow } from "../src/lib/engine/types";

function makeLexeme(
  id: string,
  translationEn: string,
  arabicPlain: string,
  overrides: Partial<LexemeRow> = {}
): LexemeRow {
  return {
    id,
    dialectId: "algerian",
    unitId: "algerian-u01",
    skillId: "algerian-u01-s4",
    kind: "word",
    arabicVoweled: arabicPlain,
    arabicPlain,
    translit: [id],
    translationEn,
    translationDe: null,
    pos: "noun",
    root: null,
    gender: null,
    register: "spoken",
    regionNote: null,
    grammarTag: null,
    exampleAr: null,
    examplePlain: null,
    exampleTr: null,
    exampleEn: null,
    literalGloss: null,
    notes: null,
    frequencyRank: 1,
    a1Tier: 1,
    source: "speaq",
    nateqKey: null,
    ...overrides,
  };
}

describe("morphology early-unit gating & hint masking", () => {
  it("parses unit numbers cleanly from unit and skill IDs", () => {
    expect(resolveUnitNumberFromId("algerian-u01-s4")).toBe(1);
    expect(resolveUnitNumberFromId("algerian-u13")).toBe(4);
    expect(resolveUnitNumberFromId("shami-u13-s2")).toBe(4);
    expect(resolveUnitNumberFromId("algerian-u14")).toBe(8);
    expect(resolveUnitNumberFromId("algerian-u09")).toBe(11);
    expect(resolveUnitNumberFromId("shami-u00-s1")).toBe(0);
    expect(resolveUnitNumberFromId("german-u12-s2")).toBe(12);
    expect(resolveUnitNumberFromId(null)).toBeNull();
    expect(resolveUnitNumberFromId("custom-skill")).toBeNull();
  });

  it("blocks Unit 9 root_family and hollow participle drills in Unit 1", () => {
    const m62 = MORPHOLOGY_DRILLS.find((d) => d.id === "algerian-m62");
    const m68 = MORPHOLOGY_DRILLS.find((d) => d.id === "algerian-m68");
    const m69 = MORPHOLOGY_DRILLS.find((d) => d.id === "algerian-m69");
    expect(m62).toBeDefined();
    expect(m68).toBeDefined();
    expect(m69).toBeDefined();

    // Hollow participle & root family blocked in early units
    expect(isMorphologyDrillAllowedForUnit(m62!, 1)).toBe(false);
    expect(isMorphologyDrillAllowedForUnit(m62!, 4)).toBe(false);
    expect(isMorphologyDrillAllowedForUnit(m62!, 6)).toBe(true);

    expect(isMorphologyDrillAllowedForUnit(m68!, 1)).toBe(false);
    expect(isMorphologyDrillAllowedForUnit(m68!, 3)).toBe(false);
    expect(isMorphologyDrillAllowedForUnit(m68!, 4)).toBe(true);

    // Basic definite-article / suffix drills stay allowed in Unit 0/1
    expect(isMorphologyDrillAllowedForUnit(m69!, 0)).toBe(true);
    expect(isMorphologyDrillAllowedForUnit(m69!, 1)).toBe(true);
  });

  it("masks exact target transliteration and Arabic forms from pre-answer hints", () => {
    const maskedChayef = maskMorphologyHint(
      "Hollow chaf swaps middle w for glide y -> chayef ('seeing / feeling / I think').",
      "chayef",
      "شَايَف",
      "شايف"
    );
    expect(maskedChayef).not.toMatch(/\bchayef\b/i);
    expect(maskedChayef).toContain("___");

    const maskedTala3 = maskMorphologyHint(
      "Picture Algiers' steep hills: Tala3 means heading uphill or upstairs.",
      "Tala3",
      "طَالَع",
      "طالع"
    );
    expect(maskedTala3).not.toMatch(/\bTala3\b/i);
    expect(maskedTala3).toContain("___");
  });

  it("sanitizes buildMorphologyExercise pre-answer prompt & nudge without leaking target", () => {
    const ex = buildMorphologyExercise({
      drill: {
        id: "test-hollow",
        dialectId: "algerian",
        unitId: "algerian-u09",
        skillId: "algerian-u09-s2",
        drillKind: "root_family",
        root: "ش-و-ف",
        promptEn: "Root ش-و-ف -> chayef ('seeing / thinking')",
        memoryTip: "Hollow chaf swaps middle w for glide y -> chayef.",
        stemAr: "جَذْر: ش-و-ف (شَايَف)",
        morphemes: ["شَا", "يَف"],
        distractors: ["مَـ", "وُف", "طَا"],
        resultAr: "شَايَف",
        resultPlain: "شايف",
        resultTr: "chayef",
        explanation: "Hollow verb شَاف swaps و for ي in the active participle.",
        errorTagTarget: "vocab_recall",
      },
      dialectId: "algerian",
      index: 0,
    });

    expect(ex.promptEn).not.toMatch(/\bchayef\b/i);
    expect(ex.morphMeta?.stemAr).not.toContain("شَايَف");
    expect(ex.hintLevels?.nudge).not.toMatch(/\bchayef\b/i);
  });
});

describe("arabic_choice target-length balancing", () => {
  it("orders close-length target-script distractors ahead of mismatched lengths", () => {
    const target = makeLexeme("target", "hello", "تشرفتنا");
    const normLen = (t: string) => t.replace(/\s+/g, "").length;
    const candidates: LexemeRow[] = [
      makeLexeme("short-1", "yes", "ايه"),
      makeLexeme("long-1", "good morning brother", "صباح الخير خويا لعزيز بزاف"),
      makeLexeme("close-1", "welcome", "مرحبتين"),
      makeLexeme("close-2", "friends", "صحابنا"),
      makeLexeme("close-3", "algiers", "الدزاير"),
    ];

    const ordered = orderByTargetLengthProximity(candidates, normLen(target.arabicPlain), normLen);
    const firstThree = ordered.slice(0, 3).map((c) => c.id);
    expect(firstThree).toContain("close-1");
    expect(firstThree).toContain("close-2");
    expect(firstThree).toContain("close-3");
  });

  it("picks length-balanced options for arabic_choice exercises", () => {
    const target = makeLexeme("target", "nice to meet you", "تشرفنا");
    const pool: LexemeRow[] = [
      target,
      makeLexeme("c1", "goodbye", "بسلامة"),
      makeLexeme("c2", "morning", "صباحك"),
      makeLexeme("c3", "tonight", "الليلة"),
      makeLexeme("s1", "no", "لا"),
      makeLexeme("l1", "I am living in Algiers this year", "راني نسكن في دزاير هاذي السنة"),
    ];

    for (let i = 0; i < 15; i += 1) {
      const ex = buildLexemeExercise({
        item: target,
        pool,
        dialectId: "algerian",
        harakatStage: 0,
        harakatMode: "full",
        forceKind: "arabic_choice",
        index: i,
      });
      const distractors = (ex.options ?? []).filter((o) => !o.isCorrect);
      expect(distractors).toHaveLength(3);
      for (const d of distractors) {
        const len = (d.arabicPlain ?? "").replace(/\s+/g, "").length;
        expect(len).toBeGreaterThanOrEqual(4);
        expect(len).toBeLessThanOrEqual(10);
      }
    }
  });
});

describe("cloze option non-spoiling & context masking", () => {
  it("strips English translation spoilers from generated cloze options", () => {
    const target = makeLexeme("coffee", "coffee", "قهوة", {
      arabicVoweled: "قَهْوَة",
      translit: ["9ahwa"],
      exampleAr: "نْحَبّ قَهْوَة سْخُونَة",
      examplePlain: "نحب قهوة سخونة",
      exampleTr: "n7ebb 9ahwa skhouna",
      exampleEn: "I like hot coffee",
    });
    const pool = [
      target,
      makeLexeme("tea", "tea", "أتاي", { translit: ["atay"] }),
      makeLexeme("water", "water", "ماء", { translit: ["ma"] }),
      makeLexeme("bread", "bread", "خبز", { translit: ["khobz"] }),
    ];

    const ex = buildLexemeExercise({
      item: target,
      pool,
      dialectId: "algerian",
      harakatStage: 0,
      harakatMode: "full",
      forceKind: "cloze",
      index: 0,
    });

    expect(ex.kind).toBe("cloze");
    expect(ex.promptEn).toBe("I like hot coffee");
    for (const opt of ex.options ?? []) {
      expect(opt.label).toBe("");
      expect(opt.arabic).toBeTruthy();
      expect(opt.sublabel).toBeTruthy();
    }

    const displayNoTr = buildClozeOptionDisplay({
      option: ex.options![0]!,
      showTranslit: false,
    });
    expect(displayNoTr.sublabel).toBeNull();
    expect(displayNoTr.primaryText).toBe(ex.options![0]!.arabic);
  });

  it("masks exact blanked gloss inside cloze English hint", () => {
    expect(maskClozeEnglishHint("I like hot coffee", "coffee")).toBe("I like hot ___");
    expect(maskClozeEnglishHint("She went to the market", "souk")).toBe(
      "She went to the market"
    );
  });
});

describe("transliteration fading & daily session budget helpers", () => {
  it("fades transliteration at Stage 3+, harakatStage >= 1, or plain mode", () => {
    expect(shouldFadeTranslit({ stageNumber: 1, harakatStage: 0, mode: "full" })).toBe(false);
    expect(shouldFadeTranslit({ stageNumber: 2, harakatStage: 0, mode: "adaptive" })).toBe(false);
    expect(shouldFadeTranslit({ stageNumber: 3, harakatStage: 0, mode: "adaptive" })).toBe(true);
    expect(shouldFadeTranslit({ stageNumber: 1, harakatStage: 1, mode: "adaptive" })).toBe(true);
    expect(shouldFadeTranslit({ stageNumber: 1, harakatStage: 0, mode: "plain" })).toBe(true);
  });

  it("computes daily new-card cap and review-first ratio safely", () => {
    const fresh = computeDailySessionBudget({
      dailyGoalCards: 40,
      todayReviewsCount: 0,
      todayNewCount: 0,
      dueReviewCount: 0,
    });
    expect(fresh.maxNewPerDay).toBe(16);
    expect(fresh.remainingNewBudget).toBe(16);
    expect(fresh.newCapReached).toBe(false);
    expect(fresh.recommendReviewFirst).toBe(false);

    const capped = computeDailySessionBudget({
      dailyGoalCards: 40,
      todayReviewsCount: 25,
      todayNewCount: 20,
      dueReviewCount: 15,
    });
    expect(capped.remainingNewBudget).toBe(0);
    expect(capped.newCapReached).toBe(true);
    expect(capped.recommendReviewFirst).toBe(true);
    expect(capped.reviewFirstRatio).toBe(0.75);
    expect(capped.remainingGoalBudget).toBe(15);
  });
});

describe("dialogue preview, typed verb drills & grading improvements", () => {
  it("extracts compact key words for pre-dialogue preview cards", () => {
    const preview = extractDialoguePreviewWords([
      { speaker: "npc", ar: "وَاش رَاك خُويَا؟", tr: "wach rak khouya?", en: "How are you brother?" },
      {
        speaker: "user",
        ar: "رَانِي مْلِيح",
        tr: "rani mli7",
        en: "I'm good",
        choices: [
          { ar: "رَانِي مْلِيح", tr: "rani mli7", en: "I'm good", isBest: true },
          { ar: "لَالَا", tr: "lala", en: "No", isBest: false },
        ],
      },
    ]);
    expect(preview.length).toBeGreaterThanOrEqual(2);
    expect(preview[0]!.en).toBe("How are you brother?");

    const sprint = buildDialogueSprintExercise({
      scenario: {
        id: "sc-1",
        dialectId: "algerian",
        unitId: "algerian-u01",
        title: "At the café",
        setting: "Algiers",
        turns: [
          {
            id: "t1",
            speaker: "npc",
            speakerName: "Waiter",
            ar: "وَاش تَحَبّ؟",
            plain: "واش تحب",
            tr: "wach t7ebb?",
            en: "What would you like?",
          },
          {
            id: "t2",
            speaker: "user",
            speakerName: "You",
            ar: "قَهْوَة مَنْ فَضْلَك",
            plain: "قهوة من فضلك",
            tr: "9ahwa men fadlek",
            en: "Coffee please",
            choices: [
              {
                id: "c1",
                ar: "قَهْوَة مَنْ فَضْلَك",
                plain: "قهوة من فضلك",
                tr: "9ahwa men fadlek",
                en: "Coffee please",
                isBest: true,
                feedback: "Natural!",
              },
              {
                id: "c2",
                ar: "لَالَا",
                plain: "لالا",
                tr: "lala",
                en: "No",
                isBest: false,
                feedback: "Not a drink order.",
              },
            ],
          },
        ],
      },
      dialectId: "algerian",
      index: 0,
    });
    expect(sprint?.dialoguePreviewVocab?.length).toBeGreaterThanOrEqual(2);
  });

  it("supports typed verb_drill grading at Stage 3+", () => {
    const verb: VerbRow = {
      id: "v-see",
      dialectId: "algerian",
      unitId: "algerian-u03",
      lexemeId: null,
      lemmaAr: "شَاف",
      lemmaPlain: "شاف",
      root: "ش-و-ف",
      meaningEn: "to see",
      meaningDe: "sehen",
      verbClass: "hollow",
      conjugations: {
        present: {
          ana: { ar: "نْشُوف", plain: "نشوف", tr: "nchouf" },
          enta: { ar: "تْشُوف", plain: "تشوف", tr: "tchouf" },
        },
        past: {
          ana: { ar: "شُفْت", plain: "شفت", tr: "chouft" },
        },
      },
      notes: null,
    };

    const typedEx = buildVerbDrillExercise({
      verb,
      allVerbs: [verb],
      dialectId: "algerian",
      index: 0,
      harakatMode: "full",
      preferTyped: true,
    });
    expect(typedEx?.options).toBeUndefined();
    expect(typedEx?.promptBadge).toContain("Type Verb");

    const ok = gradeDeterministicAnswer({
      dialectId: "algerian",
      exerciseKind: "verb_drill",
      userInput: "nchouf",
      expectedArabic: typedEx!.expectedArabic,
      expectedTranslit: typedEx!.expectedTranslit,
    });
    expect(ok.wasCorrect).toBe(true);
  });

  it("explains reversed order and hollow root shifts on morphology misses", () => {
    const reversed = gradeDeterministicAnswer({
      dialectId: "algerian",
      exerciseKind: "morphology_snap",
      userInput: "يَف|شَا",
      expectedArabic: "شَايَف",
      expectedTranslit: ["chayef"],
      expectedTileOrder: ["شَا", "يَف"],
    });
    expect(reversed.wasCorrect).toBe(false);
    expect(reversed.diagnosis?.title).toBe("Reversed order");

    const hollow = gradeDeterministicAnswer({
      dialectId: "algerian",
      exerciseKind: "morphology_snap",
      userInput: "شَا|وُف",
      expectedArabic: "شَايَف",
      expectedTranslit: ["chayef"],
      expectedTileOrder: ["شَا", "يَف"],
      morphExplanation: "Hollow verb شَاف swaps و for ي in the active participle.",
    });
    expect(hollow.wasCorrect).toBe(false);
    expect(hollow.diagnosis?.title).toBe("Hollow root vowel shift");
    expect(hollow.diagnosis?.explanation).toContain("swaps و for ي");
  });

  it("accepts minor particle/article variants in non-BYOK free_translate", () => {
    const res = gradeFreeTranslateVariants({
      dialectId: "algerian",
      userInput: "ya rani fi el bayt!",
      expectedArabic: "رَانِي فِي الْبَيْت",
      expectedTranslit: ["rani f elbayt"],
    });
    expect(res.complete).toBe(true);
  });
});
