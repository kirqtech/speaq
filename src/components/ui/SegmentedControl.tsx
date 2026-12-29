"use client";

import type { ReactNode } from "react";
import { cx } from "./cx";

export interface SegmentedItem<T extends string> {
  id: T;
  label: ReactNode;
  count?: number;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string> {
  items: ReadonlyArray<SegmentedItem<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  /** `"track"` uses the elevated pill rail; `"quiet"` matches PathView filter pills. */
  variant?: "track" | "quiet";
  fullWidth?: boolean;
  className?: string;
}

export function SegmentedControl<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  variant = "track",
  fullWidth = false,
  className,
}: SegmentedControlProps<T>) {
  if (variant === "quiet") {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={cx(
          "inline-flex items-center gap-1 overflow-x-auto",
          fullWidth && "flex w-full",
          className
        )}
      >
        {items.map((item) => {
          const active = item.id === value;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={item.disabled}
              onClick={() => onChange(item.id)}
              className={cx(
                "inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[40px]",
                fullWidth && "flex-1",
                active
                  ? "bg-white/[0.08] text-[var(--text)]"
                  : "bg-transparent text-[var(--muted)] hover:bg-white/[0.03] hover:text-[var(--text-soft)]"
              )}
            >
              <span>{item.label}</span>
              {typeof item.count === "number" && (
                <span className="text-[11px] tabular-nums opacity-70">{item.count}</span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cx("mode-tabs", fullWidth && "flex w-full", className)}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={item.disabled}
            onClick={() => onChange(item.id)}
            className={cx(
              "mode-tab min-h-[44px] justify-center sm:min-h-[38px]",
              active && "is-active",
              fullWidth && "flex-1",
              item.disabled && "cursor-not-allowed opacity-45"
            )}
          >
            <span>{item.label}</span>
            {typeof item.count === "number" && (
              <span className="text-[11px] tabular-nums opacity-70">{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
