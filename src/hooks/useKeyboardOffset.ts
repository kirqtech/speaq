"use client";

import { useEffect, useState } from "react";

export const KEYBOARD_OPEN_THRESHOLD_PX = 60;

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
 * Tracks window.visualViewport resize/scroll events to expose `--kb-offset` px
 * CSS variable and `data-kb-open="true"` attribute on `document.documentElement`.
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
    let prevOffset = -1;
    let prevOpen = false;

    const apply = () => {
      rafId = null;
      const innerH = window.innerHeight;
      const next = vv
        ? computeKeyboardOffset(innerH, vv.height, vv.offsetTop)
        : { offset: 0, isOpen: false };

      if (next.offset !== prevOffset || next.isOpen !== prevOpen) {
        prevOffset = next.offset;
        prevOpen = next.isOpen;
        html.style.setProperty("--kb-offset", `${next.offset}px`);
        if (next.isOpen) {
          html.setAttribute("data-kb-open", "true");
        } else {
          html.removeAttribute("data-kb-open");
        }
        setState(next);
      }
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(apply);
    };

    apply();
    vv?.addEventListener("resize", schedule);
    vv?.addEventListener("scroll", schedule);
    window.addEventListener("resize", schedule);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      vv?.removeEventListener("resize", schedule);
      vv?.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      html.style.setProperty("--kb-offset", "0px");
      html.removeAttribute("data-kb-open");
    };
  }, []);

  return state;
}
