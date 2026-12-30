"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type RefObject } from "react";

export const DEFAULT_DISMISS_DISTANCE = 96;
export const DEFAULT_DISMISS_VELOCITY = 0.5; // px/ms
export const SHEET_SNAP_BACK_MS = 240;

/**
 * Computes the visual translateY offset for a sheet drag gesture.
 * Downward drags follow 1:1; upward drags get rubber-band damping.
 */
export function computeDragOffset(rawDeltaY: number): number {
  if (rawDeltaY >= 0) return rawDeltaY;
  const damped = -Math.pow(Math.abs(rawDeltaY), 0.72) * 1.4;
  return Math.max(-28, damped);
}

/**
 * Maps a downward drag offset (px) to a backdrop opacity multiplier in [0, 1].
 */
export function computeBackdropOpacity(offsetY: number, distanceRef = 320): number {
  if (offsetY <= 0) return 1;
  if (distanceRef <= 0) return 0;
  return Math.max(0, Math.min(1, 1 - offsetY / distanceRef));
}

/**
 * Determines whether releasing a sheet drag should dismiss it.
 */
export function shouldDismissSheet(
  offsetY: number,
  velocityY: number,
  opts?: { distanceThreshold?: number; velocityThreshold?: number }
): boolean {
  const distanceThreshold = opts?.distanceThreshold ?? DEFAULT_DISMISS_DISTANCE;
  const velocityThreshold = opts?.velocityThreshold ?? DEFAULT_DISMISS_VELOCITY;
  if (offsetY > distanceThreshold) return true;
  if (velocityY > velocityThreshold && offsetY > 24) return true;
  return false;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  if (document.documentElement.classList.contains("reduced-motion")) return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
}

function isMobileViewport(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia?.("(max-width: 639px)")?.matches ?? true;
}

