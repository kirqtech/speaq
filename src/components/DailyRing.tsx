"use client";

interface DailyRingProps {
  count: number;
  goal: number;
  size?: number;
  onClick?: () => void;
}

export function DailyRing({ count, goal, size = 24, onClick }: DailyRingProps) {
  const safeGoal = Math.max(1, goal);
  const ratio = Math.max(0, Math.min(1, count / safeGoal));
  const radius = 9;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - ratio);
  const reached = count >= safeGoal;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Daily goal: ${count} of ${safeGoal} cards`}
      title={`Daily goal: ${count} / ${safeGoal}`}
      className={`group relative inline-flex items-center justify-center rounded-full border border-[var(--mid-border)] bg-[var(--mid-surface)] p-0 transition-colors hover:border-[var(--border-hover)] active:scale-95 ${
        reached ? "is-goal-reached border-[var(--accent-line)]" : ""
      }`}
      style={{ width: "2.25rem", height: "2.25rem", boxShadow: "var(--mid-shadow)" }}
    >
      <svg
        className="daily-ring-svg"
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
      <span className="pointer-events-none absolute top-[calc(100%+6px)] left-1/2 z-40 -translate-x-1/2 rounded-full border border-[var(--border-glass)] bg-[var(--bg-elevated)]/95 px-2 py-0.5 font-mono text-[10px] tabular-nums text-[var(--text)] opacity-0 shadow-lg transition-opacity group-hover:opacity-100 whitespace-nowrap">
        {count} / {safeGoal}
      </span>
    </button>
  );
}
