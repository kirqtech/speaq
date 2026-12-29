import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MORPHOLOGY_DRILLS } from "../src/data/morphology";
import { ALGERIAN_LEXEMES } from "../src/data/algerian/lexemes";
import { ALGERIAN_VERBS } from "../src/data/algerian/verbs";
import { ALGERIAN_A2_VERBS } from "../src/data/algerian/a2-verbs-scenarios";
import {
  buildLexemeExercise,
  buildVerbDrillExercise,
  findExactContiguousMatchIndex,
  maskClozeEnglishHint,
} from "../src/lib/engine/exercise-generator";
import { cleanTileDisplay, maskClozeVoweled } from "../src/components/exercises/helpers";
import {
  SCRIPT_TRAINER_PENDING_RESET_KEY,
  SCRIPT_TRAINER_STORAGE_KEY,
  clearScriptTrainerStorage,
} from "../src/lib/script-trainer/storage";
import type { LexemeRow, VerbRow } from "../src/lib/engine/types";

describe("verb_drill same-tense and negated distractor selection", () => {
  const fullDarjaVerb: VerbRow = {
    id: "v-work-test",
    dialectId: "algerian",
    unitId: "algerian-u03",
    lexemeId: null,
    lemmaAr: "خْدَم",
    lemmaPlain: "خدم",
    root: "خ-د-م",
    meaningEn: "to work",
    meaningDe: null,
    verbClass: "sound",
    conjugations: {
      present: {
        ana: { ar: "نَخْدَم", plain: "نخدم", tr: "nakhdam" },
        enta: { ar: "تَخْدَم", plain: "تخدم", tr: "takhdam" },
        enti: { ar: "تْخَدْمِي", plain: "تخدمي", tr: "tkhadmi" },
        huwwe: { ar: "يَخْدَم", plain: "يخدم", tr: "yakhdam" },
        hiyye: { ar: "تَخْدَمْ", plain: "تخدم_f", tr: "takhdam" },
        ehna: { ar: "نْخَدْمُو", plain: "نخدمو", tr: "nkhadmou" },
        entu: { ar: "تْخَدْمُو", plain: "تخدمو", tr: "tkhadmou" },
        hunne: { ar: "يْخَدْمُو", plain: "يخدمو", tr: "ykhadmou" },
      },
      past: {
        ana: { ar: "خْدَمْت", plain: "خدمت", tr: "khdamt" },
        enta: { ar: "خْدَمْتْ", plain: "خدمت_m", tr: "khdamt" },
        huwwe: { ar: "خْدَم", plain: "خدم", tr: "khdam" },
      },
      negatedPresent: {
        ana: { ar: "مَا نَخْدَمْش", plain: "ما نخدمش", tr: "ma nakhdamch" },
        enta: { ar: "مَا تَخْدَمْش", plain: "ما تخدمش", tr: "ma takhdamch" },
        enti: { ar: "مَا تْخَدْمِيش", plain: "ما تخدميش", tr: "ma tkhadmich" },
        huwwe: { ar: "مَا يَخْدَمْش", plain: "ما يخدمش", tr: "ma yakhdamch" },
        ehna: { ar: "مَا نْخَدْمُوش", plain: "ما نخدموش", tr: "ma nkhadmouch" },
        entu: { ar: "مَا تْخَدْمُوش", plain: "ما تخدموش", tr: "ma tkhadmouch" },
        hunne: { ar: "مَا يْخَدْمُوش", plain: "ما يخدموش", tr: "ma ykhadmouch" },
      },
      negatedPast: {
        ana: { ar: "مَا خْدَمْتْش", plain: "ما خدمتش", tr: "ma khdamtch" },
        enta: { ar: "مَا خْدَمْتْشِ", plain: "ما خدمتش_m", tr: "ma khdamtch" },
        enti: { ar: "مَا خْدَمْتِيش", plain: "ما خدمتيش", tr: "ma khdamtich" },
        huwwe: { ar: "مَا خْدَمْش", plain: "ما خدمش", tr: "ma khdamch" },
        ehna: { ar: "مَا خْدَمْنَاش", plain: "ما خدمناش", tr: "ma khdamnach" },
        entu: { ar: "مَا خْدَمْتُوش", plain: "ما خدمتووش", tr: "ma khdamtouch" },
        hunne: { ar: "مَا خْدْمُوش", plain: "ما خدموش", tr: "ma khadmouch" },
      },
    },
    notes: null,
  };

  it("samples at least 2 same-tense distractors and at most 1 confusable-tense same-pronoun distractor", () => {
    for (let idx = 0; idx < 20; idx += 1) {
      const ex = buildVerbDrillExercise({
        verb: fullDarjaVerb,
        allVerbs: [fullDarjaVerb],
        dialectId: "algerian",
        index: idx,
        harakatMode: "full",
      });
      expect(ex?.options).toHaveLength(4);
      const correct = ex!.options!.find((o) => o.isCorrect)!;
      const [correctPronoun, correctTense] = correct.label.split(" · ");
      const distractors = ex!.options!.filter((o) => !o.isCorrect);

      const sameTenseCount = distractors.filter(
        (d) => d.label.split(" · ")[1] === correctTense
      ).length;
      const otherTense = distractors.filter((d) => d.label.split(" · ")[1] !== correctTense);

      expect(sameTenseCount).toBeGreaterThanOrEqual(2);
      expect(otherTense.length).toBeLessThanOrEqual(1);
      if (otherTense.length === 1) {
        expect(otherTense[0]!.label.split(" · ")[0]).toBe(correctPronoun);
      }
    }
  });

  it("keeps negated tense distractors negated across the real Algerian verb corpus", () => {
    const verbs = [...ALGERIAN_VERBS, ...ALGERIAN_A2_VERBS] as unknown as VerbRow[];
    let checked = 0;
    for (const verb of verbs) {
      for (let idx = 0; idx < 6; idx += 1) {
        const ex = buildVerbDrillExercise({
          verb,
          allVerbs: [verb],
          dialectId: "algerian",
          index: idx,
          harakatMode: "full",
        });
        if (!ex?.options) continue;
        const correct = ex.options.find((o) => o.isCorrect)!;
        const correctTense = correct.label.split(" · ")[1] ?? "";
        if (!correctTense.includes("Negated")) continue;
        checked += 1;
        const distractors = ex.options.filter((o) => !o.isCorrect);
        const sameTense = distractors.filter((d) => d.label.split(" · ")[1] === correctTense);
        expect(sameTense.length).toBeGreaterThanOrEqual(2);
        for (const d of distractors) {
          expect(d.label).toContain("Negated");
        }
      }
    }
    expect(checked).toBeGreaterThan(50);
  });
});

