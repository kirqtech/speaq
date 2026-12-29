import { describe, expect, it } from "vitest";
import type { ScenarioTurn, scenarios } from "@/db/schema";
import { stripArabicDiacritics } from "@/lib/arabic/translit";
import { ALGERIAN_A2_SCENARIOS } from "@/data/algerian/a2-verbs-scenarios";
import { ALGERIAN_SCENARIOS } from "@/data/algerian/scenarios";
import { BULGARIAN_SCENARIOS } from "@/data/bulgarian/scenarios";
import { GERMAN_SCENARIOS } from "@/data/german/scenarios";
import { LITHUANIAN_SCENARIOS } from "@/data/lithuanian/scenarios";
import { SHAMI_A2_SCENARIOS } from "@/data/shami/a2-verbs-scenarios";
import { SHAMI_SCENARIOS } from "@/data/shami/scenarios";

type ScenarioInsert = typeof scenarios.$inferInsert;

const algerianA2Ids = new Set(ALGERIAN_A2_SCENARIOS.map((s) => s.id));
const ALGERIAN_BASE_SCENARIOS = ALGERIAN_SCENARIOS.filter((s) => !algerianA2Ids.has(s.id));

const shamiA2Ids = new Set(SHAMI_A2_SCENARIOS.map((s) => s.id));
const SHAMI_BASE_SCENARIOS = SHAMI_SCENARIOS.filter((s) => !shamiA2Ids.has(s.id));

const SCENARIO_SETS: Array<{
  name: string;
  items: ScenarioInsert[];
  maxStrictRatio: number;
  maxTieRatio: number;
  stripArabic: boolean;
}> = [
  {
    name: "algerian/scenarios.ts (own)",
    items: ALGERIAN_BASE_SCENARIOS,
    maxStrictRatio: 0.45,
    maxTieRatio: 0.5,
    stripArabic: true,
  },
  {
    name: "algerian/a2-verbs-scenarios.ts",
    items: ALGERIAN_A2_SCENARIOS,
    maxStrictRatio: 0.45,
    maxTieRatio: 0.5,
    stripArabic: true,
  },
  {
    name: "shami/scenarios.ts (own)",
    items: SHAMI_BASE_SCENARIOS,
    maxStrictRatio: 0.45,
    maxTieRatio: 0.5,
    stripArabic: true,
  },
  {
    name: "shami/a2-verbs-scenarios.ts",
    items: SHAMI_A2_SCENARIOS,
    maxStrictRatio: 0.45,
    maxTieRatio: 0.5,
    stripArabic: true,
  },
  {
    name: "german/scenarios.ts",
    items: GERMAN_SCENARIOS,
    maxStrictRatio: 1 / 3 + 1e-9,
    maxTieRatio: 1 / 3 + 1e-9,
    stripArabic: false,
  },
  {
    name: "bulgarian/scenarios.ts",
    items: BULGARIAN_SCENARIOS,
    maxStrictRatio: 1 / 3 + 1e-9,
    maxTieRatio: 1 / 3 + 1e-9,
    stripArabic: false,
  },
  {
    name: "lithuanian/scenarios.ts",
    items: LITHUANIAN_SCENARIOS,
    maxStrictRatio: 1 / 3 + 1e-9,
    maxTieRatio: 1 / 3 + 1e-9,
    stripArabic: false,
  },
];

