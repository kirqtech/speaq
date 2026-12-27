import { describe, expect, it } from "vitest";
import { computeNextTrapTarget } from "../src/hooks/useFocusTrap";

describe("computeNextTrapTarget", () => {
  const els = ["first", "middle", "last"];

  it("returns null for an empty focusable list", () => {
    expect(computeNextTrapTarget([], null, false)).toBeNull();
    expect(computeNextTrapTarget([], null, true)).toBeNull();
  });

  it("wraps forward from last element to first element", () => {
    expect(computeNextTrapTarget(els, "last", false)).toBe("first");
  });

  it("wraps backward (Shift+Tab) from first element to last element", () => {
    expect(computeNextTrapTarget(els, "first", true)).toBe("last");
  });

  it("does not intercept Tab when focus is inside the range", () => {
    expect(computeNextTrapTarget(els, "first", false)).toBeNull();
    expect(computeNextTrapTarget(els, "middle", false)).toBeNull();
    expect(computeNextTrapTarget(els, "middle", true)).toBeNull();
    expect(computeNextTrapTarget(els, "last", true)).toBeNull();
  });

  it("pulls focus into the dialog when activeElement is outside the list", () => {
    expect(computeNextTrapTarget(els, "outside", false)).toBe("first");
    expect(computeNextTrapTarget(els, "outside", true)).toBe("last");
    expect(computeNextTrapTarget(els, null, false)).toBe("first");
    expect(computeNextTrapTarget(els, null, true)).toBe("last");
  });

  it("wraps cleanly when there is only one focusable element", () => {
    expect(computeNextTrapTarget(["only"], "only", false)).toBe("only");
    expect(computeNextTrapTarget(["only"], "only", true)).toBe("only");
  });
});