describe("maskClozeEnglishHint multi-sense, contraction, and inflection masking", () => {
  it("masks all '/'-separated senses in the same hint sentence", () => {
    expect(maskClozeEnglishHint("I'm doing well, thank God.", "thank God / doing well")).toBe(
      "I'm ___, ___."
    );
    expect(
      maskClozeEnglishHint("Bye brother, take care!", "goodbye / take care (lit. stay well)")
    ).toBe("Bye brother, ___!");
  });

  it("strips parentheticals before splitting on '/' so inner slashes do not leak words", () => {
    expect(
      maskClozeEnglishHint("Be neutral and polite please.", "please (polite / neutral)")
    ).toBe("Be neutral and polite ___.");
  });

  it("strips leading frames (to / I / you / I'm / you're / the) and matches contractions & inflections", () => {
    expect(maskClozeEnglishHint("He loved the people in Algiers.", "to want / like / love")).toBe(
      "He ___ the people in Algiers."
    );
    expect(maskClozeEnglishHint("I like the people in Algiers.", "I want / I like / I love")).toBe(
      "I ___ the people in Algiers."
    );
    expect(maskClozeEnglishHint("I am tired today.", "I'm tired")).toBe("I am ___ today.");
    expect(maskClozeEnglishHint("You're welcome here.", "you are welcome")).toBe(
      "You're ___ here."
    );
    expect(maskClozeEnglishHint("The Great Mosque of Algiers is stunning.", "the mosque")).toBe(
      "The Great ___ of Algiers is stunning."
    );
    expect(
      maskClozeEnglishHint("Hey friend, where are you headed this early?", "where are you headed? (m.)")
    ).toBe("Hey friend, ___ this early?");
    expect(maskClozeEnglishHint("I want to go out tonight.", "wanting (m.)")).toBe(
      "I ___ to go out tonight."
    );
    expect(maskClozeEnglishHint("Yeah I know about this problem.", "knowing / aware (m.)")).toBe(
      "Yeah I ___ about this problem."
    );
    expect(maskClozeEnglishHint("I'm heading to work right now.", "going / headed (m.)")).toBe(
      "I'm ___ to work right now."
    );
    expect(maskClozeEnglishHint("She works downtown every day.", "to work")).toBe(
      "She ___ downtown every day."
    );
  });
});

