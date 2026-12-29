import { describe, expect, it } from "vitest";
import { shufflePassageOptions } from "@/components/LibraryView";

describe("deterministic passage option shuffle", () => {
  it("returns identical order for the same question id (SSR/client safe)", () => {
    const q = {
      id: "algerian-rp01-q1",
      options: ["Alpha", "Beta", "Gamma", "Delta"],
    };
    const run1 = shufflePassageOptions(q);
    const run2 = shufflePassageOptions(q);
    expect(run1).toEqual(run2);
  });

  it("preserves every option text and its originalIndex exactly once", () => {
    const q = {
      id: "algerian-rp05-q2",
      options: ["Zero", "One", "Two", "Three"],
    };
    const shuffled = shufflePassageOptions(q);
    expect(shuffled).toHaveLength(4);
    expect(shuffled.map((o) => o.originalIndex).sort()).toEqual([0, 1, 2, 3]);
    for (const item of shuffled) {
      expect(item.text).toBe(q.options[item.originalIndex]);
    }
  });

  it("actually shuffles positions across distinct question ids", () => {
    const orderSignatures = new Set<string>();
    for (let i = 1; i <= 20; i += 1) {
      const shuffled = shufflePassageOptions({
        id: `algerian-rp${String(i).padStart(2, "0")}-q1`,
        options: ["A", "B", "C", "D"],
      });
      orderSignatures.add(shuffled.map((x) => x.originalIndex).join(","));
    }
    expect(orderSignatures.size).toBeGreaterThan(3);
  });
});
