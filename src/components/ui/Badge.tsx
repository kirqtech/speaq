import type { HTMLAttributes } from "react";
import { cx } from "./cx";

export type BadgeTone =
  | "neutral"
  | "accent"
  | "correct"
  | "note"
  | "voice"
  | "warn"
  | "error";

export type BadgeSize = "xs" | "sm";

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: "border-[var(--border)] bg-white/[0.025] text-[var(--text-soft)]",
  accent: "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]",
  correct: "border-[var(--correct-line)] bg-[var(--correct-soft)] text-[var(--correct-strong)]",
  note: "border-[var(--note-line)] bg-[var(--note-soft)] text-[var(--note)]",
  voice: "border-[var(--voice-line)] bg-[var(--voice-soft)] text-[var(--voice)]",
  warn: "border-[var(--warn-line)] bg-[var(--warn-soft)] text-[var(--warn)]",
  error: "border-[var(--error-line)] bg-[var(--error-soft)] text-[var(--error-strong)]",
};

const BADGE_SIZES: Record<BadgeSize, string> = {
  xs: "px-2 py-0.5 text-[10px] uppercase tracking-[0.06em]",
  sm: "px-2.5 py-0.5 text-[11.5px] tracking-[0.01em]",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  size?: BadgeSize;
}

/**
 * Quiet semantic badge — strictly static (zero idle pulse, ping, or neon outer glow).
 */
export function Badge({
  tone = "neutral",
  size = "sm",
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center gap-1 rounded-full border font-medium leading-tight whitespace-nowrap",
        BADGE_TONES[tone],
        BADGE_SIZES[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