describe("multi-word chunk clozes and faded maskClozeVoweled", () => {
  it("finds exact contiguous multi-word chunks inside tokenized sentences", () => {
    const norm = (s: string) => s.replace(/[\u064B-\u065F\u0670\u0640،؛؟,.!?]/g, "").trim();
    expect(
      findExactContiguousMatchIndex(
        ["كُنْت", "نَخْدَم", "فِي", "وَسْط", "الْبْلَاد."],
        ["كنت", "نخدم"],
        norm
      )
    ).toBe(0);
    expect(
      findExactContiguousMatchIndex(
        ["فِي", "اللُّوَّل", "مَا", "كُنْتْش", "نَعْرَف", "الطَّرِيق."],
        ["ما", "كنتش", "نعرف"],
        norm
      )
    ).toBe(2);
    expect(
      findExactContiguousMatchIndex(["كُنْت", "فِي", "نَخْدَم"], ["كنت", "نخدم"], norm)
    ).toBe(-1);
  });

  it("generates real Stage 4 cloze exercises across algerian-u16 multi-word chunks", () => {
    const u16 = ALGERIAN_LEXEMES.filter(
      (l) => l.unitId === "algerian-u16"
    ) as unknown as LexemeRow[];
    expect(u16.length).toBeGreaterThan(20);

    const clozes = u16
      .map((item, idx) =>
        buildLexemeExercise({
          item,
          pool: u16,
          dialectId: "algerian",
          stageNumber: 4,
          harakatStage: 2,
          harakatMode: "plain",
          forceKind: "cloze",
          index: idx,
        })
      )
      .filter((ex) => ex.kind === "cloze");

    expect(clozes.length).toBeGreaterThanOrEqual(20);

    const kountNakhdam = clozes.find((ex) => ex.expectedPlain.includes("كنت نخدم"));
    expect(kountNakhdam).toBeDefined();
    expect(kountNakhdam!.sentenceParts?.blank).toBeTruthy();
    expect(kountNakhdam!.options).toHaveLength(4);
    // Multi-word chunk distractors match word count when available in pool
    const distractors = kountNakhdam!.options!.filter((o) => !o.isCorrect);
    for (const d of distractors) {
      expect((d.arabicPlain ?? "").trim().split(/\s+/).length).toBe(2);
    }

    // Vowel peek mask works for faded multi-word blanks
    const maskedVoweled = maskClozeVoweled(kountNakhdam!);
    expect(maskedVoweled).toBeTruthy();
    expect(maskedVoweled).toContain("___");
    expect(maskedVoweled).not.toContain("نَخْدَم");
  });
});

