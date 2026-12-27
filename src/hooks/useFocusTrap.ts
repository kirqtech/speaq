"use client";

import { useEffect, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function isElementVisible(el: HTMLElement): boolean {
  if (el.hidden) return false;
  if (el.getAttribute("aria-hidden") === "true") return false;
  if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") {
      return false;
    }
  }
  return true;
}

/**
 * Returns all visible, enabled, tabbable descendants of `container`.
 */
export function getFocusableElements(
  container: Pick<HTMLElement, "querySelectorAll"> | null
): HTMLElement[] {
  if (!container) return [];
  const candidates = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return candidates.filter((el) => {
    if (el.hasAttribute("disabled")) return false;
    if (el.tabIndex < 0) return false;
    if (!isElementVisible(el)) return false;
    return true;
  });
}

/**
 * Pure helper computing where Tab / Shift+Tab should wrap within a dialog.
 * Returns `null` when focus should proceed normally inside the list (or when empty).
 */
export function computeNextTrapTarget<T>(
  elements: readonly T[],
  activeEl: T | null,
  shiftKey: boolean
): T | null {
  if (elements.length === 0) return null;
  const first = elements[0];
  const last = elements[elements.length - 1];
  if (first === undefined || last === undefined) return null;

  const index = activeEl !== null ? elements.indexOf(activeEl) : -1;
  if (index === -1) {
    return shiftKey ? last : first;
  }
  if (shiftKey && index === 0) {
    return last;
  }
  if (!shiftKey && index === elements.length - 1) {
    return first;
  }
  return null;
}

/**
 * Lightweight focus trap for modal dialogs and drawers.
 * - Saves `document.activeElement` when `active` flips to `true`.
 * - Moves focus into `containerRef` (`preventScroll: true`).
 * - Wraps `Tab` / `Shift+Tab` within visible focusable descendants.
 * - Restores focus to the saved opener on close/unmount (if still connected).
 */
export function useFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean
): void {
  useEffect(() => {
    if (!active || typeof document === "undefined") return;

    const opener =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusInitial = () => {
      const container = containerRef.current;
      if (!container) return;
      if (container.contains(document.activeElement)) return;
      const focusables = getFocusableElements(container);
      const target = focusables[0] ?? container;
      target.focus({ preventScroll: true });
    };

    const rafId =
      typeof window !== "undefined" && typeof window.requestAnimationFrame === "function"
        ? window.requestAnimationFrame(focusInitial)
        : null;
    if (rafId === null) {
      focusInitial();
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const container = containerRef.current;
      if (!container) return;

      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        e.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }

      const activeEl =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const next = computeNextTrapTarget(focusables, activeEl, e.shiftKey);
      if (next) {
        e.preventDefault();
        next.focus({ preventScroll: true });
      }
    };

    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      if (
        rafId !== null &&
        typeof window !== "undefined" &&
        typeof window.cancelAnimationFrame === "function"
      ) {
        window.cancelAnimationFrame(rafId);
      }
      document.removeEventListener("keydown", onKeyDown, true);
      if (opener && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [containerRef, active]);
}
