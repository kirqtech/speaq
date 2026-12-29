import { describe, expect, it } from "vitest";
import {
  ARABIC_SCRIPT_PACK,
  CYRILLIC_SCRIPT_PACK,
  createEmptyStorage,
  generateScriptDrills,
  getDecodeWordsForTrack,
  getEntriesByFamily,
  getFormExplorerEntries,
  getScriptMasterySummary,
  getScriptProgress,
  getScriptTrainerPack,
  getScriptTrainerPackForTrack,
  markEntrySeen,
  markWordDecoded,
  parseScriptTrainerStorage,
  recordDrillResult,
  resetScriptProgress,
  setLastStage,
  toggleEntrySeen,
} from "../src/lib/script-trainer";

const EXPECTED_ARABIC_28 = Array.from("ابتثجحخدذرزسشصضطظعغفقكلمنهوي");
const EXPECTED_ARABIC_NON_CONNECTORS = Array.from("ادذرزو");
const EXPECTED_ARABIC_SUN_14 = Array.from("تثدذرزسشصضطظلن");
const EXPECTED_BG_30 = Array.from("АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЬЮЯ");

describe("Script trainer registry", () => {
  it("resolves Arabic and Cyrillic packs and returns null for Latin tracks", () => {
    expect(getScriptTrainerPack("arabic")).toBe(ARABIC_SCRIPT_PACK);
    expect(getScriptTrainerPack("cyrillic")).toBe(CYRILLIC_SCRIPT_PACK);
    expect(getScriptTrainerPack("unknown")).toBeNull();

    expect(getScriptTrainerPackForTrack("algerian")?.key).toBe("arabic");
    expect(getScriptTrainerPackForTrack("shami")?.key).toBe("arabic");
    expect(getScriptTrainerPackForTrack("bulgarian")?.key).toBe("cyrillic");
    expect(getScriptTrainerPackForTrack("german")).toBeNull();
    expect(getScriptTrainerPackForTrack("lithuanian")).toBeNull();
    expect(getScriptTrainerPackForTrack("future-lang", "latin")).toBeNull();
    expect(getScriptTrainerPackForTrack("future-lang", "arabic")?.key).toBe("arabic");
  });
});

describe("Arabic data pack completeness (28/28)", () => {
  it("includes all 28 Arabic letters with 4 positional forms each", () => {
    const letters = ARABIC_SCRIPT_PACK.entries.filter((e) => e.kind === "letter");
    expect(letters).toHaveLength(28);
    expect(new Set(letters.map((l) => l.alphabetLetter))).toEqual(new Set(EXPECTED_ARABIC_28));

    for (const letter of letters) {
      expect(letter.forms, `${letter.id} forms`).toBeDefined();
      expect(letter.forms!.isolated.trim().length, `${letter.id} isolated`).toBeGreaterThan(0);
      expect(letter.forms!.initial.trim().length, `${letter.id} initial`).toBeGreaterThan(0);
      expect(letter.forms!.medial.trim().length, `${letter.id} medial`).toBeGreaterThan(0);
      expect(letter.forms!.final.trim().length, `${letter.id} final`).toBeGreaterThan(0);
      expect(letter.ttsText?.trim().length, `${letter.id} ttsText`).toBeGreaterThan(0);
    }
  });

  it("marks exactly the 6 non-connectors and all 14 sun letters", () => {
    const letters = ARABIC_SCRIPT_PACK.entries.filter((e) => e.kind === "letter");
    const nonConns = letters.filter((l) => l.isNonConnector).map((l) => l.alphabetLetter);
    expect(new Set(nonConns)).toEqual(new Set(EXPECTED_ARABIC_NON_CONNECTORS));
    expect(nonConns).toHaveLength(6);

    const sun = letters.filter((l) => l.isSunLetter).map((l) => l.alphabetLetter);
    expect(new Set(sun)).toEqual(new Set(EXPECTED_ARABIC_SUN_14));
    expect(sun).toHaveLength(14);
  });

  it("covers harakat, marks, special glyphs, and Darja/Shami decode words", () => {
    const allGlyphs = ARABIC_SCRIPT_PACK.entries.map((e) => e.glyph).join(" ");
    for (const token of ["ة", "ى", "لا", "ء", "أ", "إ", "ؤ", "ئ", "آ", "بَ", "بِ", "بُ", "بْ", "بّ", "بً"]) {
      expect(allGlyphs, `Missing Arabic special/mark ${token}`).toContain(token);
    }

    const dzWords = getDecodeWordsForTrack(ARABIC_SCRIPT_PACK, "algerian");
    const shWords = getDecodeWordsForTrack(ARABIC_SCRIPT_PACK, "shami");
    expect(dzWords.length).toBeGreaterThanOrEqual(5);
    expect(shWords.length).toBeGreaterThanOrEqual(5);
    for (const w of [...dzWords, ...shWords]) {
      expect(w.word.trim().length).toBeGreaterThan(0);
      expect(w.translit.trim().length).toBeGreaterThan(0);
      expect(w.meaningEn.trim().length).toBeGreaterThan(0);
      expect(w.breakdown.trim().length).toBeGreaterThan(0);
      expect(w.ttsText.trim().length).toBeGreaterThan(0);
    }
  });
});

