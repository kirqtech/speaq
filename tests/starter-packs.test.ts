import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { GERMAN_LEXEMES } from "../src/data/german/lexemes";
import { BULGARIAN_LEXEMES } from "../src/data/bulgarian/lexemes";
import { LITHUANIAN_LEXEMES } from "../src/data/lithuanian/lexemes";
import { UNIT00_PREVIEW_DATA } from "../src/data/unit00-preview";
import { getScriptBootcamp, getScriptBootcampForTrack } from "../src/data/script-bootcamps";
import { isExerciseKindSupported } from "../src/lib/engine/exercise-generator";
import { bulgarianPack, stripBulgarianStress, transliterateBulgarian } from "../src/lib/languages/bulgarian";
import { germanPack, matchGermanInput } from "../src/lib/languages/german";
import { lithuanianPack, matchLithuanianInput } from "../src/lib/languages/lithuanian";
import {
  getPack,
  getTrackMeta,
  LANGUAGE_PACKS,
  listLanguages,
  listTracks,
  REGISTERED_TRACK_IDS,
} from "../src/lib/languages/registry";

describe("Starter packs registry & prefixes", () => {
  it("registers all 4 languages and 5 tracks with unique ID prefixes", () => {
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
    expect(listTracks()).toHaveLength(5);

    const prefixes = listTracks().map((t) => t.idPrefix);
    expect(new Set(prefixes).size).toBe(5);
    expect(prefixes).toEqual(["sh-", "dz-", "de-", "bg-", "lt-"]);

    expect(getPack("german")).toBe(germanPack);
    expect(getPack("bulgarian")).toBe(bulgarianPack);
    expect(getPack("lithuanian")).toBe(lithuanianPack);
  });

  it("exposes verified WCAG theme tokens and TTS voices for DE/BG/LT", () => {
    const de = getTrackMeta("german");
    expect(de.tts.geminiVoice).toBe("Charon");
    expect(de.tts.htmlLang).toBe("de-DE");
    expect(de.theme.accent).toBe("#cfae62");
    expect(de.theme.accentStrong).toBe("#e6cc8c");
    expect(de.theme.note).toBe("#ca5f57");
    expect(de.theme.voice).toBe("#8aa3ba");
    expect(de.theme.bg).toBe("#090807");
    expect(de.theme.panel).toBe("#161412");

    const bg = getTrackMeta("bulgarian");
    expect(bg.tts.geminiVoice).toBe("Aoede");
    expect(bg.tts.htmlLang).toBe("bg-BG");
    expect(bg.theme.accent).toBe("#5ca37e");
    expect(bg.theme.accentStrong).toBe("#8ec7a8");
    expect(bg.theme.note).toBe("#cb5f64");
    expect(bg.theme.voice).toBe("#b8c2c7");
    expect(bg.theme.bg).toBe("#070908");
    expect(bg.theme.panel).toBe("#111613");
    expect(bulgarianPack.features.hasTranslitMode).toBe(true);
    expect(bulgarianPack.features.hasDisplayFading).toBe(false);
    expect(bulgarianPack.features.nativeScriptLabel).toBe("Cyrillic");
    expect(bulgarianPack.features.translitLabel).toBe("Latin");

    const lt = getTrackMeta("lithuanian");
    expect(lt.tts.geminiVoice).toBe("Leda");
    expect(lt.tts.htmlLang).toBe("lt-LT");
    expect(lt.theme.accent).toBe("#d89c46");
    expect(lt.theme.accentStrong).toBe("#ecc07a");
    expect(lt.theme.note).toBe("#c86258");
    expect(lt.theme.voice).toBe("#3e9a6b");
    expect(lt.theme.bg).toBe("#090806");
    expect(lt.theme.panel).toBe("#121512");
    expect(lithuanianPack.features.hasTranslitMode).toBe(false);
    expect(lithuanianPack.features.hasDisplayFading).toBe(false);
    expect(lithuanianPack.features.nativeScriptLabel).toBe("Lithuanian");
  });

  it("gates Arabic-only exercise kinds off for DE/BG/LT while keeping verb_drill", () => {
    for (const trackId of ["german", "bulgarian", "lithuanian"] as const) {
      expect(isExerciseKindSupported(trackId, "minimal_pair_snipe")).toBe(false);
      expect(isExerciseKindSupported(trackId, "clitic_surgery")).toBe(false);
      expect(isExerciseKindSupported(trackId, "morphology_snap")).toBe(false);
      expect(isExerciseKindSupported(trackId, "type_arabizi")).toBe(false);
      expect(isExerciseKindSupported(trackId, "contrast_pick")).toBe(false);
      expect(isExerciseKindSupported(trackId, "register_swap")).toBe(false);
      expect(isExerciseKindSupported(trackId, "verb_drill")).toBe(true);
      expect(isExerciseKindSupported(trackId, "meaning_choice")).toBe(true);
    }
  });
});

