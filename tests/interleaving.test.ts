import { describe, expect, it } from "vitest";
import {
  buildAudioFirstExercise,
  buildInterleavedStagePlan,
  buildLexemeExercise,
  isInterleavingEnabledForStage,
  prioritizeCompetingContrastDistractors,
  resolveContrastGroupId,
} from "../src/lib/engine/exercise-generator";
import type { LexemeRow } from "../src/lib/engine/types";

function makeLexeme(overrides: Partial<LexemeRow> & Pick<LexemeRow, "id" | "arabicVoweled" | "translationEn">): LexemeRow {
  return {
    dialectId: "algerian",
    unitId: "algerian-u02",
    skillId: "algerian-u02-s1",
    kind: "word",
    arabicPlain: overrides.arabicVoweled.replace(/[\u064B-\u065F\u0670]/g, ""),
    translit: ["test"],
    translationDe: null,
    pos: "verb",
    root: null,
    gender: null,
    register: "spoken",
    regionNote: null,
    grammarTag: null,
    exampleAr: null,
    examplePlain: null,
    exampleTr: null,
    exampleEn: null,
    notes: null,
    frequencyRank: 1,
    a1Tier: 1,
    source: "speaq",
    nateqKey: null,
    ...overrides,
  };
}

describe("resolveContrastGroupId", () => {
  it("prefers explicit contrastGroupId over grammarTag", () => {
    expect(
      resolveContrastGroupId({
        grammarTag: "present_n",
        contrastGroupId: "custom_contrast",
      })
    ).toBe("custom_contrast");
  });

  it("maps real Algerian and Shami grammarTag families consistently", () => {
    expect(resolveContrastGroupId({ grammarTag: "neg_ma_sh" })).toBe("negation");
    expect(resolveContrastGroupId({ grammarTag: "negation_mash" })).toBe("negation");
    expect(resolveContrastGroupId({ grammarTag: "negation" })).toBe("negation");

    expect(resolveContrastGroupId({ grammarTag: "present_n" })).toBe("present_tense");
    expect(resolveContrastGroupId({ grammarTag: "b-present" })).toBe("present_tense");
    expect(resolveContrastGroupId({ grammarTag: "3am-progressive" })).toBe("present_tense");

    expect(resolveContrastGroupId({ grammarTag: "past_core" })).toBe("past_tense");
    expect(resolveContrastGroupId({ grammarTag: "past-hollow" })).toBe("past_tense");

    expect(resolveContrastGroupId({ grammarTag: "future_rah" })).toBe("future_tense");
    expect(resolveContrastGroupId({ grammarTag: "future-ra7" })).toBe("future_tense");

    expect(resolveContrastGroupId({ grammarTag: "suffix_pronoun" })).toBe("possession_suffix");
    expect(resolveContrastGroupId({ grammarTag: "poss_3and" })).toBe("possession_suffix");
    expect(resolveContrastGroupId({ grammarTag: "taba3" })).toBe("possession_suffix");
  });

  it("returns undefined for non-contrast thematic tags", () => {
    expect(resolveContrastGroupId({ grammarTag: "hosting_noun" })).toBeUndefined();
    expect(resolveContrastGroupId({ grammarTag: "storytelling" })).toBeUndefined();
    expect(resolveContrastGroupId({ grammarTag: null })).toBeUndefined();
  });
});

describe("isInterleavingEnabledForStage", () => {
  it("enables interleaving only for Stage 3 (Spiral) and Stage 5 (Produce)", () => {
    expect(isInterleavingEnabledForStage(1)).toBe(false);
    expect(isInterleavingEnabledForStage(2)).toBe(false);
    expect(isInterleavingEnabledForStage(3)).toBe(true);
    expect(isInterleavingEnabledForStage(4)).toBe(false);
    expect(isInterleavingEnabledForStage(5)).toBe(true);
  });
});

