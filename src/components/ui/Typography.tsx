import type { HTMLAttributes } from "react";
import { cx } from "./cx";

export interface PageHeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: "h1" | "h2";
}

export function PageHeading({
  as: Tag = "h1",
  className,
  children,
  ...props
}: PageHeadingProps) {
  return (
    <Tag
      className={cx(
        "font-display-serif m-0 text-balance break-words text-[clamp(1.85rem,7.5vw,2.45rem)] font-medium leading-[1.08] text-[var(--text)]",
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export type SectionTitleSize = "sm" | "md" | "lg";

const SECTION_TITLE_SIZES: Record<SectionTitleSize, string> = {
  sm: "text-[1.18rem] leading-snug",
  md: "text-[1.35rem] leading-[1.15]",
  lg: "text-[1.65rem] leading-[1.14] sm:text-[2.15rem]",
};

export interface SectionTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: "h2" | "h3" | "h4";
  size?: SectionTitleSize;
}

export function SectionTitle({
  as: Tag = "h2",
  size = "md",
  className,
  children,
  ...props
}: SectionTitleProps) {
  return (
    <Tag
      className={cx(
        "font-display-serif m-0 text-balance font-medium text-[var(--text)]",
        SECTION_TITLE_SIZES[size],
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export type SemanticTone =
  | "default"
  | "muted"
  | "accent"
  | "correct"
  | "note"
  | "voice"
  | "warn"
  | "error";

const TONE_TEXT_CLASSES: Record<SemanticTone, string> = {
  default: "text-[var(--text)]",
  muted: "text-[var(--muted)]",
  accent: "text-[var(--accent-strong)]",
  correct: "text-[var(--correct-strong)]",
  note: "text-[var(--note)]",
  voice: "text-[var(--voice)]",
  warn: "text-[var(--warn)]",
  error: "text-[var(--error-strong)]",
};

export interface EyebrowProps extends HTMLAttributes<HTMLParagraphElement> {
  tone?: SemanticTone;
  /** Uppercase tracked kicker vs quiet sentence-case metadata eyebrow. */
  variant?: "kicker" | "sentence";
}

export function Eyebrow({
  tone = "muted",
  variant = "kicker",
  className,
  children,
  ...props
}: EyebrowProps) {
  return (
    <p
      className={cx(
        "m-0 font-medium",
        variant === "kicker"
          ? "text-[11px] uppercase tracking-[0.12em]"
          : "text-[12px] tracking-[0.02em]",
        TONE_TEXT_CLASSES[tone],
        className
      )}
      {...props}
    >
      {children}
    </p>
  );
}

export type MetricValueSize = "sm" | "md" | "lg";

const METRIC_SIZES: Record<MetricValueSize, string> = {
  sm: "text-[1.1rem] sm:text-[1.15rem]",
  md: "text-[2rem] sm:text-[2.25rem]",
  lg: "text-[2.4rem] sm:text-[2.75rem]",
};

export interface MetricValueProps extends HTMLAttributes<HTMLElement> {
  size?: MetricValueSize;
  tone?: SemanticTone;
  as?: "span" | "strong" | "div";
}

export function MetricValue({
  size = "md",
  tone = "default",
  as: Tag = "strong",
  className,
  children,
  ...props
}: MetricValueProps) {
  return (
    <Tag
      className={cx(
        "font-display-serif font-medium leading-[1.08] tabular-nums",
        METRIC_SIZES[size],
        TONE_TEXT_CLASSES[tone],
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}