describe("German matcher", () => {
  it("matches exact text case-insensitively and ignores punctuation/apostrophes", () => {
    expect(matchGermanInput("Wie geht's?", "wie gehts")).toEqual({ complete: true });
    expect(matchGermanInput("Tschüss", "tschüss")).toEqual({ complete: true });
    expect(matchGermanInput("Alles klar", "alles klar")).toEqual({ complete: true });
    expect(matchGermanInput("Tschüss", "hallo")).toEqual({ complete: false });
  });

  it("accepts ß/ss and ä/ö/ü ASCII fallbacks with a calm softNote", () => {
    const ssFallback = matchGermanInput("Straße", "strasse");
    expect(ssFallback.complete).toBe(true);
    expect(ssFallback.softNote).toContain("ß");

    const ueFallback = matchGermanInput("Tschüss", "tschuess");
    expect(ueFallback.complete).toBe(true);
    expect(ueFallback.softNote).toContain("ü");

    const oeFallback = matchGermanInput("Bitte schön", "bitte schoen");
    expect(oeFallback.complete).toBe(true);
    expect(oeFallback.softNote).toContain("ö");

    const aeFallback = matchGermanInput("Später", "spaeter");
    expect(aeFallback.complete).toBe(true);
    expect(aeFallback.softNote).toContain("ä");
  });
});