function computeLongestIsBestStats(items: ScenarioInsert[], stripArabic: boolean) {
  let total = 0;
  let strictLongestIsBestRaw = 0;
  let tieLongestIsBestRaw = 0;
  let strictLongestIsBestPlain = 0;
  let tieLongestIsBestPlain = 0;

  for (const scenario of items) {
    for (const turn of (scenario.turns ?? []) as ScenarioTurn[]) {
      if (turn.speaker !== "user" || !turn.choices || turn.choices.length < 2) continue;
      const bestChoices = turn.choices.filter((choice) => choice.isBest);
      if (bestChoices.length !== 1) continue;

      total += 1;
      const rawLengths = turn.choices.map((choice) => ({
        isBest: choice.isBest,
        len: choice.ar.trim().length,
      }));
      const rawMax = Math.max(...rawLengths.map((entry) => entry.len));
      const rawMaxCount = rawLengths.filter((entry) => entry.len === rawMax).length;
      if (rawLengths.some((entry) => entry.len === rawMax && entry.isBest)) {
        tieLongestIsBestRaw += 1;
        if (rawMaxCount === 1) strictLongestIsBestRaw += 1;
      }

      const plainLengths = turn.choices.map((choice) => ({
        isBest: choice.isBest,
        len: stripArabic ? stripArabicDiacritics(choice.ar).trim().length : choice.ar.trim().length,
      }));
      const plainMax = Math.max(...plainLengths.map((entry) => entry.len));
      const plainMaxCount = plainLengths.filter((entry) => entry.len === plainMax).length;
      if (plainLengths.some((entry) => entry.len === plainMax && entry.isBest)) {
        tieLongestIsBestPlain += 1;
        if (plainMaxCount === 1) strictLongestIsBestPlain += 1;
      }
    }
  }

  return {
    total,
    strictLongestIsBestRaw,
    tieLongestIsBestRaw,
    strictLongestIsBestPlain,
    tieLongestIsBestPlain,
  };
}

