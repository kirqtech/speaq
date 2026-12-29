"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useSheetDragDismiss } from "@/hooks/useSheetDragDismiss";
import { cx } from "./cx";

export type DialogSize = "sm" | "md" | "lg" | "xl";

const DIALOG_WIDTHS: Record<DialogSize, string> = {
  sm: "sm:max-w-[26rem]",
  md: "sm:max-w-[34rem]",
  lg: "sm:max-w-[44rem]",
  xl: "sm:max-w-[54rem]",
};

export interface DialogShellProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  eyebrow?: ReactNode;
  subtitle?: ReactNode;
  size?: DialogSize;
  closeLabel?: string;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Portaled accessible modal / mobile bottom-sheet shell matching Speaq's
 * opaque elevated obsidian surface (`overlay-backdrop` + `overlay-surface`).
 */
export function DialogShell({
  open,
  onClose,
  title,
  eyebrow,
  subtitle,
  size = "md",
  closeLabel = "Close dialog",
  footer,
  children,
  className,
}: DialogShellProps) {
  const [mounted, setMounted] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();
  const subtitleId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  useFocusTrap(dialogRef, open && mounted);
  const drag = useSheetDragDismiss({ open: open && mounted, onClose, scrollRef });

  useEffect(() => {
    if (!open || !mounted) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, mounted, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center pb-[var(--kb-offset,0px)] sm:items-center sm:p-4"
      role="presentation"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="overlay-backdrop fixed inset-0"
        style={drag.backdropStyle}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subtitleId : undefined}
        tabIndex={-1}
        style={drag.sheetStyle}
        className={cx(
          "overlay-surface animate-sheet-up relative z-10 flex max-h-[min(92dvh,calc(var(--vv-height,100dvh)-0.5rem))] w-full flex-col overflow-hidden rounded-t-[22px] sm:max-h-[86dvh] sm:rounded-[20px]",
          DIALOG_WIDTHS[size],
          className
        )}
        {...drag.sheetProps}
      >
        {/* Mobile bottom-sheet drag handle */}
        <div
          className="flex shrink-0 items-center justify-center pt-2.5 pb-1 sm:hidden"
          {...drag.handleProps}
        >
          <span
            aria-hidden="true"
            className="block h-1 w-9 rounded-full bg-[rgba(245,241,234,0.2)]"
          />
        </div>

        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            {eyebrow && (
              <p className="m-0 mb-1 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--accent-strong)]">
                {eyebrow}
              </p>
            )}
            <h2
              id={titleId}
              className="font-display-serif m-0 text-[1.35rem] font-medium leading-tight text-[var(--text)]"
            >
              {title}
            </h2>
            {subtitle && (
              <p
                id={subtitleId}
                className="m-0 mt-1 text-[0.84rem] leading-relaxed text-[var(--muted)]"
              >
                {subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="inline-grid h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 place-items-center rounded-full border border-[var(--border)] bg-white/[0.04] text-[var(--muted)] transition-colors hover:border-[var(--border-hover)] hover:bg-white/[0.08] hover:text-[var(--text)] touch-manipulation"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div
          ref={scrollRef}
          className={cx(
            "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5",
            !footer && "pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] sm:pb-5"
          )}
        >
          {children}
        </div>

        {/* Optional footer */}
        {footer && (
          <div className="dialog-shell-footer shrink-0 border-t border-[var(--border)] px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-4">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