describe("Bulgarian matcher & 2009 transliteration", () => {
  it("strips combining acute stress marks while preserving NFC Cyrillic", () => {
    expect(stripBulgarianStress("Здраве\u0301й")).toBe("Здравей");
    const res = bulgarianPack.matcher.gradeTextInput({
      trackId: "bulgarian",
      expectedTarget: "Здравей",
      expectedTranslit: ["zdravey"],
      userInput: "здраве\u0301й",
    });
    expect(res.complete).toBe(true);
  });

  it("implements the official 2009 Bulgarian streamlined transliteration", () => {
    expect(transliterateBulgarian("шщчжцюяъь")).toBe("shshtchzhtsyuyaay");
    expect(transliterateBulgarian("Всъщност")).toBe("vsashtnost");
    expect(transliterateBulgarian("Довиждане")).toBe("dovizhdane");
    expect(transliterateBulgarian("Благодаря")).toBe("blagodarya");
    expect(transliterateBulgarian("Добре съм")).toBe("dobre sam");
  });

  it("accepts common learner Latin variants (ъ: a/u, й: y/i, щ: sht/shch, ж: zh/j)", () => {
    const aExact = bulgarianPack.matcher.gradeTextInput({
      trackId: "bulgarian",
      expectedTarget: "Добре съм",
      expectedTranslit: ["dobre sam"],
      userInput: "dobre sam",
    });
    expect(aExact.complete).toBe(true);
    expect(aExact.softNote).toBeUndefined();

    const uVariant = bulgarianPack.matcher.gradeTextInput({
      trackId: "bulgarian",
      expectedTarget: "Добре съм",
      expectedTranslit: ["dobre sam"],
      userInput: "dobre sum",
    });
    expect(uVariant.complete).toBe(true);
    expect(uVariant.softNote).toContain("dobre sam");

    const iVariant = bulgarianPack.matcher.gradeTextInput({
      trackId: "bulgarian",
      expectedTarget: "Здравей",
      expectedTranslit: ["zdravey"],
      userInput: "zdravei",
    });
    expect(iVariant.complete).toBe(true);

    const shchVariant = bulgarianPack.matcher.gradeTextInput({
      trackId: "bulgarian",
      expectedTarget: "Всъщност",
      expectedTranslit: ["vsashtnost"],
      userInput: "vsushtnost",
    });
    expect(shchVariant.complete).toBe(true);

    const shchVariant2 = bulgarianPack.matcher.gradeTextInput({
      trackId: "bulgarian",
      expectedTarget: "Всъщност",
      expectedTranslit: ["vsashtnost"],
      userInput: "vsashchnost",
    });
    expect(shchVariant2.complete).toBe(true);

    const jVariant = bulgarianPack.matcher.gradeTextInput({
      trackId: "bulgarian",
      expectedTarget: "Довиждане",
      expectedTranslit: ["dovizhdane"],
      userInput: "dovijdane",
    });
    expect(jVariant.complete).toBe(true);
    expect(jVariant.softNote).toContain("dovizhdane");

    const breveVariant = bulgarianPack.matcher.gradeTextInput({
      trackId: "bulgarian",
      expectedTarget: "Добре съм",
      expectedTranslit: ["dobre sam"],
      userInput: "dobre săm",
    });
    expect(breveVariant.complete).toBe(true);
    expect(breveVariant.softNote).toContain("dobre sam");
  });

  it("rejects unrelated vowel/consonant collisions in Bulgarian transliteration", () => {
    expect(
      bulgarianPack.matcher.gradeTextInput({
        trackId: "bulgarian",
        expectedTarget: "бут",
        expectedTranslit: ["but"],
        userInput: "bat",
      }).complete
    ).toBe(false);

    expect(
      bulgarianPack.matcher.gradeTextInput({
        trackId: "bulgarian",
        expectedTarget: "дума",
        expectedTranslit: ["duma"],
        userInput: "dama",
      }).complete
    ).toBe(false);

    expect(
      bulgarianPack.matcher.gradeTextInput({
        trackId: "bulgarian",
        expectedTarget: "драго",
        expectedTranslit: ["drago"],
        userInput: "drugo",
      }).complete
    ).toBe(false);
  });
});