describe("cleanTileDisplay kashida stripping", () => {
  it("strips Arabic kashida/tatweel joiners and leading/trailing hyphens on morph chips", () => {
    expect(cleanTileDisplay("بـ", true)).toBe("ب");
    expect(cleanTileDisplay("ـك", true)).toBe("ك");
    expect(cleanTileDisplay("ـهَـاـ", true)).toBe("هَـا".replace(/\u0640/g, ""));
    expect(cleanTileDisplay("-ن-", true)).toBe("ن");
    // Non-morph tiles remain untouched
    expect(cleanTileDisplay("بـ", false)).toBe("بـ");
  });

  it("removes all kashida characters from every Algerian and Shami morphology drill chip", () => {
    const drills = MORPHOLOGY_DRILLS.filter(
      (d) => d.dialectId === "algerian" || d.dialectId === "shami"
    );
    expect(drills.length).toBeGreaterThan(200);
    for (const d of drills) {
      for (const chip of [...d.morphemes, ...(d.distractors ?? [])]) {
        expect(cleanTileDisplay(chip, true)).not.toContain("\u0640");
      }
    }
  });
});

describe("Script Trainer localStorage cleanup on sign-out / 401", () => {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
  };

  beforeEach(() => {
    store.clear();
    vi.stubGlobal("window", { localStorage: mockLocalStorage });
  });

  it("removes both Script Trainer storage keys when clearScriptTrainerStorage is called", () => {
    mockLocalStorage.setItem(SCRIPT_TRAINER_STORAGE_KEY, '{"version":1,"scripts":{}}');
    mockLocalStorage.setItem(SCRIPT_TRAINER_PENDING_RESET_KEY, '{"arabic":123}');

    clearScriptTrainerStorage();

    expect(mockLocalStorage.getItem(SCRIPT_TRAINER_STORAGE_KEY)).toBeNull();
    expect(mockLocalStorage.getItem(SCRIPT_TRAINER_PENDING_RESET_KEY)).toBeNull();
  });

  it("wires clearScriptTrainerStorage into SpeaqApp.clearLocalSessionState", () => {
    const speaqAppSource = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/SpeaqApp.tsx"),
      "utf8"
    );
    const fnMatch = speaqAppSource.match(/const clearLocalSessionState = useCallback\(\(\) => \{[\s\S]*?\}, \[\]\);/);
    expect(fnMatch).not.toBeNull();
    expect(fnMatch![0]).toContain("clearScriptTrainerStorage()");
  });
});

describe("ai_saved exclusion on shared lexeme queries", () => {
  it("excludes source = 'ai_saved' from curriculum groupBy count and session/start shared pools while keeping review join", () => {
    const curriculumRoute = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/api/curriculum/route.ts"),
      "utf8"
    );
    const sessionStartRoute = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/api/session/start/route.ts"),
      "utf8"
    );

    // curriculum/route.ts groupBy count excludes ai_saved
    const groupByBlock = curriculumRoute.slice(
      curriculumRoute.indexOf("tier: schema.lexemes.a1Tier"),
      curriculumRoute.indexOf(".groupBy(schema.lexemes.a1Tier, schema.lexemes.source)")
    );
    expect(groupByBlock).toContain('ne(schema.lexemes.source, "ai_saved")');

    // session/start/route.ts excludes ai_saved from allTier1, arabicPlain lookup, a1Tier >= 2, and nateq/a1Tier IN (2, 3) pools
    const neMatches = sessionStartRoute.match(/ne\(schema\.lexemes\.source,\s*"ai_saved"\)/g) ?? [];
    expect(neMatches.length).toBeGreaterThanOrEqual(4);

    // Still preserves user-scoped review of saved cards
    expect(sessionStartRoute).toContain(
      "(${schema.userFsrsCards.reps} >= 1 OR ${schema.lexemes.source} = 'ai_saved')"
    );
  });
});
