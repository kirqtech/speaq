"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const PULL_REFRESH_THRESHOLD = 68;
export const PULL_REFRESH_MAX = 112;
export const PULL_REFRESH_START_SLOP = 8;

export type PullToRefreshState = "idle" | "pulling" | "ready" | "refreshing";

/**
 * Applies smooth asymptotic rubber-band resistance to a downward pull distance.
 */
export function computePullDistance(
  rawDeltaY: number,
  maxPull = PULL_REFRESH_MAX
): number {
  if (rawDeltaY <= 0 || maxPull <= 0) return 0;
  const eased = maxPull * (1 - Math.exp(-rawDeltaY / (maxPull * 1.45)));
  return Math.min(maxPull, Math.round(eased * 10) / 10);
}

/**
 * Maps a damped pull distance to normalized progress in [0, 1].
 */
export function computePullProgress(
  pullDistance: number,
  threshold = PULL_REFRESH_THRESHOLD
): number {
  if (pullDistance <= 0 || threshold <= 0) return 0;
  return Math.max(0, Math.min(1, pullDistance / threshold));
}

/**
 * Determines whether a touch drag should engage pull-to-refresh, cancel, or wait for more motion.
 */
export function shouldEngagePull(
  dx: number,
  dy: number,
  slop = PULL_REFRESH_START_SLOP
): "engage" | "cancel" | "wait" {
  if (dy < -slop) return "cancel";
  const absX = Math.abs(dx);
  if (absX > slop + 4 && absX >= Math.abs(dy)) return "cancel";
  if (dy > slop && dy > absX * 1.25) return "engage";
  return "wait";
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  if (document.documentElement.classList.contains("reduced-motion")) return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
}

/**
 * Returns true when a touch starts on an interactive control where pull-to-refresh must never engage.
 */
export function isInteractivePullBlocker(target: EventTarget | null): boolean {
  if (typeof Element === "undefined" || !(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'input, textarea, select, [contenteditable="true"], [contenteditable=""], [role="slider"], canvas, [role="menu"], [role="listbox"], [data-no-pull-refresh]'
    )
  );
}

/**
 * Returns true when any modal dialog, alert dialog, sheet, or overlay is open in the document.
 */
export function hasOpenOverlay(doc: Document | undefined = typeof document !== "undefined" ? document : undefined): boolean {
  if (!doc) return false;
  return Boolean(
    doc.querySelector('[role="dialog"], [role="alertdialog"], [aria-modal="true"], [data-overlay]')
  );
}

/**
 * Returns true when the page or any scrollable ancestor under `target` is not scrolled to the top.
 */
export function hasScrolledAncestor(
  target: EventTarget | null,
  win: Window | undefined = typeof window !== "undefined" ? window : undefined,
  doc: Document | undefined = typeof document !== "undefined" ? document : undefined
): boolean {
  if (win && win.scrollY > 0) return true;
  if (doc) {
    if (doc.documentElement.scrollTop > 0) return true;
    if (doc.body && doc.body.scrollTop > 0) return true;
  }

  let node: HTMLElement | null =
    typeof HTMLElement !== "undefined" && target instanceof HTMLElement
      ? target
      : typeof Element !== "undefined" && target instanceof Element
        ? target.parentElement
        : null;

  while (node && node !== doc?.body && node !== doc?.documentElement) {
    if (node.scrollTop > 0 && node.scrollHeight > node.clientHeight) {
      if (!win) return true;
      const overflowY = win.getComputedStyle(node).overflowY;
      if (
        overflowY === "auto" ||
        overflowY === "scroll" ||
        overflowY === "overlay"
      ) {
        return true;
      }
    }
    node = node.parentElement;
  }

  return false;
}

/**
 * Combined guard deciding whether a touchstart may begin tracking a pull-to-refresh gesture.
 */
export function canStartPullToRefresh(
  target: EventTarget | null,
  opts?: { enabled?: boolean; win?: Window; doc?: Document }
): boolean {
  if (opts?.enabled === false) return false;
  const doc = opts?.doc ?? (typeof document !== "undefined" ? document : undefined);
  const win = opts?.win ?? (typeof window !== "undefined" ? window : undefined);
  if (hasOpenOverlay(doc)) return false;
  if (isInteractivePullBlocker(target)) return false;
  if (hasScrolledAncestor(target, win, doc)) return false;
  return true;
}

export interface UsePullToRefreshOptions {
  onRefresh: () => void | Promise<unknown>;
  enabled?: boolean;
  threshold?: number;
  maxPull?: number;
  /** Minimum visible spinner duration (ms) for calm visual feedback. */
  minSpinnerMs?: number;
}

