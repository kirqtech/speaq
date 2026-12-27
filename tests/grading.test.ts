import { describe, expect, it } from "vitest";
import {
  gradeDeterministicAnswer,
  isDeterministicExerciseKind,
} from "../src/lib/engine/grading";

describe("isDeterministicExerciseKind", () => {
  it("treats choice, tile, and deterministic typing kinds as optimistic client-side", () => {
    expect(isDeterministicExerciseKind("meaning_choice")).toBe(true);
    expect(isDeterministicExerciseKind("arabic_choice")).toBe(true);
    expect(isDeterministicExerciseKind("cloze")).toBe(true);
    expect(isDeterministicExerciseKind("verb_drill")).toBe(true);
    expect(isDeterministicExerciseKind("contrast_pick")).toBe(true);
    expect(isDeterministicExerciseKind("audio_first_pick")).toBe(true);
    expect(isDeterministicExerciseKind("minimal_pair_snipe")).toBe(true);
    expect(isDeterministicExerciseKind("dialogue_sprint")).toBe(true);
    expect(isDeterministicExerciseKind("register_swap")).toBe(true);
    expect(isDeterministicExerciseKind("tile_build")).toBe(true);
    expect(isDeterministicExerciseKind("morphology_snap")).toBe(true);
    expect(isDeterministicExerciseKind("clitic_surgery")).toBe(true);
    expect(isDeterministicExerciseKind("type_arabizi")).toBe(true);
    expect(isDeterministicExerciseKind("type_arabic")).toBe(true);
    expect(isDeterministicExerciseKind("type_target")).toBe(true);
    expect(isDeterministicExerciseKind("dictation_arabizi")).toBe(true);
    expect(isDeterministicExerciseKind("dictation")).toBe(true);
  });

  it("defers free_translate and allowAiJudge overrides to the server", () => {
    expect(isDeterministicExerciseKind("free_translate")).toBe(false);
    expect(isDeterministicExerciseKind("type_arabizi", true)).toBe(false);
    expect(isDeterministicExerciseKind("meaning_choice", true)).toBe(false);
  });
});

describe("gradeDeterministicAnswer", () => {
  it("grades teach_card as correct", () => {
    const res = gradeDeterministicAnswer({
      dialectId: "shami",
      exerciseKind: "teach_card",
      userInput: "learned",
      expectedArabic: "مَرْحَبَا",
      expectedTranslit: ["marhaba"],
    });
    expect(res.wasCorrect).toBe(true);
    expect(res.verdict).toBe("correct");
    expect(res.diagnosis).toBeNull();
  });

  it("grades MCQ choice kinds and preserves trap reasons and error titles", () => {
    const ok = gradeDeterministicAnswer({
      dialectId: "shami",
      exerciseKind: "meaning_choice",
      userInput: "hello",
      selectedOptionCorrect: true,
      expectedArabic: "مَرْحَبَا",
      expectedTranslit: ["marhaba"],
    });
    expect(ok.wasCorrect).toBe(true);
    expect(ok.diagnosis).toBeNull();

    const wrong = gradeDeterministicAnswer({
      dialectId: "shami",
      exerciseKind: "minimal_pair_snipe",
      userInput: "حَار",
      selectedOptionCorrect: false,
      selectedTrapReason: "Listen for the deeper throat consonant.",
      errorTagTarget: "guttural_mix",
      expectedArabic: "هَار",
      expectedTranslit: ["har"],
    });
    expect(wrong.wasCorrect).toBe(false);
    expect(wrong.verdict).toBe("wrong");
    expect(wrong.diagnosis).toEqual({
      tag: "guttural_mix",
      title: "Minimal pair mixup",
      explanation: "Listen for the deeper throat consonant.",
    });
  });

  it("grades tile_build using normalized script comparison", () => {
    const ok = gradeDeterministicAnswer({
      dialectId: "shami",
      exerciseKind: "tile_build",
      userInput: "كيف حالك",
      expectedArabic: "كِيف حَالَك؟",
      expectedTranslit: ["kif halak"],
    });
    expect(ok.wasCorrect).toBe(true);
    expect(ok.scriptMode).toBe("tiles");

    const bad = gradeDeterministicAnswer({
      dialectId: "shami",
      exerciseKind: "tile_build",
      userInput: "حالك كيف",
      expectedArabic: "كِيف حَالَك",
      expectedTranslit: ["kif halak"],
    });
    expect(bad.wasCorrect).toBe(false);
    expect(bad.diagnosis).not.toBeNull();
  });

  it("grades morphology_snap and clitic_surgery by exact pipe-delimited order", () => {
    const ok = gradeDeterministicAnswer({
      dialectId: "algerian",
      exerciseKind: "clitic_surgery",
      userInput: "ما|فهم|ت|ش",
      expectedArabic: "مَافْهَمْتْش",
      expectedTranslit: ["mafhemtch"],
      expectedTileOrder: ["ما", "فهم", "ت", "ش"],
      errorTagTarget: "negation_sh_drop",
    });
    expect(ok.wasCorrect).toBe(true);
    expect(ok.scriptMode).toBe("tiles");

    const bad = gradeDeterministicAnswer({
      dialectId: "algerian",
      exerciseKind: "clitic_surgery",
      userInput: "ما|فهم|ت",
      expectedArabic: "مَافْهَمْتْش",
      expectedTranslit: ["mafhemtch"],
      expectedTileOrder: ["ما", "فهم", "ت", "ش"],
      errorTagTarget: "negation_sh_drop",
    });
    expect(bad.wasCorrect).toBe(false);
    expect(bad.diagnosis?.tag).toBeTruthy();
  });

  it("grades type_arabizi and type_arabic for Shami", () => {
    const arabiziOk = gradeDeterministicAnswer({
      dialectId: "shami",
      exerciseKind: "type_arabizi",
      userInput: "7abibi",
      expectedArabic: "حَبِيبِي",
      expectedTranslit: ["7abibi", "habibi"],
    });
    expect(arabiziOk.wasCorrect).toBe(true);
    expect(arabiziOk.scriptMode).toBe("latin");

    const arabicOk = gradeDeterministicAnswer({
      dialectId: "shami",
      exerciseKind: "type_arabic",
      userInput: "حبيبي",
      expectedArabic: "حَبِيبِي",
      expectedTranslit: ["7abibi"],
    });
    expect(arabicOk.wasCorrect).toBe(true);
    expect(arabicOk.scriptMode).toBe("arabic");
  });

  it("grades type_target for LTR starter pack (German)", () => {
    const ok = gradeDeterministicAnswer({
      dialectId: "german",
      exerciseKind: "type_target",
      userInput: "guten morgen",
      expectedArabic: "Guten Morgen",
      expectedTranslit: ["Guten Morgen"],
    });
    expect(ok.wasCorrect).toBe(true);

    const wrong = gradeDeterministicAnswer({
      dialectId: "german",
      exerciseKind: "type_target",
      userInput: "gute nacht",
      expectedArabic: "Guten Morgen",
      expectedTranslit: ["Guten Morgen"],
    });
    expect(wrong.wasCorrect).toBe(false);
    expect(wrong.diagnosis).not.toBeNull();
  });
});
