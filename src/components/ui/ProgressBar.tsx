import { cx } from "./cx";

export type ProgressTone = "accent" | "correct" | "warn" | "note" | "voice";
export type ProgressSize = "sm" | "md" | "lg";

const FILL_BACKGROUNDS: Record<ProgressTone, string> = {
  accent: "linear-gradient(90deg, var(--accent) 0%, var(--accent-strong) 100%)",
  correct: "linear-gradient(90deg, var(--correct) 0%, var(--correct-strong) 100%)",
  warn: "var(--warn)",
  note: "var(--note)",
  voice: "var(--voice)",
};

const TRACK_HEIGHTS: Record<ProgressSize, string> = {
  sm: "h-[3px]",
  md: "h-[4px]",
  lg: "h-2",
};

export interface ProgressBarProps {
  /** Value from 0 to 100. */
  value: number;
  tone?: ProgressTone;
  size?: ProgressSize;
  ariaLabel?: string;
  className?: string;
}

export function ProgressBar({
  value,
  tone = "accent",
  size = "md",
  ariaLabel,
  className,
}: ProgressBarProps) {
  const clamped = Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;

  return (
    <div
      className={cx("progress-track", TRACK_HEIGHTS[size], className)}
      role={ariaLabel ? "progressbar" : undefined}
      aria-label={ariaLabel}
      aria-valuenow={ariaLabel ? Math.round(clamped) : undefined}
      aria-valuemin={ariaLabel ? 0 : undefined}
      aria-valuemax={ariaLabel ? 100 : undefined}
    >
      <div
        className="progress-fill"
        style={{
          width: `${clamped}%`,
          background: FILL_BACKGROUNDS[tone],
        }}
      />
    </div>
  );
}