export interface PullToRefreshResult {
  state: PullToRefreshState;
  pullDistance: number;
  progress: number;
  reducedMotion: boolean;
}

export function usePullToRefresh({
  onRefresh,
  enabled = true,
  threshold = PULL_REFRESH_THRESHOLD,
  maxPull = PULL_REFRESH_MAX,
  minSpinnerMs = 450,
}: UsePullToRefreshOptions): PullToRefreshResult {
  const [state, setState] = useState<PullToRefreshState>("idle");
  const [pullDistance, setPullDistance] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const refreshingRef = useRef(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const gestureRef = useRef<{
    active: boolean;
    engaged: boolean;
    startX: number;
    startY: number;
    lastPull: number;
    target: EventTarget | null;
  }>({
    active: false,
    engaged: false,
    startX: 0,
    startY: 0,
    lastPull: 0,
    target: null,
  });

  useEffect(() => {
    mountedRef.current = true;
    setReducedMotion(prefersReducedMotion());
    return () => {
      mountedRef.current = false;
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
    };
  }, []);

  const resetVisual = useCallback(() => {
    gestureRef.current.active = false;
    gestureRef.current.engaged = false;
    gestureRef.current.lastPull = 0;
    gestureRef.current.target = null;
    if (!refreshingRef.current && mountedRef.current) {
      setPullDistance(0);
      setState("idle");
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      gestureRef.current.active = false;
      gestureRef.current.engaged = false;
      gestureRef.current.lastPull = 0;
      if (!refreshingRef.current) {
        setPullDistance(0);
        setState("idle");
      }
      return;
    }

    const onTouchStart = (e: TouchEvent) => {
      if (refreshingRef.current || !enabledRef.current) return;
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      if (!touch) return;
      if (!canStartPullToRefresh(e.target, { enabled: enabledRef.current })) return;

      gestureRef.current = {
        active: true,
        engaged: false,
        startX: touch.clientX,
        startY: touch.clientY,
        lastPull: 0,
        target: e.target,
      };
    };

    const onTouchMove = (e: TouchEvent) => {
      const g = gestureRef.current;
      if (!g.active || refreshingRef.current || !enabledRef.current) return;
      if (e.touches.length !== 1) {
        resetVisual();
        return;
      }
      const touch = e.touches[0];
      if (!touch) return;

      const dx = touch.clientX - g.startX;
      const dy = touch.clientY - g.startY;

      if (!g.engaged) {
        if (hasOpenOverlay() || hasScrolledAncestor(g.target)) {
          resetVisual();
          return;
        }
        const intent = shouldEngagePull(dx, dy);
        if (intent === "cancel") {
          g.active = false;
          return;
        }
        if (intent === "wait") return;
        g.engaged = true;
        setReducedMotion(prefersReducedMotion());
      }

      if (dy <= 0) {
        g.lastPull = 0;
        setPullDistance(0);
        setState("pulling");
        return;
      }

      if (e.cancelable) {
        e.preventDefault();
      }

      const nextPull = computePullDistance(dy, maxPull);
      g.lastPull = nextPull;
      setPullDistance(nextPull);
      setState(nextPull >= threshold ? "ready" : "pulling");
    };

    const onTouchEnd = () => {
      const g = gestureRef.current;
      if (!g.active) return;

      const wasEngaged = g.engaged;
      const pulled = g.lastPull;
      g.active = false;
      g.engaged = false;
      g.lastPull = 0;
      g.target = null;

      if (!wasEngaged) return;

      if (pulled >= threshold && !refreshingRef.current && enabledRef.current) {
        refreshingRef.current = true;
        const reduced = prefersReducedMotion();
        setReducedMotion(reduced);
        setState("refreshing");
        setPullDistance(Math.min(threshold, 52));

        const startedAt = Date.now();
        Promise.resolve()
          .then(() => onRefreshRef.current())
          .catch(() => {
            // callers handle user-facing error toasts
          })
          .finally(() => {
            const elapsed = Date.now() - startedAt;
            const remaining = reduced ? 0 : Math.max(0, minSpinnerMs - elapsed);
            if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
            resetTimerRef.current = setTimeout(() => {
              resetTimerRef.current = null;
              refreshingRef.current = false;
              if (!mountedRef.current) return;
              setPullDistance(0);
              setState("idle");
            }, remaining);
          });
      } else {
        setPullDistance(0);
        setState("idle");
      }
    };

    const onTouchCancel = () => {
      resetVisual();
    };

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchCancel, { passive: true });

    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchCancel);
    };
  }, [enabled, maxPull, minSpinnerMs, resetVisual, threshold]);

  return {
    state,
    pullDistance,
    progress: computePullProgress(pullDistance, threshold),
    reducedMotion,
  };
}
