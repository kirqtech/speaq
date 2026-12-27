import { describe, expect, it } from "vitest";
import {
  computeBackdropOpacity,
  computeDragOffset,
  shouldDismissSheet,
} from "../src/hooks/useSheetDragDismiss";
import {
  diffActiveLayers,
  resolveTopBackLayer,
} from "../src/hooks/useBackGestureStack";
import {
  computeKeyboardOffset,
  computeViewportMetrics,
} from "../src/hooks/useKeyboardOffset";

describe("useSheetDragDismiss helpers", () => {
  it("passes downward drag offset through 1:1", () => {
    expect(computeDragOffset(0)).toBe(0);
    expect(computeDragOffset(42)).toBe(42);
    expect(computeDragOffset(150)).toBe(150);
  });

  it("applies capped rubber-band damping on upward drag", () => {
    const small = computeDragOffset(-10);
    const large = computeDragOffset(-300);
    expect(small).toBeLessThan(0);
    expect(small).toBeGreaterThan(-10);
    expect(large).toBeGreaterThanOrEqual(-28);
    expect(large).toBeLessThan(small);
  });

  it("fades backdrop opacity smoothly across downward drag", () => {
    expect(computeBackdropOpacity(-20)).toBe(1);
    expect(computeBackdropOpacity(0)).toBe(1);
    expect(computeBackdropOpacity(160, 320)).toBeCloseTo(0.5, 4);
    expect(computeBackdropOpacity(320, 320)).toBe(0);
    expect(computeBackdropOpacity(500, 320)).toBe(0);
  });

  it("dismisses when crossing distance or fast-flick velocity thresholds", () => {
    expect(shouldDismissSheet(40, 0.1)).toBe(false);
    expect(shouldDismissSheet(96, 0.1)).toBe(false);
    expect(shouldDismissSheet(97, 0.1)).toBe(true);
    expect(shouldDismissSheet(20, 0.9)).toBe(false); // tiny flick doesn't dismiss accidentally
    expect(shouldDismissSheet(36, 0.65)).toBe(true); // intentional downward flick
  });
});

describe("useBackGestureStack helpers", () => {
  it("resolves the topmost active layer in LIFO priority order", () => {
    expect(
      resolveTopBackLayer([
        { id: "session", active: false },
        { id: "sheet", active: false },
        { id: "inspector", active: false },
      ])
    ).toBeNull();

    expect(
      resolveTopBackLayer([
        { id: "session", active: true },
        { id: "sheet", active: false },
        { id: "inspector", active: false },
      ])
    ).toBe("session");

    expect(
      resolveTopBackLayer([
        { id: "session", active: true },
        { id: "sheet", active: true },
        { id: "inspector", active: false },
      ])
    ).toBe("sheet");

    expect(
      resolveTopBackLayer([
        { id: "session", active: true },
        { id: "sheet", active: true },
        { id: "inspector", active: true },
      ])
    ).toBe("inspector");
  });

  it("computes added and removed layer IDs cleanly", () => {
    expect(diffActiveLayers(["session"], ["session", "sheet"])).toEqual({
      added: ["sheet"],
      removed: [],
    });
    expect(diffActiveLayers(["session", "sheet", "inspector"], ["session"])).toEqual({
      added: [],
      removed: ["sheet", "inspector"],
    });
    expect(diffActiveLayers(["session"], ["dialect"])).toEqual({
      added: ["dialect"],
      removed: ["session"],
    });
  });
});

describe("useKeyboardOffset helpers", () => {
  it("ignores small chrome collapse deltas below threshold", () => {
    expect(computeKeyboardOffset(844, 844, 0)).toEqual({ offset: 0, isOpen: false });
    expect(computeKeyboardOffset(844, 800, 0)).toEqual({ offset: 0, isOpen: false });
    expect(computeKeyboardOffset(844, 790, 0)).toEqual({ offset: 0, isOpen: false });
  });

  it("detects soft keyboard inset including visualViewport.offsetTop", () => {
    expect(computeKeyboardOffset(844, 520, 0)).toEqual({ offset: 324, isOpen: true });
    expect(computeKeyboardOffset(844, 500, 24)).toEqual({ offset: 320, isOpen: true });
  });

  it("never returns negative offsets", () => {
    expect(computeKeyboardOffset(700, 740, 0)).toEqual({ offset: 0, isOpen: false });
  });

  it("handles resizes-visual with visualViewport.offsetTop without double counting", () => {
    expect(
      computeViewportMetrics({
        innerHeight: 915,
        baselineInnerHeight: 915,
        visualHeight: 560,
        visualOffsetTop: 80,
        isEditableFocused: true,
        isMobileViewport: true,
      })
    ).toEqual({
      offset: 275,
      isOpen: true,
      vvHeight: 560,
      vvOffsetTop: 80,
    });
  });

  it("handles resizes-content shrink without double-counting bottom offset", () => {
    expect(
      computeViewportMetrics({
        innerHeight: 560,
        baselineInnerHeight: 915,
        visualHeight: 560,
        visualOffsetTop: 0,
        isEditableFocused: true,
        isMobileViewport: true,
      })
    ).toEqual({
      offset: 0,
      isOpen: true,
      vvHeight: 560,
      vvOffsetTop: 0,
    });
  });

  it("ignores layout shrink when unfocused or on desktop", () => {
    expect(
      computeViewportMetrics({
        innerHeight: 560,
        baselineInnerHeight: 915,
        visualHeight: 560,
        visualOffsetTop: 0,
        isEditableFocused: false,
        isMobileViewport: true,
      })
    ).toEqual({
      offset: 0,
      isOpen: false,
      vvHeight: 560,
      vvOffsetTop: 0,
    });
    expect(
      computeViewportMetrics({
        innerHeight: 560,
        baselineInnerHeight: 915,
        visualHeight: 560,
        visualOffsetTop: 0,
        isEditableFocused: true,
        isMobileViewport: false,
      })
    ).toEqual({
      offset: 0,
      isOpen: false,
      vvHeight: 560,
      vvOffsetTop: 0,
    });
  });

  it("clamps negative visualViewport.offsetTop on iOS bounce", () => {
    expect(
      computeViewportMetrics({
        innerHeight: 915,
        baselineInnerHeight: 915,
        visualHeight: 560,
        visualOffsetTop: -12,
        isEditableFocused: true,
        isMobileViewport: true,
      })
    ).toEqual({
      offset: 355,
      isOpen: true,
      vvHeight: 560,
      vvOffsetTop: 0,
    });
  });
});
