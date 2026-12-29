import type { HTMLAttributes, ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cx } from "./cx";

export interface GroupedListProps extends HTMLAttributes<HTMLDivElement> {
  /** Render the top hairline border (disable when stacked directly under another GroupedList). */
  topBorder?: boolean;
  bottomBorder?: boolean;
}

export function GroupedList({
  topBorder = true,
  bottomBorder = true,
  className,
  children,
  ...props
}: GroupedListProps) {
  return (
    <div
      className={cx(
        "divide-y divide-[var(--border)]",
        topBorder && "border-t border-[var(--border)]",
        bottomBorder && "border-b border-[var(--border)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface ListRowProps {
  title: ReactNode;
  subtitle?: ReactNode;
  meta?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  onClick?: () => void;
  showChevron?: boolean;
  disabled?: boolean;
  className?: string;
}

export function ListRow({
  title,
  subtitle,
  meta,
  leading,
  trailing,
  onClick,
  showChevron = Boolean(onClick),
  disabled = false,
  className,
}: ListRowProps) {
  const content = (
    <>
      {leading && <span className="inline-flex shrink-0 items-center">{leading}</span>}
      <div className="min-w-0 flex-1">
        {meta && (
          <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[var(--muted)]">
            {meta}
          </div>
        )}
        <div
          className={cx(
            "truncate text-[0.92rem] font-semibold leading-snug text-[var(--text)]",
            Boolean(meta) && "mt-1"
          )}
        >
          {title}
        </div>
        {subtitle && (
          <div className="mt-0.5 truncate text-[12px] leading-snug text-[var(--muted)]">
            {subtitle}
          </div>
        )}
      </div>
      {trailing}
      {showChevron && (
        <ChevronRight
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-[var(--faint)] transition-transform group-hover:translate-x-0.5"
        />
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={cx(
          "group flex min-h-[60px] w-full items-center justify-between gap-3.5 px-1 py-3 text-left transition-colors hover:bg-white/[0.025] disabled:cursor-not-allowed disabled:opacity-50 touch-manipulation lg:px-2",
          className
        )}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={cx(
        "flex min-h-[56px] w-full items-center justify-between gap-3.5 px-1 py-3 lg:px-2",
        className
      )}
    >
      {content}
    </div>
  );
}
