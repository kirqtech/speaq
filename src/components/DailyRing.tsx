"use client";

interface DailyRingProps {
  count: number;
  goal: number;
  size?: number;
  showLabel?: boolean;
  label?: string;
  className?: string;
  onClick?: () => void;
}

export function DailyRing({
  count,
  goal,
  size = 24,
  showLabel = false,
  label = "Daily goal",
  className = "",
  onClick,
}: DailyRingProps) {
  const safeGoal = Math.max(1, goal);
  const clampedCount = Math.max(0, count);
  const ratio = Math.min(1, clampedCount / safeGoal);
  const radius = 9.5;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - ratio);
  const reached = clampedCount >= safeGoal;
  const ariaText = `${label}: ${clampedCount} of ${safeGoal} cards${reached ? " (complete)" : ""}`;

  const ringSvg = (
    <svg
      className="daily-ring-svg shrink-0"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
    >
      <circle className="daily-ring-track" cx="12" cy="12" r={radius} />
      <circle
        className="daily-ring-progress"
        cx="12"
        cy="12"
        r={radius}
        strokeDasharray={circumference.toFixed(2)}
        strokeDashoffset={offset.toFixed(2)}
      />
    </svg>
  );

  const labelEl = showLabel ? (
    <span
      className={`font-mono text-[11px] font-medium tabular-nums tracking-tight ${
        reached ? "text-[var(--correct-strong)]" : "text-[var(--text-soft)]"
      }`}
    >
      {clampedCount}
      <span className="text-[var(--faint)]">/{safeGoal}</span>
    </span>
  ) : null;

  const baseClasses = `group relative inline-flex touch-manipulation items-center justify-center rounded-full border bg-[var(--panel)] transition-colors ${
    reached
      ? "is-goal-reached border-[var(--correct-line)]"
      : "border-[var(--border)] hover:border-[var(--border-hover)]"
  } ${showLabel ? "min-h-[40px] gap-2 px-3" : "h-10 w-10 p-0"} ${className}`;

  if (!onClick) {
    return (
      <div
        role="progressbar"
        aria-label={ariaText}
        aria-valuemin={0}
        aria-valuemax={safeGoal}
        aria-valuenow={Math.min(clampedCount, safeGoal)}
        title={`${label}: ${clampedCount} / ${safeGoal}`}
        className={baseClasses}
        style={{ boxShadow: "var(--mid-shadow)" }}
      >
        {ringSvg}
        {labelEl}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaText}
      title={`${label}: ${clampedCount} / ${safeGoal}`}
      className={`${baseClasses} active:scale-95`}
      style={{ boxShadow: "var(--mid-shadow)" }}
    >
      {ringSvg}
      {labelEl}
      {!showLabel && (
        <span className="pointer-events-none absolute top-[calc(100%+6px)] left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-full border border-[var(--border)] bg-[var(--bg-elevated)]/95 px-2.5 py-0.5 font-mono text-[10px] tabular-nums text-[var(--text)] opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
          {clampedCount} / {safeGoal}
        </span>
      )}
    </button>
  );
}