describe("buildInterleavedStagePlan", () => {
  const presentItems: LexemeRow[] = Array.from({ length: 6 }, (_, i) =>
    makeLexeme({
      id: `pres-${i}`,
      arabicVoweled: `نَكْتُبُ ${i}`,
      translationEn: `I write ${i}`,
      grammarTag: "present_n",
    })
  );

  const seenCompetingItems: LexemeRow[] = [
    ...Array.from({ length: 4 }, (_, i) =>
      makeLexeme({
        id: `neg-${i}`,
        unitId: "algerian-u01",
        skillId: "algerian-u01-s1",
        arabicVoweled: `مَا نَكْتُبْش ${i}`,
        translationEn: `I don't write ${i}`,
        grammarTag: "neg_ma_sh",
      })
    ),
    ...Array.from({ length: 4 }, (_, i) =>
      makeLexeme({
        id: `past-${i}`,
        unitId: "algerian-u01",
        skillId: "algerian-u01-s2",
        arabicVoweled: `كْتَبْت ${i}`,
        translationEn: `I wrote ${i}`,
        grammarTag: "past_core",
      })
    ),
  ];

  it("keeps Stage 2 (Build) strictly blocked by structure", () => {
    const plan = buildInterleavedStagePlan({
      stageNumber: 2,
      primaryItems: presentItems,
      seenPriorItems: seenCompetingItems,
      totalTarget: 10,
    });

    expect(plan.contrastInterleaving.active).toBe(false);
    expect(plan.contrastInterleaving.groups).toEqual([]);
    expect(plan.competingCount).toBe(0);
    expect(plan.slots.map((s) => s.item.id)).toEqual(presentItems.map((i) => i.id));
    expect(plan.slots.every((s) => !s.isCompeting)).toBe(true);
  });

  it("mixes >= 40% competing already-seen contrast groups in Stage 3 (Spiral)", () => {
    const plan = buildInterleavedStagePlan({
      stageNumber: 3,
      primaryItems: presentItems,
      seenPriorItems: seenCompetingItems,
      totalTarget: 10,
      minCompetingRatio: 0.4,
    });

    expect(plan.contrastInterleaving.active).toBe(true);
    expect(plan.contrastInterleaving.groups).toEqual(
      expect.arrayContaining(["negation", "past_tense", "present_tense"])
    );
    expect(plan.competingShare).toBeGreaterThanOrEqual(0.4);
    expect(plan.competingCount).toBeGreaterThanOrEqual(4);

    // Every competing item must come strictly from seenPriorItems
    const seenIds = new Set(seenCompetingItems.map((i) => i.id));
    for (const slot of plan.slots) {
      if (slot.isCompeting) {
        expect(seenIds.has(slot.item.id)).toBe(true);
      }
    }

    // Verify we don't dump all competing items in a single block at the end
    const firstCompetingIdx = plan.slots.findIndex((s) => s.isCompeting);
    const lastPrimaryIdx = plan.slots.map((s) => s.isCompeting).lastIndexOf(false);
    expect(firstCompetingIdx).toBeLessThan(lastPrimaryIdx);
  });

  it("mixes >= 40% competing already-seen contrast groups in Stage 5 (Produce) while preserving all primary items", () => {
    const plan = buildInterleavedStagePlan({
      stageNumber: 5,
      primaryItems: presentItems,
      seenPriorItems: seenCompetingItems,
      totalTarget: presentItems.length,
      minCompetingRatio: 0.4,
      preserveAllPrimary: true,
    });

    expect(plan.contrastInterleaving.active).toBe(true);
    expect(plan.competingShare).toBeGreaterThanOrEqual(0.4);
    expect(plan.contrastInterleaving.groups.length).toBeGreaterThanOrEqual(2);

    const includedIds = new Set(plan.slots.map((s) => s.item.id));
    for (const p of presentItems) {
      expect(includedIds.has(p.id)).toBe(true);
    }

    const seenPriorIds = new Set(seenCompetingItems.map((i) => i.id));
    for (const slot of plan.slots) {
      if (slot.isCompeting) {
        expect(seenPriorIds.has(slot.item.id)).toBe(true);
      }
    }
  });

  it("falls back gracefully without activating interleaving when fewer than 2 contrast groups are seen", () => {
    const sameGroupPrior = [
      makeLexeme({
        id: "pres-prior-1",
        unitId: "algerian-u01",
        arabicVoweled: "نَرُوح",
        translationEn: "I go",
        grammarTag: "present_n",
      }),
    ];

    const singleGroupPlan = buildInterleavedStagePlan({
      stageNumber: 3,
      primaryItems: presentItems,
      seenPriorItems: sameGroupPrior,
      totalTarget: 8,
    });

    expect(singleGroupPlan.contrastInterleaving.active).toBe(false);
    expect(singleGroupPlan.contrastInterleaving.groups).toEqual([]);
    expect(singleGroupPlan.competingCount).toBe(0);

    const noPriorPlan = buildInterleavedStagePlan({
      stageNumber: 5,
      primaryItems: presentItems,
      seenPriorItems: [],
      totalTarget: 6,
    });

    expect(noPriorPlan.contrastInterleaving.active).toBe(false);
    expect(noPriorPlan.contrastInterleaving.groups).toEqual([]);
  });
});