describe("Optional non-Latin script bootcamps", () => {
  it("provides bootcamps for Arabic and Cyrillic tracks and returns null for Latin tracks", () => {
    expect(getScriptBootcampForTrack("shami")?.key).toBe("arabic");
    expect(getScriptBootcampForTrack("algerian")?.key).toBe("arabic");
    expect(getScriptBootcampForTrack("bulgarian")?.key).toBe("cyrillic");
    expect(getScriptBootcampForTrack("german")).toBeNull();
    expect(getScriptBootcampForTrack("lithuanian")).toBeNull();
    expect(getScriptBootcampForTrack("future-lang", "latin")).toBeNull();
    expect(getScriptBootcampForTrack("future-lang", "arabic")?.key).toBe("arabic");
  });

  it("covers all 30/30 Bulgarian Cyrillic letters including И and uses canonical 2009 transliteration", () => {
    const bg = getScriptBootcamp("cyrillic");
    expect(bg).not.toBeNull();
    expect(bg?.translitLabel).toBe("Translit");

    const allCards = bg!.modules.flatMap((m) => m.cards);
    const letterGlyphs = new Set(
      allCards
        .filter((c) => /^[А-Я] [а-я]$/.test(c.glyph))
        .map((c) => c.glyph[0])
    );

    const expectedBulgarianAlphabet = Array.from("АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЬЮЯ");
    expect(expectedBulgarianAlphabet).toHaveLength(30);
    for (const letter of expectedBulgarianAlphabet) {
      expect(letterGlyphs.has(letter), `Missing Bulgarian letter ${letter}`).toBe(true);
    }
    expect(letterGlyphs.size).toBe(30);

    const serialized = JSON.stringify(bg);
    expect(serialized).not.toContain("shufyor");
    const shaCard = allCards.find((c) => c.id === "bg-sh");
    expect(shaCard?.exampleTr).toBe("shofyor");
  });

  it("covers Arabic core letters, 14 sun + 14 moon letters, and special glyph notes", () => {
    const ar = getScriptBootcamp("arabic");
    expect(ar).not.toBeNull();
    expect(ar?.translitLabel).toBe("Arabizi");

    const allCards = ar!.modules.flatMap((m) => m.cards);
    const sunGlyphs = allCards
      .filter((c) => c.isSunLetter)
      .flatMap((c) => c.glyph.trim().split(/\s+/));
    expect(sunGlyphs).toHaveLength(14);

    const moonCard = allCards.find((c) => c.id === "ar-moon-contrast");
    expect(moonCard).toBeDefined();
    expect(moonCard!.glyph.trim().split(/\s+/)).toHaveLength(14);

    const allGlyphText = allCards.map((c) => c.glyph).join(" ");
    for (const special of ["ة", "ى", "لا", "ء", "أ", "إ", "آ", "ً"]) {
      expect(allGlyphText, `Missing Arabic special glyph note for ${special}`).toContain(special);
    }

    const zayCard = allCards.find((c) => c.id === "ar-nc-zay");
    expect(zayCard?.exampleEn).toMatch(/Darja/i);
  });

  it("has zero empty transliterations/glosses or blank ttsText across all bootcamps", () => {
    for (const key of ["arabic", "cyrillic"] as const) {
      const bootcamp = getScriptBootcamp(key);
      expect(bootcamp).not.toBeNull();

      for (const mod of bootcamp!.modules) {
        for (const card of mod.cards) {
          expect(card.name.trim().length, `${card.id} name`).toBeGreaterThan(0);
          expect(card.sound.trim().length, `${card.id} sound`).toBeGreaterThan(0);
          if (card.translit !== undefined) {
            expect(card.translit.trim().length, `${card.id} translit`).toBeGreaterThan(0);
          }
          if (card.example !== undefined) {
            expect(card.example.trim().length, `${card.id} example`).toBeGreaterThan(0);
            expect((card.exampleTr ?? "").trim().length, `${card.id} exampleTr`).toBeGreaterThan(0);
            expect((card.exampleEn ?? "").trim().length, `${card.id} exampleEn`).toBeGreaterThan(0);
          }
          if (card.ttsText !== undefined) {
            expect(card.ttsText.trim().length, `${card.id} ttsText`).toBeGreaterThan(0);
          }
        }
        for (const quiz of mod.quiz ?? []) {
          expect(quiz.prompt.trim().length, `${quiz.id} prompt`).toBeGreaterThan(0);
          expect(quiz.explanation.trim().length, `${quiz.id} explanation`).toBeGreaterThan(0);
          expect(quiz.options.length, `${quiz.id} options`).toBeGreaterThanOrEqual(2);
          expect(quiz.answerIndex).toBeGreaterThanOrEqual(0);
          expect(quiz.answerIndex).toBeLessThan(quiz.options.length);
          if (quiz.ttsText !== undefined) {
            expect(quiz.ttsText.trim().length, `${quiz.id} ttsText`).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it("keeps ScriptBootcampModal free of undefined CSS vars, raw Tailwind hues, and font-mono", () => {
    const source = readFileSync(
      resolve(__dirname, "../src/components/ScriptBootcampModal.tsx"),
      "utf8"
    );
    expect(source).not.toContain("--text-muted");
    expect(source).not.toMatch(/\b(?:emerald|rose)-[0-9]+/);
    expect(source).not.toContain("font-mono");
    expect(source).not.toContain("Latin/Arabizi");
    expect(source).toContain("DialogShell");
    const dialogSource = readFileSync(
      resolve(__dirname, "../src/components/ui/DialogShell.tsx"),
      "utf8"
    );
    expect(dialogSource).toContain("createPortal");
    expect(dialogSource).toContain("useFocusTrap");
    expect(dialogSource).toContain("useSheetDragDismiss");
  });
});

describe("Lithuanian matcher", () => {
  it("matches canonical NFC diacritics cleanly", () => {
    expect(matchLithuanianInput("Ačiū", "ačiū")).toEqual({ complete: true });
    expect(matchLithuanianInput("Prašom", "prašom")).toEqual({ complete: true });
    expect(matchLithuanianInput("ąčęėįšųūž", "ĄČĘĖĮŠŲŪŽ")).toEqual({ complete: true });
    expect(matchLithuanianInput("Ačiū", "labas")).toEqual({ complete: false });
  });

  it("accepts stripped-diacritic ASCII fallback with a calm softNote", () => {
    const res = matchLithuanianInput("Ačiū", "aciu");
    expect(res.complete).toBe(true);
    expect(res.softNote).toContain("č");
    expect(res.softNote).toContain("ū");

    const prashom = matchLithuanianInput("Prašom", "prasom");
    expect(prashom.complete).toBe(true);
    expect(prashom.softNote).toContain("š");
  });
});

describe("loadCurriculum() & Unit00Preview parity", () => {
  it("loads valid non-empty starter curriculum bundles for DE, BG, and LT", async () => {
    const cases = [
      { pack: germanPack, trackId: "german" as const, prefix: "de-" },
      { pack: bulgarianPack, trackId: "bulgarian" as const, prefix: "bg-" },
      { pack: lithuanianPack, trackId: "lithuanian" as const, prefix: "lt-" },
    ];

    for (const { pack, trackId, prefix } of cases) {
      const bundle = await pack.loadCurriculum(trackId);
      expect(bundle.trackId).toBe(trackId);
      expect(bundle.units.length).toBeGreaterThanOrEqual(1);
      expect(bundle.grammarNotes.length).toBeGreaterThanOrEqual(1);
      expect(bundle.skills.length).toBeGreaterThanOrEqual(1);
      expect(bundle.lexemes.length).toBeGreaterThanOrEqual(12);
      expect(bundle.verbs.length).toBeGreaterThanOrEqual(2);
      expect(bundle.scenarios.length).toBeGreaterThanOrEqual(1);

      for (const item of [
        ...bundle.units,
        ...bundle.grammarNotes,
        ...bundle.skills,
        ...bundle.lexemes,
        ...bundle.verbs,
        ...bundle.scenarios,
      ]) {
        expect(String(item.id).startsWith(prefix)).toBe(true);
      }
    }
  });

  it("keeps Unit00Preview populated across all 5 tracks and matching verbatim seed data", () => {
    for (const trackId of ["shami", "algerian", "german", "bulgarian", "lithuanian"] as const) {
      const meta = UNIT00_PREVIEW_DATA[trackId];
      expect(meta).toBeDefined();
      expect(meta.phrases.length).toBeGreaterThanOrEqual(4);
      expect(meta.phrases.length).toBeLessThanOrEqual(5);
    }

    const deMap = new Map(GERMAN_LEXEMES.map((l) => [l.id, l]));
    for (const phrase of UNIT00_PREVIEW_DATA.german.phrases) {
      const src = deMap.get(phrase.id);
      expect(src).toBeDefined();
      expect(phrase.arabicVoweled).toBe(src?.arabicVoweled);
      expect(phrase.translationEn).toBe(src?.translationEn);
    }

    const bgMap = new Map(BULGARIAN_LEXEMES.map((l) => [l.id, l]));
    for (const phrase of UNIT00_PREVIEW_DATA.bulgarian.phrases) {
      const src = bgMap.get(phrase.id);
      expect(src).toBeDefined();
      expect(phrase.arabicVoweled).toBe(src?.arabicVoweled);
      expect(phrase.translit).toBe(src?.translit?.[0]);
      expect(phrase.translationEn).toBe(src?.translationEn);
    }

    const ltMap = new Map(LITHUANIAN_LEXEMES.map((l) => [l.id, l]));
    for (const phrase of UNIT00_PREVIEW_DATA.lithuanian.phrases) {
      const src = ltMap.get(phrase.id);
      expect(src).toBeDefined();
      expect(phrase.arabicVoweled).toBe(src?.arabicVoweled);
      expect(phrase.translationEn).toBe(src?.translationEn);
    }
  });
});