function findScrolledAncestor(
  target: Element | null,
  boundary: HTMLElement | null
): boolean {
  let node: HTMLElement | null =
    target instanceof HTMLElement ? target : target?.parentElement ?? null;
  while (node && node !== boundary) {
    if (node.scrollTop > 0 && node.scrollHeight > node.clientHeight) {
      const style = window.getComputedStyle(node);
      if (
        style.overflowY === "auto" ||
        style.overflowY === "scroll" ||
        style.overflowY === "overlay"
      ) {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

function isDragExcludedTarget(target: HTMLElement | null): boolean {
  if (!target) return false;
  return Boolean(
    target.closest(
      'button, a, input, textarea, select, [contenteditable="true"], [contenteditable=""], [role="slider"], [data-no-sheet-drag]'
    )
  );
}

/**
 * Resolves whether a sheet drag gesture should engage, cancel (horizontal swipe or scrolled), or wait.
 */
export function resolveSheetDragIntent(
  dx: number,
  dy: number,
  scrollTop: number,
  slop = 6
): "engage" | "cancel" | "wait" {
  if (scrollTop > 0 || dy < -slop) return "cancel";
  const absX = Math.abs(dx);
  if (absX > slop + 4 && absX >= Math.abs(dy)) return "cancel";
  if (dy > slop && dy > absX * 1.15) return "engage";
  return "wait";
}

export interface UseSheetDragDismissOptions {
  open: boolean;
  onClose: () => void;
  scrollRef?: RefObject<HTMLElement | null>;
  enabled?: boolean;
  mobileOnly?: boolean;
  distanceThreshold?: number;
  velocityThreshold?: number;
}

export function useSheetDragDismiss({
  open,
  onClose,
  scrollRef,
  enabled = true,
  mobileOnly = true,
  distanceThreshold = DEFAULT_DISMISS_DISTANCE,
  velocityThreshold = DEFAULT_DISMISS_VELOCITY,
}: UseSheetDragDismissOptions) {
  const [offsetY, setOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);
  const [isSnapping, setIsSnapping] = useState(false);
  const [hasDragged, setHasDragged] = useState(false);

  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const snapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragRef = useRef<{
    active: boolean;
    engaged: boolean;
    fromHandle: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
  }>({
    active: false,
    engaged: false,
    fromHandle: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastY: 0,
    lastTime: 0,
    velocityY: 0,
  });

  const reset = useCallback(() => {
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
    if (snapTimerRef.current) {
      clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }
    dragRef.current.active = false;
    dragRef.current.engaged = false;
    dragRef.current.fromHandle = false;
    dragRef.current.pointerId = -1;
    dragRef.current.velocityY = 0;
    setIsDragging(false);
    setIsDismissing(false);
    setIsSnapping(false);
    setHasDragged(false);
    setOffsetY(0);
  }, []);

  useEffect(() => {
    reset();
  }, [open, reset]);

  useEffect(() => {
    return () => {
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
      if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
    };
  }, []);

  const beginDrag = useCallback(
    (e: ReactPointerEvent<HTMLElement>, fromHandle: boolean) => {
      if (!enabled || isDismissing) return;
      if (mobileOnly && !isMobileViewport()) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;

      // Never hijack pointer interactions starting on buttons, links, sliders, or form controls
      const target = e.target as HTMLElement | null;
      if (isDragExcludedTarget(target)) {
        return;
      }

      if (!fromHandle) {
        const scrollTop = scrollRef?.current?.scrollTop ?? 0;
        if (scrollTop > 0 || findScrolledAncestor(target, scrollRef?.current ?? e.currentTarget)) {
          return;
        }
      }

      const now = performance.now();
      dragRef.current = {
        active: true,
        engaged: fromHandle,
        fromHandle,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastY: e.clientY,
        lastTime: now,
        velocityY: 0,
      };
      if (snapTimerRef.current) {
        clearTimeout(snapTimerRef.current);
        snapTimerRef.current = null;
        setIsSnapping(false);
      }

      if (fromHandle) {
        setIsDragging(true);
        setHasDragged(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore capture failures
        }
      }
    },
    [enabled, isDismissing, mobileOnly, scrollRef]
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      const state = dragRef.current;
      if (!state.active || state.pointerId !== e.pointerId) return;

      const rawDeltaX = e.clientX - state.startX;
      const rawDeltaY = e.clientY - state.startY;

      if (!state.engaged) {
        const scrollTop = scrollRef?.current?.scrollTop ?? 0;
        const intent = resolveSheetDragIntent(rawDeltaX, rawDeltaY, scrollTop);
        if (intent === "cancel") {
          // User is scrolling content normally or swiping horizontally
          state.active = false;
          return;
        }
        if (intent === "engage") {
          state.engaged = true;
          setIsDragging(true);
          setHasDragged(true);
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore capture failures
          }
        } else {
          return;
        }
      }

      const now = performance.now();
      const dt = Math.max(now - state.lastTime, 1);
      const instantVelocity = (e.clientY - state.lastY) / dt;
      state.velocityY = state.velocityY * 0.4 + instantVelocity * 0.6;
      state.lastY = e.clientY;
      state.lastTime = now;

      setOffsetY(computeDragOffset(rawDeltaY));
    },
    [scrollRef]
  );

  const finishDrag = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      const state = dragRef.current;
      if (!state.active || state.pointerId !== e.pointerId) return;

      const wasEngaged = state.engaged;
      const rawDeltaY = e.clientY - state.startY;
      const velocityY = state.velocityY;
      state.active = false;
      state.engaged = false;
      state.pointerId = -1;

      if (!wasEngaged) return;

      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore release failures
      }

      if (shouldDismissSheet(rawDeltaY, velocityY, { distanceThreshold, velocityThreshold })) {
        setIsDragging(false);
        if (prefersReducedMotion()) {
          setOffsetY(0);
          onClose();
          return;
        }
        setIsDismissing(true);
        setOffsetY(Math.max(window.innerHeight * 0.85, 420));
        dismissTimerRef.current = setTimeout(() => {
          dismissTimerRef.current = null;
          onClose();
        }, 190);
      } else {
        setIsDragging(false);
        setOffsetY(0);
        if (!prefersReducedMotion()) {
          if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
          setIsSnapping(true);
          snapTimerRef.current = setTimeout(() => {
            snapTimerRef.current = null;
            setIsSnapping(false);
          }, SHEET_SNAP_BACK_MS);
        }
      }
    },
    [distanceThreshold, onClose, velocityThreshold]
  );

  const reduced = prefersReducedMotion();
  const hasOffset = offsetY !== 0 || isDragging || isDismissing || isSnapping;

  const sheetStyle: CSSProperties | undefined =
    hasOffset || hasDragged
      ? {
          animation: "none",
          ...(hasOffset
            ? {
                transform: `translate3d(0, ${offsetY}px, 0)`,
                transition:
                  isDragging || reduced
                    ? "none"
                    : isDismissing
                      ? "transform 190ms cubic-bezier(0.32, 0.72, 0, 1)"
                      : `transform ${SHEET_SNAP_BACK_MS}ms cubic-bezier(0.16, 1, 0.3, 1)`,
                willChange: "transform",
              }
            : {}),
        }
      : undefined;

  const backdropStyle: CSSProperties | undefined = hasOffset
    ? {
        opacity: isDismissing ? 0 : computeBackdropOpacity(offsetY),
        transition:
          isDragging || reduced
            ? "none"
            : `opacity ${SHEET_SNAP_BACK_MS}ms cubic-bezier(0.16, 1, 0.3, 1)`,
      }
    : undefined;

  return {
    offsetY,
    isDragging,
    isDismissing,
    isSnapping,
    sheetStyle,
    backdropStyle,
    handleProps: {
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => beginDrag(e, true),
      onPointerMove,
      onPointerUp: finishDrag,
      onPointerCancel: finishDrag,
      style: { touchAction: "none" } as CSSProperties,
    },
    sheetProps: {
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => beginDrag(e, false),
      onPointerMove,
      onPointerUp: finishDrag,
      onPointerCancel: finishDrag,
    },
  };
}