const SPOILER_EN_RE =
  /\((?:fusha|algerian|wrong\b|bad\b|incorrect\b|missing\b|extra\b|double\b|unshortened\b|awkward\b)/i;

describe("dialogue choice length balance and integrity", () => {
  it("keeps overall strictly-longest-is-best at or below 38%", () => {
    let total = 0;
    let strictRaw = 0;
    let strictPlain = 0;
    for (const set of SCENARIO_SETS) {
      const stats = computeLongestIsBestStats(set.items, set.stripArabic);
      total += stats.total;
      strictRaw += stats.strictLongestIsBestRaw;
      strictPlain += stats.strictLongestIsBestPlain;
    }
    expect(total).toBeGreaterThan(0);
    expect(strictRaw / total).toBeLessThanOrEqual(0.38);
    expect(strictPlain / total).toBeLessThanOrEqual(0.38);
  });

  it("guards overall choice.en strictly-longest-is-best against regressions", () => {
    let total = 0;
    let strictEn = 0;
    for (const set of SCENARIO_SETS) {
      for (const scenario of set.items) {
        for (const turn of (scenario.turns ?? []) as ScenarioTurn[]) {
          if (turn.speaker !== "user" || !turn.choices || turn.choices.length < 2) continue;
          const bestChoices = turn.choices.filter((c) => c.isBest);
          if (bestChoices.length !== 1) continue;
          total += 1;
          const maxLen = Math.max(...turn.choices.map((c) => c.en.trim().length));
          const maxCount = turn.choices.filter((c) => c.en.trim().length === maxLen).length;
          if (maxCount === 1 && turn.choices.some((c) => c.isBest && c.en.trim().length === maxLen)) {
            strictEn += 1;
          }
        }
      }
    }
    expect(total).toBeGreaterThan(0);
    expect(strictEn / total).toBeLessThanOrEqual(0.45);
  });

  it("enforces per-scenario strict-longest <= 50% and mean ratio <= 1.25x across ar, tr, and en", () => {
    for (const [dialectName, items] of [
      ["algerian", ALGERIAN_SCENARIOS],
      ["shami", SHAMI_SCENARIOS],
    ] as const) {
      for (const scenario of items) {
        let n = 0;
        let strictAr = 0;
        let strictTr = 0;
        let strictEn = 0;
        let sumRatioAr = 0;
        let sumRatioTr = 0;
        let sumRatioEn = 0;

        for (const turn of (scenario.turns ?? []) as ScenarioTurn[]) {
          if (turn.speaker !== "user" || !turn.choices || turn.choices.length < 2) continue;
          const bestChoices = turn.choices.filter((c) => c.isBest);
          const distractors = turn.choices.filter((c) => !c.isBest);
          if (bestChoices.length !== 1 || distractors.length === 0) continue;
          const best = bestChoices[0]!;

          const arLen = (c: typeof best) => stripArabicDiacritics(c.ar).trim().length;
          const trLen = (c: typeof best) => c.tr.trim().length;
          const enLen = (c: typeof best) => c.en.trim().length;

          const isStrict = (fn: (c: typeof best) => number) =>
            distractors.every((d) => fn(best) > fn(d));
          const ratio = (fn: (c: typeof best) => number) => {
            const avgD = distractors.reduce((s, d) => s + fn(d), 0) / distractors.length;
            return avgD > 0 ? fn(best) / avgD : 1;
          };

          n += 1;
          if (isStrict(arLen)) strictAr += 1;
          if (isStrict(trLen)) strictTr += 1;
          if (isStrict(enLen)) strictEn += 1;
          sumRatioAr += ratio(arLen);
          sumRatioTr += ratio(trLen);
          sumRatioEn += ratio(enLen);
        }

        if (n === 0) continue;
        expect(strictAr / n, `${dialectName} ${scenario.id} strictAr=${strictAr}/${n}`).toBeLessThanOrEqual(0.5);
        expect(strictTr / n, `${dialectName} ${scenario.id} strictTr=${strictTr}/${n}`).toBeLessThanOrEqual(0.5);
        expect(strictEn / n, `${dialectName} ${scenario.id} strictEn=${strictEn}/${n}`).toBeLessThanOrEqual(0.5);
        expect(sumRatioAr / n, `${dialectName} ${scenario.id} meanRatioAr`).toBeLessThanOrEqual(1.25);
        expect(sumRatioTr / n, `${dialectName} ${scenario.id} meanRatioTr`).toBeLessThanOrEqual(1.25);
        expect(sumRatioEn / n, `${dialectName} ${scenario.id} meanRatioEn`).toBeLessThanOrEqual(1.25);
      }
    }
  });

  it("keeps '!' exclamation-mark rate within ±12pp between best replies and distractors", () => {
    for (const [dialectName, items] of [
      ["algerian", ALGERIAN_SCENARIOS],
      ["shami", SHAMI_SCENARIOS],
    ] as const) {
      let bestBang = 0;
      let bestTotal = 0;
      let distBang = 0;
      let distTotal = 0;

      for (const scenario of items) {
        for (const turn of (scenario.turns ?? []) as ScenarioTurn[]) {
          if (turn.speaker !== "user" || !turn.choices || turn.choices.length < 2) continue;
          const bestChoices = turn.choices.filter((c) => c.isBest);
          const distractors = turn.choices.filter((c) => !c.isBest);
          if (bestChoices.length !== 1 || distractors.length === 0) continue;
          bestTotal += 1;
          if (bestChoices[0]!.ar.includes("!")) bestBang += 1;
          for (const d of distractors) {
            distTotal += 1;
            if (d.ar.includes("!")) distBang += 1;
          }
        }
      }

      expect(bestTotal).toBeGreaterThan(0);
      expect(distTotal).toBeGreaterThan(0);
      const diffPp = Math.abs((bestBang / bestTotal - distBang / distTotal) * 100);
      expect(
        diffPp,
        `${dialectName} '!' skew: best=${bestBang}/${bestTotal}, dist=${distBang}/${distTotal}, diff=${diffPp.toFixed(1)}pp`
      ).toBeLessThanOrEqual(12);
    }
  });

  it("orders algerian scenarios by non-decreasing unit number", () => {
    const sorted = [...ALGERIAN_SCENARIOS].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    const unitNum = (unitId: string | null | undefined) => {
      const m = /(\d+)$/.exec(unitId ?? "");
      return m ? Number(m[1]) : -1;
    };
    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1]!;
      const curr = sorted[i]!;
      expect(
        unitNum(curr.unitId),
        `${prev.id} (${prev.unitId}, sortOrder=${prev.sortOrder}) should not precede ${curr.id} (${curr.unitId}, sortOrder=${curr.sortOrder})`
      ).toBeGreaterThanOrEqual(unitNum(prev.unitId));
    }
  });

  it("keeps early Unit 00-01 NPC turns concise (<= 8 words)", () => {
    for (const set of SCENARIO_SETS) {
      for (const scenario of set.items) {
        if (!/-u0[01]$/.test(scenario.unitId ?? "")) continue;
        for (const turn of (scenario.turns ?? []) as ScenarioTurn[]) {
          if (turn.speaker !== "npc") continue;
          const wordCount = (turn.tr ?? turn.ar).trim().split(/\s+/).filter(Boolean).length;
          expect(
            wordCount,
            `${scenario.id}.${turn.id} has ${wordCount} words: "${turn.tr ?? turn.ar}"`
          ).toBeLessThanOrEqual(8);
        }
      }
    }
  });

  for (const set of SCENARIO_SETS) {
    describe(set.name, () => {
      it("keeps longest-option-is-best within balanced threshold", () => {
        const {
          total,
          strictLongestIsBestRaw,
          tieLongestIsBestRaw,
          strictLongestIsBestPlain,
          tieLongestIsBestPlain,
        } = computeLongestIsBestStats(set.items, set.stripArabic);
        expect(total).toBeGreaterThan(0);

        expect(strictLongestIsBestRaw / total).toBeLessThanOrEqual(set.maxStrictRatio);
        expect(tieLongestIsBestRaw / total).toBeLessThanOrEqual(set.maxTieRatio);
        expect(strictLongestIsBestPlain / total).toBeLessThanOrEqual(set.maxStrictRatio);
        expect(tieLongestIsBestPlain / total).toBeLessThanOrEqual(set.maxTieRatio);
      });

      it("has no duplicate choice text within any turn", () => {
        for (const scenario of set.items) {
          for (const turn of (scenario.turns ?? []) as ScenarioTurn[]) {
            if (!turn.choices) continue;
            const seen = new Set<string>();
            for (const choice of turn.choices) {
              const normalized = choice.ar.trim();
              expect(seen.has(normalized), `${scenario.id}.${turn.id}: duplicate "${normalized}"`).toBe(
                false
              );
              seen.add(normalized);
            }
          }
        }
      });

      it("populates tr, en, and feedback, bans spoiler tags, and avoids user->user transitions", () => {
        for (const scenario of set.items) {
          const turns = (scenario.turns ?? []) as ScenarioTurn[];
          const turnIndexById = new Map(turns.map((turn, idx) => [turn.id, idx]));

          for (let i = 0; i < turns.length; i++) {
            const turn = turns[i]!;
            expect(turn.tr?.trim().length, `${scenario.id}.${turn.id} missing tr`).toBeGreaterThan(0);
            expect(turn.en?.trim().length, `${scenario.id}.${turn.id} missing en`).toBeGreaterThan(0);

            if (turn.speaker === "user" && turn.choices && turn.choices.length > 0) {
              const bestCount = turn.choices.filter((c) => c.isBest).length;
              expect(bestCount, `${scenario.id}.${turn.id} expected 1 best choice, got ${bestCount}`).toBe(1);
            }

            for (const choice of turn.choices ?? []) {
              expect(choice.tr?.trim().length, `${scenario.id}.${turn.id}.${choice.id} missing tr`).toBeGreaterThan(0);
              expect(choice.en?.trim().length, `${scenario.id}.${turn.id}.${choice.id} missing en`).toBeGreaterThan(0);
              expect(choice.feedback?.trim().length, `${scenario.id}.${turn.id}.${choice.id} missing feedback`).toBeGreaterThan(0);
              expect(
                SPOILER_EN_RE.test(choice.en),
                `${scenario.id}.${turn.id}.${choice.id} has spoiler in choice.en: "${choice.en}"`
              ).toBe(false);

              if (choice.nextTurnId) {
                expect(
                  turnIndexById.has(choice.nextTurnId),
                  `${scenario.id}.${turn.id}.${choice.id} invalid nextTurnId "${choice.nextTurnId}"`
                ).toBe(true);
              }

              const targetIdx = choice.nextTurnId ? turnIndexById.get(choice.nextTurnId) : i + 1;
              const targetTurn = targetIdx !== undefined ? turns[targetIdx] : undefined;
              if (turn.speaker === "user" && targetTurn) {
                expect(
                  targetTurn.speaker,
                  `${scenario.id}.${turn.id}.${choice.id} transitions directly to user turn "${targetTurn.id}" (${choice.nextTurnId ? "explicit" : "implicit fallthrough"})`
                ).not.toBe("user");
              }
            }
          }
        }
      });
    });
  }
});