describe("Bulgarian Cyrillic data pack completeness (30/30)", () => {
  it("includes all 30 Bulgarian Cyrillic letters and 6 false friends", () => {
    const letters = CYRILLIC_SCRIPT_PACK.entries.filter((e) => e.kind === "letter");
    expect(letters).toHaveLength(30);
    expect(new Set(letters.map((l) => l.alphabetLetter))).toEqual(new Set(EXPECTED_BG_30));

    const falseFriends = letters.filter((l) => l.isFalseFriend).map((l) => l.alphabetLetter);
    expect(new Set(falseFriends)).toEqual(new Set(["В", "Н", "Р", "С", "У", "Х"]));

    const withVariants = letters.filter((l) => Boolean(l.variant));
    expect(withVariants.length).toBeGreaterThanOrEqual(6);

    const bgWords = getDecodeWordsForTrack(CYRILLIC_SCRIPT_PACK, "bulgarian");
    expect(bgWords.length).toBeGreaterThanOrEqual(5);
  });
});

describe("Script trainer engine", () => {
  it("generates deterministic, duplicate-free, valid drills for both packs", () => {
    for (const pack of [ARABIC_SCRIPT_PACK, CYRILLIC_SCRIPT_PACK]) {
      const a = generateScriptDrills(pack, { count: 8, seed: 123, trackId: pack.defaultTrackId });
      const b = generateScriptDrills(pack, { count: 8, seed: 123, trackId: pack.defaultTrackId });
      expect(a).toEqual(b);
      expect(a.length).toBe(8);

      for (const q of a) {
        expect(q.options.length).toBe(4);
        expect(q.answerIndex).toBeGreaterThanOrEqual(0);
        expect(q.answerIndex).toBeLessThan(q.options.length);
        const normalized = q.options.map((o) => o.trim().toLowerCase());
        expect(normalized.every((o) => o.length > 0)).toBe(true);
        expect(new Set(normalized).size, `Duplicate options in ${q.id}`).toBe(4);
        expect(q.explanation.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("prioritizes focusEntryIds when building a retry queue", () => {
    const focus = ["ar-ha7", "ar-ayn", "ar-qaf"];
    const questions = generateScriptDrills(ARABIC_SCRIPT_PACK, {
      count: 3,
      seed: 7,
      focusEntryIds: focus,
    });
    expect(questions.map((q) => q.entryId).sort()).toEqual([...focus].sort());
  });

  it("filters family entries and form explorer entries cleanly", () => {
    const boats = getEntriesByFamily(ARABIC_SCRIPT_PACK, "ar-boats");
    expect(boats).toHaveLength(5);

    const arForms = getFormExplorerEntries(ARABIC_SCRIPT_PACK);
    expect(arForms.length).toBeGreaterThanOrEqual(28);

    const bgForms = getFormExplorerEntries(CYRILLIC_SCRIPT_PACK);
    expect(bgForms.length).toBeGreaterThanOrEqual(6);
  });
});

describe("Versioned localStorage persistence helpers", () => {
  it("guards against corrupt JSON and wrong schema versions", () => {
    expect(parseScriptTrainerStorage(null)).toEqual(createEmptyStorage());
    expect(parseScriptTrainerStorage("")).toEqual(createEmptyStorage());
    expect(parseScriptTrainerStorage("{bad json")).toEqual(createEmptyStorage());
    expect(parseScriptTrainerStorage(JSON.stringify({ version: 99, scripts: {} }))).toEqual(
      createEmptyStorage()
    );
  });

  it("tracks seen, drill attempts, missed queue, decoded words, stage, and reset", () => {
    let store = createEmptyStorage();
    store = markEntrySeen(store, "arabic", "ar-ba");
    store = markEntrySeen(store, "arabic", "ar-ba"); // idempotent
    expect(getScriptProgress(store, "arabic").seenEntryIds).toEqual(["ar-ba"]);

    store = toggleEntrySeen(store, "arabic", "ar-ba");
    expect(getScriptProgress(store, "arabic").seenEntryIds).toEqual([]);

    store = recordDrillResult(store, "arabic", "ar-ayn", false);
    store = recordDrillResult(store, "arabic", "ar-qaf", true);
    let prog = getScriptProgress(store, "arabic");
    expect(prog.drillAttempts).toBe(2);
    expect(prog.drillCorrect).toBe(1);
    expect(prog.missedEntryIds).toEqual(["ar-ayn"]);
    expect(prog.masteredEntryIds).toEqual(["ar-qaf"]);

    // Answering correctly removes it from missed queue
    store = recordDrillResult(store, "arabic", "ar-ayn", true);
    prog = getScriptProgress(store, "arabic");
    expect(prog.missedEntryIds).toEqual([]);
    expect(prog.masteredEntryIds).toContain("ar-ayn");

    store = markWordDecoded(store, "arabic", "ar-dec-dz-qelb");
    store = setLastStage(store, "arabic", "decode");
    const roundTripped = parseScriptTrainerStorage(JSON.stringify(store));
    const summary = getScriptMasterySummary(
      ARABIC_SCRIPT_PACK,
      getScriptProgress(roundTripped, "arabic"),
      "algerian"
    );
    expect(summary.decodedCount).toBe(1);
    expect(summary.accuracyPct).toBe(67);
    expect(getScriptProgress(roundTripped, "arabic").lastStage).toBe("decode");

    store = resetScriptProgress(store, "arabic");
    expect(getScriptProgress(store, "arabic").drillAttempts).toBe(0);
  });
});
