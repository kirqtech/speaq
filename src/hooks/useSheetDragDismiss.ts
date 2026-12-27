"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type RefObject } from "react";

export const DEFAULT_DISMISS_DISTANCE = 96;
export const DEFAULT_DISMISS_VELOCITY = 0.5; // px/ms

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

  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragRef = useRef<{
    active: boolean;
    engaged: boolean;
    fromHandle: boolean;
    pointerId: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
  }>({
    active: false,
    engaged: false,
    fromHandle: false,
    pointerId: -1,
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
    dragRef.current.active = false;
    dragRef.current.engaged = false;
    dragRef.current.fromHandle = false;
    dragRef.current.pointerId = -1;
    dragRef.current.velocityY = 0;
    setIsDragging(false);
    setIsDismissing(false);
    setOffsetY(0);
  }, []);

  useEffect(() => {
    reset();
  }, [open, reset]);

  useEffect(() => {
    return () => {
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
  }, []);

  const beginDrag = useCallback(
    (e: ReactPointerEvent<HTMLElement>, fromHandle: boolean) => {
      if (!enabled || isDismissing) return;
      if (mobileOnly && !isMobileViewport()) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;

      // Never hijack pointer interactions starting on buttons, links, or form controls
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, a, input, textarea, select, [data-no-sheet-drag]")) {
        return;
      }

      if (!fromHandle) {
        const scrollTop = scrollRef?.current?.scrollTop ?? 0;
        if (scrollTop > 0) return;
      }

      const now = performance.now();
      dragRef.current = {
        active: true,
        engaged: fromHandle,
        fromHandle,
        pointerId: e.pointerId,
        startY: e.clientY,
        lastY: e.clientY,
        lastTime: now,
        velocityY: 0,
      };
      if (fromHandle) {
        setIsDragging(true);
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

      const rawDeltaY = e.clientY - state.startY;

      if (!state.engaged) {
        const scrollTop = scrollRef?.current?.scrollTop ?? 0;
        if (scrollTop > 0 || rawDeltaY < -6) {
          // User is scrolling content normally
          state.active = false;
          return;
        }
        if (rawDeltaY > 6) {
          state.engaged = true;
          setIsDragging(true);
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
      }
    },
    [distanceThreshold, onClose, velocityThreshold]
  );

  const reduced = prefersReducedMotion();
  const hasOffset = offsetY !== 0 || isDragging || isDismissing;

  const sheetStyle: CSSProperties | undefined = hasOffset
    ? {
        transform: `translate3d(0, ${offsetY}px, 0)`,
        transition:
          isDragging || reduced
            ? "none"
            : isDismissing
              ? "transform 190ms cubic-bezier(0.32, 0.72, 0, 1)"
              : "transform 240ms cubic-bezier(0.16, 1, 0.3, 1)",
        willChange: "transform",
      }
    : undefined;

  const backdropStyle: CSSProperties | undefined = hasOffset
    ? {
        opacity: isDismissing ? 0 : computeBackdropOpacity(offsetY),
        transition:
          isDragging || reduced
            ? "none"
            : "opacity 200ms cubic-bezier(0.16, 1, 0.3, 1)",
      }
    : undefined;

  return {
    offsetY,
    isDragging,
    isDismissing,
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
