import { describe, expect, it } from "vitest";
import type { ScenarioTurn, scenarios } from "@/db/schema";
import { stripArabicDiacritics } from "@/lib/arabic/translit";
import { ALGERIAN_A2_SCENARIOS } from "@/data/algerian/a2-verbs-scenarios";
import { ALGERIAN_SCENARIOS } from "@/data/algerian/scenarios";
import { BULGARIAN_SCENARIOS } from "@/data/bulgarian/scenarios";
import { SHAMI_A2_SCENARIOS } from "@/data/shami/a2-verbs-scenarios";

type ScenarioInsert = typeof scenarios.$inferInsert;

const algerianA2Ids = new Set(ALGERIAN_A2_SCENARIOS.map((s) => s.id));
const ALGERIAN_BASE_SCENARIOS = ALGERIAN_SCENARIOS.filter((s) => !algerianA2Ids.has(s.id));

const SCENARIO_SETS: Array<{
  name: string;
  items: ScenarioInsert[];
  maxRatio: number;
  stripArabic: boolean;
}> = [
  {
    name: "algerian/scenarios.ts (own)",
    items: ALGERIAN_BASE_SCENARIOS,
    maxRatio: 0.5,
    stripArabic: true,
  },
  {
    name: "algerian/a2-verbs-scenarios.ts",
    items: ALGERIAN_A2_SCENARIOS,
    maxRatio: 0.5,
    stripArabic: true,
  },
  {
    name: "shami/a2-verbs-scenarios.ts",
    items: SHAMI_A2_SCENARIOS,
    maxRatio: 0.5,
    stripArabic: true,
  },
  {
    name: "bulgarian/scenarios.ts",
    items: BULGARIAN_SCENARIOS,
    maxRatio: 1 / 3 + 1e-9,
    stripArabic: false,
  },
];

function computeLongestIsBestStats(items: ScenarioInsert[], stripArabic: boolean) {
  let total = 0;
  let longestIsBestRaw = 0;
  let longestIsBestPlain = 0;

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
      if (rawLengths.some((entry) => entry.len === rawMax && entry.isBest)) {
        longestIsBestRaw += 1;
      }

      const plainLengths = turn.choices.map((choice) => ({
        isBest: choice.isBest,
        len: stripArabic ? stripArabicDiacritics(choice.ar).trim().length : choice.ar.trim().length,
      }));
      const plainMax = Math.max(...plainLengths.map((entry) => entry.len));
      if (plainLengths.some((entry) => entry.len === plainMax && entry.isBest)) {
        longestIsBestPlain += 1;
      }
    }
  }

  return { total, longestIsBestRaw, longestIsBestPlain };
}

describe("dialogue choice length balance and integrity", () => {
  for (const set of SCENARIO_SETS) {
    describe(set.name, () => {
      it("keeps longest-option-is-best strictly below threshold", () => {
        const { total, longestIsBestRaw, longestIsBestPlain } = computeLongestIsBestStats(
          set.items,
          set.stripArabic
        );
        expect(total).toBeGreaterThan(0);

        const rawRatio = longestIsBestRaw / total;
        const plainRatio = longestIsBestPlain / total;

        if (set.name === "bulgarian/scenarios.ts") {
          expect(longestIsBestRaw).toBeLessThanOrEqual(1);
          expect(rawRatio).toBeLessThanOrEqual(set.maxRatio);
          expect(plainRatio).toBeLessThanOrEqual(set.maxRatio);
        } else {
          expect(rawRatio).toBeLessThan(set.maxRatio);
          expect(plainRatio).toBeLessThan(set.maxRatio);
        }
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
