import type { HTMLAttributes } from "react";
import { cx } from "./cx";

export interface HeroSurfaceProps extends HTMLAttributes<HTMLElement> {
  /** Subtle geometric dialect lattice overlay (default true). */
  lattice?: boolean;
  as?: "section" | "div" | "article";
}

export function HeroSurface({
  lattice = true,
  as: Tag = "section",
  className,
  children,
  ...props
}: HeroSurfaceProps) {
  return (
    <Tag
      className={cx(
        "hero-surface overflow-hidden p-5 sm:p-7",
        lattice && "hero-lattice",
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export interface SurfaceCardProps extends HTMLAttributes<HTMLElement> {
  as?: "section" | "div" | "article";
}

export function SurfaceCard({
  as: Tag = "section",
  className,
  children,
  ...props
}: SurfaceCardProps) {
  return (
    <Tag className={cx("surface-card p-5 sm:p-6", className)} {...props}>
      {children}
    </Tag>
  );
}

export type TonalCellTone =
  | "default"
  | "quiet"
  | "accent"
  | "correct"
  | "warn"
  | "note"
  | "voice"
  | "error";

const TONAL_CELL_CLASSES: Record<TonalCellTone, string> = {
  default: "border border-[var(--border)] bg-white/[0.03]",
  quiet: "bg-white/[0.025]",
  accent: "border border-[var(--accent-line)] bg-[var(--accent-soft)]",
  correct: "border border-[var(--correct-line)] bg-[var(--correct-soft)]",
  warn: "border border-[var(--warn-line)] bg-[var(--warn-soft)]",
  note: "border border-[var(--note-line)] bg-[var(--note-soft)]",
  voice: "border border-[var(--voice-line)] bg-[var(--voice-soft)]",
  error: "border border-[var(--error-line)] bg-[var(--error-soft)]",
};

export interface TonalCellProps extends HTMLAttributes<HTMLDivElement> {
  tone?: TonalCellTone;
}

export function TonalCell({
  tone = "default",
  className,
  children,
  ...props
}: TonalCellProps) {
  return (
    <div
      className={cx("rounded-xl px-3.5 py-3", TONAL_CELL_CLASSES[tone], className)}
      {...props}
    >
      {children}
    </div>
  );
}
