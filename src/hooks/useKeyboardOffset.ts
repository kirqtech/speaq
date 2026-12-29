"use client";

import { useEffect, useState } from "react";

export const KEYBOARD_OPEN_THRESHOLD_PX = 60;
export const LAYOUT_SHRINK_THRESHOLD_PX = 120;

export interface ViewportKeyboardMetrics {
  offset: number;
  isOpen: boolean;
  vvHeight: number;
  vvOffsetTop: number;
}

/**
 * Computes the soft-keyboard inset in CSS pixels from window.innerHeight and
 * visualViewport dimensions. Small deltas (< 60px, e.g. mobile URL bar collapse)
 * are treated as closed (0).
 */
export function computeKeyboardOffset(
  innerHeight: number,
  visualHeight: number,
  visualOffsetTop = 0,
  threshold = KEYBOARD_OPEN_THRESHOLD_PX
): { offset: number; isOpen: boolean } {
  const raw = Math.round(innerHeight - visualHeight - visualOffsetTop);
  if (raw < threshold) {
    return { offset: 0, isOpen: false };
  }
  return { offset: raw, isOpen: true };
}

/**
 * Computes keyboard state + live visual-viewport geometry without double-counting
 * when mobile browsers use `resizes-content` (where window.innerHeight shrinks
 * alongside visualViewport.height).
 */
export function computeViewportMetrics({
  innerHeight,
  baselineInnerHeight,
  visualHeight,
  visualOffsetTop = 0,
  isEditableFocused = false,
  isMobileViewport = true,
  threshold = KEYBOARD_OPEN_THRESHOLD_PX,
  layoutShrinkThreshold = LAYOUT_SHRINK_THRESHOLD_PX,
}: {
  innerHeight: number;
  baselineInnerHeight: number;
  visualHeight: number;
  visualOffsetTop?: number;
  isEditableFocused?: boolean;
  isMobileViewport?: boolean;
  threshold?: number;
  layoutShrinkThreshold?: number;
}): ViewportKeyboardMetrics {
  const vvHeight = Math.max(0, Math.round(visualHeight));
  const vvOffsetTop = Math.max(0, Math.round(visualOffsetTop));
  const visualDelta = computeKeyboardOffset(innerHeight, vvHeight, vvOffsetTop, threshold);

  if (visualDelta.isOpen) {
    return {
      offset: visualDelta.offset,
      isOpen: true,
      vvHeight,
      vvOffsetTop,
    };
  }

  // Fallback for `resizes-content` mode where layout viewport already shrank:
  // report `isOpen: true` for compact flex layout, but keep `offset: 0` so fixed
  // elements are never pushed upward twice.
  const layoutShrink = Math.round(baselineInnerHeight - innerHeight);
  if (isEditableFocused && isMobileViewport && layoutShrink >= layoutShrinkThreshold) {
    return {
      offset: 0,
      isOpen: true,
      vvHeight: vvHeight || Math.max(0, Math.round(innerHeight)),
      vvOffsetTop,
    };
  }

  return {
    offset: 0,
    isOpen: false,
    vvHeight: vvHeight || Math.max(0, Math.round(innerHeight)),
    vvOffsetTop,
  };
}

function isEditableElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "TEXTAREA") return true;
  if (tag === "INPUT") {
    const type = (el as HTMLInputElement).type?.toLowerCase();
    return type !== "checkbox" && type !== "radio" && type !== "button" && type !== "submit";
  }
  return (el as HTMLElement).isContentEditable;
}

/**
 * Tracks window.visualViewport resize/scroll events to expose `--kb-offset`,
 * `--vv-height`, `--vv-offset-top` CSS variables and `data-kb-open="true"`
 * attribute on `document.documentElement`.
 */
export function useKeyboardOffset(): { offset: number; isOpen: boolean } {
  const [state, setState] = useState<{ offset: number; isOpen: boolean }>({
    offset: 0,
    isOpen: false,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const html = document.documentElement;
    const vv = window.visualViewport;
    let rafId: number | null = null;
    let followUpTimer: number | null = null;
    let lateSettleTimer: number | null = null;
    let prevOffset = -1;
    let prevOpen = false;
    let prevVvHeight = -1;
    let prevVvOffsetTop = -1;
    let baselineInnerHeight = window.innerHeight;
    let lastInnerWidth = window.innerWidth;

    const apply = () => {
      rafId = null;
      const innerH = window.innerHeight;
      const innerW = window.innerWidth;
      const editableFocused = isEditableElement(document.activeElement);
      const isMobile =
        innerW < 768 ||
        Boolean(window.matchMedia?.("(pointer: coarse)")?.matches);

      // Reset baseline on orientation change or whenever keyboard is closed
      if (Math.abs(innerW - lastInnerWidth) > 80) {
        lastInnerWidth = innerW;
        baselineInnerHeight = innerH;
      } else if (!editableFocused) {
        baselineInnerHeight = Math.max(baselineInnerHeight, innerH);
      } else if (innerH > baselineInnerHeight) {
        baselineInnerHeight = innerH;
      }

      const next = computeViewportMetrics({
        innerHeight: innerH,
        baselineInnerHeight,
        visualHeight: vv ? vv.height : innerH,
        visualOffsetTop: vv ? vv.offsetTop : 0,
        isEditableFocused: editableFocused,
        isMobileViewport: isMobile,
      });

      if (next.vvHeight !== prevVvHeight) {
        prevVvHeight = next.vvHeight;
        html.style.setProperty("--vv-height", `${next.vvHeight}px`);
      }
      if (next.vvOffsetTop !== prevVvOffsetTop) {
        prevVvOffsetTop = next.vvOffsetTop;
        html.style.setProperty("--vv-offset-top", `${next.vvOffsetTop}px`);
      }
      if (next.offset !== prevOffset || next.isOpen !== prevOpen) {
        prevOffset = next.offset;
        prevOpen = next.isOpen;
        html.style.setProperty("--kb-offset", `${next.offset}px`);
        if (next.isOpen) {
          html.setAttribute("data-kb-open", "true");
        } else {
          html.removeAttribute("data-kb-open");
        }
        setState({ offset: next.offset, isOpen: next.isOpen });
      }
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(apply);
    };

    const scheduleWithSettle = () => {
      schedule();
      if (followUpTimer !== null) window.clearTimeout(followUpTimer);
      if (lateSettleTimer !== null) window.clearTimeout(lateSettleTimer);
      followUpTimer = window.setTimeout(() => {
        followUpTimer = null;
        schedule();
      }, 280);
      lateSettleTimer = window.setTimeout(() => {
        lateSettleTimer = null;
        schedule();
      }, 480);
    };

    apply();
    vv?.addEventListener("resize", schedule);
    vv?.addEventListener("scroll", schedule);
    window.addEventListener("resize", schedule);
    document.addEventListener("focusin", scheduleWithSettle);
    document.addEventListener("focusout", scheduleWithSettle);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (followUpTimer !== null) window.clearTimeout(followUpTimer);
      if (lateSettleTimer !== null) window.clearTimeout(lateSettleTimer);
      vv?.removeEventListener("resize", schedule);
      vv?.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("focusin", scheduleWithSettle);
      document.removeEventListener("focusout", scheduleWithSettle);
      html.style.setProperty("--kb-offset", "0px");
      html.style.removeProperty("--vv-height");
      html.style.removeProperty("--vv-offset-top");
      html.removeAttribute("data-kb-open");
    };
  }, []);

  return state;
}
