import { describe, expect, it } from "vitest";
import {
  PULL_REFRESH_MAX,
  PULL_REFRESH_THRESHOLD,
  canStartPullToRefresh,
  computePullDistance,
  computePullProgress,
  hasOpenOverlay,
  hasScrolledAncestor,
  isInteractivePullBlocker,
  shouldEngagePull,
} from "@/hooks/usePullToRefresh";
import {
  DEFAULT_DISMISS_DISTANCE,
  DEFAULT_DISMISS_VELOCITY,
  computeBackdropOpacity,
  computeDragOffset,
  resolveSheetDragIntent,
  shouldDismissSheet,
} from "@/hooks/useSheetDragDismiss";

describe("usePullToRefresh gesture math & guards", () => {
  it("computes damped pull distance monotonically up to maxPull", () => {
    expect(computePullDistance(0)).toBe(0);
    expect(computePullDistance(-20)).toBe(0);

    const small = computePullDistance(30);
    const medium = computePullDistance(100);
    const huge = computePullDistance(1000);

    expect(small).toBeGreaterThan(0);
    expect(medium).toBeGreaterThan(small);
    expect(huge).toBeGreaterThan(medium);
    expect(huge).toBeLessThanOrEqual(PULL_REFRESH_MAX);
  });

  it("clamps pull progress between 0 and 1", () => {
    expect(computePullProgress(-10)).toBe(0);
    expect(computePullProgress(0)).toBe(0);
    expect(computePullProgress(PULL_REFRESH_THRESHOLD / 2)).toBeCloseTo(0.5, 3);
    expect(computePullProgress(PULL_REFRESH_THRESHOLD)).toBe(1);
    expect(computePullProgress(PULL_REFRESH_THRESHOLD * 3)).toBe(1);
  });

  it("engages only on clearly downward vertical gestures", () => {
    expect(shouldEngagePull(0, 4)).toBe("wait");
    expect(shouldEngagePull(0, -10)).toBe("cancel");
    expect(shouldEngagePull(20, 4)).toBe("cancel");
    expect(shouldEngagePull(-18, 12)).toBe("cancel");
    expect(shouldEngagePull(10, 12)).toBe("wait");
    expect(shouldEngagePull(2, 16)).toBe("engage");
    expect(shouldEngagePull(-4, 24)).toBe("engage");
  });

  it("blocks pull-to-refresh when disabled or in Node without DOM", () => {
    expect(canStartPullToRefresh(null, { enabled: false })).toBe(false);
    expect(isInteractivePullBlocker(null)).toBe(false);
    expect(hasOpenOverlay(undefined)).toBe(false);
  });

  it("blocks when window or document is scrolled", () => {
    const fakeWin = { scrollY: 12 } as Window;
    const fakeDoc = {
      documentElement: { scrollTop: 0 },
      body: { scrollTop: 0 },
      querySelector: () => null,
    } as unknown as Document;

    expect(hasScrolledAncestor(null, fakeWin, fakeDoc)).toBe(true);
    expect(canStartPullToRefresh(null, { enabled: true, win: fakeWin, doc: fakeDoc })).toBe(false);

    const topWin = { scrollY: 0 } as Window;
    const scrolledDoc = {
      documentElement: { scrollTop: 5 },
      body: { scrollTop: 0 },
      querySelector: () => null,
    } as unknown as Document;
    expect(hasScrolledAncestor(null, topWin, scrolledDoc)).toBe(true);
  });

  it("blocks when an overlay/dialog is open in document", () => {
    const fakeWin = { scrollY: 0 } as Window;
    const openDoc = {
      documentElement: { scrollTop: 0 },
      body: { scrollTop: 0 },
      querySelector: (selector: string) =>
        selector.includes("dialog") ? ({} as Element) : null,
    } as unknown as Document;

    expect(hasOpenOverlay(openDoc)).toBe(true);
    expect(canStartPullToRefresh(null, { enabled: true, win: fakeWin, doc: openDoc })).toBe(false);
  });

  it("allows starting pull when enabled, at top, and no overlay is open", () => {
    const fakeWin = { scrollY: 0 } as Window;
    const cleanDoc = {
      documentElement: { scrollTop: 0 },
      body: { scrollTop: 0 },
      querySelector: () => null,
    } as unknown as Document;

    expect(canStartPullToRefresh(null, { enabled: true, win: fakeWin, doc: cleanDoc })).toBe(true);
  });
});

describe("useSheetDragDismiss helpers", () => {
  it("passes downward offsets 1:1 and rubber-bands upward offsets", () => {
    expect(computeDragOffset(42)).toBe(42);
    expect(computeDragOffset(0)).toBe(0);
    expect(computeDragOffset(-10)).toBeLessThan(0);
    expect(computeDragOffset(-1000)).toBeGreaterThanOrEqual(-28);
  });

  it("fades backdrop smoothly with downward drag", () => {
    expect(computeBackdropOpacity(0)).toBe(1);
    expect(computeBackdropOpacity(-12)).toBe(1);
    expect(computeBackdropOpacity(160, 320)).toBeCloseTo(0.5, 3);
    expect(computeBackdropOpacity(400, 320)).toBe(0);
  });

  it("dismisses when crossing distance or velocity threshold", () => {
    expect(shouldDismissSheet(DEFAULT_DISMISS_DISTANCE + 1, 0)).toBe(true);
    expect(shouldDismissSheet(DEFAULT_DISMISS_DISTANCE - 10, 0.1)).toBe(false);
    expect(shouldDismissSheet(40, DEFAULT_DISMISS_VELOCITY + 0.1)).toBe(true);
    expect(shouldDismissSheet(10, DEFAULT_DISMISS_VELOCITY + 0.5)).toBe(false);
  });

  it("resolves drag intent safely against inner scroll and horizontal swipes", () => {
    expect(resolveSheetDragIntent(0, 20, 10)).toBe("cancel");
    expect(resolveSheetDragIntent(0, -10, 0)).toBe("cancel");
    expect(resolveSheetDragIntent(18, 6, 0)).toBe("cancel");
    expect(resolveSheetDragIntent(0, 4, 0)).toBe("wait");
    expect(resolveSheetDragIntent(2, 16, 0)).toBe("engage");
  });

  it("exports a positive snap-back transition duration", async () => {
    const { SHEET_SNAP_BACK_MS } = await import("@/hooks/useSheetDragDismiss");
    expect(SHEET_SNAP_BACK_MS).toBeGreaterThanOrEqual(180);
    expect(SHEET_SNAP_BACK_MS).toBeLessThanOrEqual(350);
  });
});
