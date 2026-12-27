import { describe, expect, it } from "vitest";
import { evaluatePlacementSkillResults } from "@/lib/engine/adaptive-policy";

describe("evaluatePlacementSkillResults (honest unit test-out)", () => {
  const unitSkills = [
    { id: "u01-s1", stageCount: 5 },
    { id: "u01-s2", stageCount: 5 },
    { id: "u01-s3", stageCount: 5 },
  ];

  it("never marks untested or under-sampled skills as tested out", () => {
    const result = evaluatePlacementSkillResults({
      unitSkills,
      overallAccuracyPct: 92,
      attempts: [
        { skillId: "u01-s1", lexemeId: "l1", wasCorrect: true },
        { skillId: "u01-s1", lexemeId: "l2", wasCorrect: true },
        { skillId: "u01-s1", lexemeId: "l3", wasCorrect: true },
        // Only 1 item for u01-s2 (below default minItemsPerSkill=2)
        { skillId: "u01-s2", lexemeId: "l4", wasCorrect: true },
        // u01-s3 is completely untested
      ],
    });

    expect(result.passedSkillIds).toEqual(["u01-s1"]);
    expect(result.untestedSkillIds).toEqual(["u01-s2", "u01-s3"]);
    expect(result.failedSkillIds).toEqual([]);
    expect(result.allSkillsPassed).toBe(false);
    expect(result.overallPassed).toBe(false);
  });

  it("does not mark failed skills (<75% accuracy) tested out even when overall >= 85%", () => {
    const result = evaluatePlacementSkillResults({
      unitSkills,
      overallAccuracyPct: 86,
      attempts: [
        { skillId: "u01-s1", lexemeId: "l1", wasCorrect: true },
        { skillId: "u01-s1", lexemeId: "l2", wasCorrect: true },
        { skillId: "u01-s1", lexemeId: "l3", wasCorrect: true },
        { skillId: "u01-s1", lexemeId: "l4", wasCorrect: true },
        { skillId: "u01-s2", lexemeId: "l5", wasCorrect: true },
        { skillId: "u01-s2", lexemeId: "l6", wasCorrect: true },
        { skillId: "u01-s2", lexemeId: "l7", wasCorrect: true },
        // u01-s3 has 1/2 = 50% (<75%)
        { skillId: "u01-s3", lexemeId: "l8", wasCorrect: true },
        { skillId: "u01-s3", lexemeId: "l9", wasCorrect: false },
      ],
    });

    expect(result.passedSkillIds).toEqual(["u01-s1", "u01-s2"]);
    expect(result.failedSkillIds).toEqual(["u01-s3"]);
    expect(result.untestedSkillIds).toEqual([]);
    expect(result.allSkillsPassed).toBe(false);
    expect(result.overallPassed).toBe(false);
  });

  it("returns only cleanly correct tested lexemes for FSRS seeding", () => {
    const result = evaluatePlacementSkillResults({
      unitSkills: [{ id: "u01-s1", stageCount: 5 }],
      attempts: [
        { skillId: "u01-s1", lexemeId: "correct-1", wasCorrect: true },
        { skillId: "u01-s1", lexemeId: "correct-2", wasCorrect: true },
        { skillId: "u01-s1", lexemeId: "missed-1", wasCorrect: false },
        // Mixed result for the same lexeme should NOT be seeded as Rating.Good
        { skillId: "u01-s1", lexemeId: "mixed-1", wasCorrect: true },
        { skillId: "u01-s1", lexemeId: "mixed-1", wasCorrect: false },
      ],
    });

    expect(result.correctLexemeIds.sort()).toEqual(["correct-1", "correct-2"]);
  });

  it("marks all skills passed and overallPassed=true when every skill clears both coverage and accuracy", () => {
    const result = evaluatePlacementSkillResults({
      unitSkills,
      attempts: [
        { skillId: "u01-s1", lexemeId: "l1", wasCorrect: true },
        { skillId: "u01-s1", lexemeId: "l2", wasCorrect: true },
        { skillId: "u01-s1", lexemeId: "l3", wasCorrect: true },
        { skillId: "u01-s2", lexemeId: "l4", wasCorrect: true },
        { skillId: "u01-s2", lexemeId: "l5", wasCorrect: true },
        { skillId: "u01-s2", lexemeId: "l6", wasCorrect: true },
        { skillId: "u01-s3", lexemeId: "l7", wasCorrect: true },
        { skillId: "u01-s3", lexemeId: "l8", wasCorrect: true },
        { skillId: "u01-s3", lexemeId: "l9", wasCorrect: true },
        { skillId: "u01-s3", lexemeId: "l10", wasCorrect: false },
      ],
    });

    expect(result.overallAccuracyPct).toBe(90);
    expect(result.allSkillsPassed).toBe(true);
    expect(result.overallPassed).toBe(true);
    expect(result.passedSkillIds).toEqual(["u01-s1", "u01-s2", "u01-s3"]);
    expect(result.failedSkillIds).toEqual([]);
    expect(result.untestedSkillIds).toEqual([]);
    expect(result.correctLexemeIds).toHaveLength(9);
  });
});