describe("seen-only confusable distractors", () => {
  const target = makeLexeme({
    id: "t-pres",
    arabicVoweled: "نكتب",
    translationEn: "I write",
    grammarTag: "present_n",
  });
  const sameGroup = [
    makeLexeme({ id: "s1", arabicVoweled: "ندخل", translationEn: "I enter", grammarTag: "present_n" }),
    makeLexeme({ id: "s2", arabicVoweled: "نخرج", translationEn: "I leave", grammarTag: "present_n" }),
    makeLexeme({ id: "s3", arabicVoweled: "نشرب", translationEn: "I drink", grammarTag: "present_n" }),
  ];
  const competingSeen = [
    makeLexeme({ id: "c1", arabicVoweled: "ما نكتبش", translationEn: "I don't write", grammarTag: "neg_ma_sh" }),
    makeLexeme({ id: "c2", arabicVoweled: "كتبت", translationEn: "I wrote", grammarTag: "past_core" }),
    makeLexeme({ id: "c3", arabicVoweled: "راح نكتب", translationEn: "I will write", grammarTag: "future_rah" }),
  ];
  const seenOnlyPool = [target, ...sameGroup, ...competingSeen];

  it("prioritizes competing contrast groups without adding unseen items", () => {
    const ordered = prioritizeCompetingContrastDistractors(
      [...sameGroup, ...competingSeen],
      "present_tense"
    );
    expect(ordered.slice(0, 3).map((i) => i.id).sort()).toEqual(["c1", "c2", "c3"]);
    expect(ordered.length).toBe(sameGroup.length + competingSeen.length);
  });

  it("selects only distractors from the caller-provided seen-only pool in meaning_choice, arabic_choice, and audio_first_pick", () => {
    const allowedIds = new Set(seenOnlyPool.map((i) => i.id));
    const competingIds = new Set(competingSeen.map((i) => i.id));

    for (const kind of ["meaning_choice", "arabic_choice"] as const) {
      const ex = buildLexemeExercise({
        item: target,
        pool: seenOnlyPool,
        dialectId: "algerian",
        stageNumber: 3,
        harakatStage: 0,
        harakatMode: "full",
        forceKind: kind,
        index: 0,
        interleaveDistractors: true,
      });

      expect(ex.contrastGroupId).toBe("present_tense");
      expect(ex.options?.length).toBe(4);
      const wrongOpts = (ex.options ?? []).filter((o) => !o.isCorrect);
      expect(wrongOpts.length).toBe(3);

      for (const opt of wrongOpts) {
        const lexId = opt.id.split(":").pop()!;
        expect(allowedIds.has(lexId)).toBe(true);
        expect(competingIds.has(lexId)).toBe(true);
      }
    }

    const audioEx = buildAudioFirstExercise({
      item: target,
      pool: seenOnlyPool,
      dialectId: "algerian",
      index: 0,
      interleaveDistractors: true,
    });
    expect(audioEx.contrastGroupId).toBe("present_tense");
    for (const opt of (audioEx.options ?? []).filter((o) => !o.isCorrect)) {
      const lexId = opt.id.split(":").pop()!;
      expect(allowedIds.has(lexId)).toBe(true);
      expect(competingIds.has(lexId)).toBe(true);
    }
  });
});
