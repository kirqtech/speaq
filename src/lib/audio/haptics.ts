export type HapticPattern =
  | "tap"
  | "select"
  | "tile"
  | "toggle"
  | "correct"
  | "streak"
  | "wrong"
  | "complete"
  | "dismiss"
  | "detent";

const HAPTIC_PATTERNS: Record<HapticPattern, number | number[]> = {
  detent: 6,
  dismiss: 7,
  tap: 8,
  select: 10,
  tile: 12,
  toggle: 14,
  correct: [14, 38, 22],
  streak: [12, 32, 18, 32, 28],
  wrong: [26, 42, 18],
  complete: [16, 45, 20, 45, 28, 55, 42],
};

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/**
 * Returns true when the current runtime exposes the Vibration API.
 * Safe during SSR.
 */
export function canVibrate(): boolean {
  return (
    typeof navigator !== "undefined" && typeof navigator.vibrate === "function"
  );
}

/**
 * Triggers a tuned tactile vibration pattern when supported and permitted.
 * Automatically suppresses haptics when `prefers-reduced-motion: reduce` is active.
 */
export function triggerHaptic(pattern: HapticPattern, enabled = true): boolean {
  if (!enabled || !canVibrate() || prefersReducedMotion()) {
    return false;
  }
  try {
    const vibration = HAPTIC_PATTERNS[pattern];
    return Boolean(navigator.vibrate(vibration));
  } catch {
    return false;
  }
}
