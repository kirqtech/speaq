"use client";

import { RefreshCw } from "lucide-react";
import type { PullToRefreshState } from "@/hooks/usePullToRefresh";
import { cx } from "./cx";

export interface PullToRefreshIndicatorProps {
  state: PullToRefreshState;
  pullDistance: number;
  progress: number;
  reducedMotion?: boolean;
  className?: string;
}

/**
 * Quiet matte-satin pull-to-refresh indicator styled purely with Speaq design tokens.
 * Respects `prefers-reduced-motion` (no spinning/bouncing when enabled).
 */
export function PullToRefreshIndicator({
  state,
  pullDistance,
  progress,
  reducedMotion = false,
  className,
}: PullToRefreshIndicatorProps) {
  const visible = state === "refreshing" || pullDistance > 4;
  if (!visible) return null;

  const isRefreshing = state === "refreshing";
  const isReady = state === "ready";
  const clampedProgress = Math.max(0, Math.min(1, progress));
  const translateY = Math.min(Math.max(pullDistance - 16, 0), 56);
  const rotationDeg = reducedMotion || isRefreshing ? 0 : Math.round(clampedProgress * 210);

  const label = isRefreshing
    ? "Refreshing"
    : isReady
      ? "Release to refresh"
      : "Pull to refresh";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cx(
        "pointer-events-none fixed left-1/2 top-[calc(env(safe-area-inset-top,0px)+0.55rem)] z-40 -translate-x-1/2",
        className
      )}
      style={{
        transform: reducedMotion
          ? "translate3d(-50%, 8px, 0)"
          : `translate3d(-50%, ${translateY}px, 0)`,
        opacity: isRefreshing ? 1 : Math.min(1, 0.25 + clampedProgress * 0.85),
        transition:
          state === "pulling" || state === "ready" || reducedMotion
            ? "none"
            : "transform 200ms cubic-bezier(0.16, 1, 0.3, 1), opacity 180ms ease",
      }}
    >
      <div
        className={cx(
          "inline-flex h-10 items-center gap-2 rounded-full border px-3.5 text-[0.76rem] font-medium backdrop-blur-md",
          "bg-[var(--panel-raised)] text-[var(--text-soft)]",
          isReady || isRefreshing
            ? "border-[var(--accent-line)] text-[var(--accent-strong)]"
            : "border-[var(--border-strong)]"
        )}
        style={{
          boxShadow: "0 8px 24px -10px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(245, 241, 234, 0.08)",
        }}
      >
        <RefreshCw
          aria-hidden="true"
          className={cx(
            "h-3.5 w-3.5 shrink-0",
            isReady || isRefreshing ? "text-[var(--accent-strong)]" : "text-[var(--muted)]",
            isRefreshing && !reducedMotion && "motion-safe:animate-spin"
          )}
          style={
            !isRefreshing && !reducedMotion
              ? { transform: `rotate(${rotationDeg}deg)` }
              : undefined
          }
        />
        <span className="whitespace-nowrap">{label}</span>
      </div>
    </div>
  );
}
