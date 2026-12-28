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

      it("populates tr and en on every turn and keeps nextTurnId references valid", () => {
        for (const scenario of set.items) {
          const turns = (scenario.turns ?? []) as ScenarioTurn[];
          const turnIds = new Set(turns.map((turn) => turn.id));

          for (const turn of turns) {
            expect(turn.tr?.trim().length, `${scenario.id}.${turn.id} missing tr`).toBeGreaterThan(0);
            expect(turn.en?.trim().length, `${scenario.id}.${turn.id} missing en`).toBeGreaterThan(0);

            for (const choice of turn.choices ?? []) {
              expect(choice.tr?.trim().length, `${scenario.id}.${turn.id}.${choice.id} missing tr`).toBeGreaterThan(0);
              expect(choice.en?.trim().length, `${scenario.id}.${turn.id}.${choice.id} missing en`).toBeGreaterThan(0);
              if (choice.nextTurnId) {
                expect(
                  turnIds.has(choice.nextTurnId),
                  `${scenario.id}.${turn.id}.${choice.id} invalid nextTurnId "${choice.nextTurnId}"`
                ).toBe(true);
              }
            }
          }
        }
      });
    });
  }
});
