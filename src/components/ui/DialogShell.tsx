"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useSheetDragDismiss } from "@/hooks/useSheetDragDismiss";
import { cx } from "./cx";

export type DialogSize = "sm" | "md" | "lg" | "xl";
export type DialogLayout = "dialog" | "drawer";

const DIALOG_WIDTHS: Record<DialogSize, string> = {
  sm: "sm:max-w-[26rem]",
  md: "sm:max-w-[34rem]",
  lg: "sm:max-w-[44rem]",
  xl: "sm:max-w-[54rem]",
};

const DRAWER_WIDTHS: Record<DialogSize, string> = {
  sm: "sm:max-w-[27rem]",
  md: "sm:max-w-[29rem]",
  lg: "sm:max-w-[34rem]",
  xl: "sm:max-w-[42rem]",
};

export interface DialogShellProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  eyebrow?: ReactNode;
  subtitle?: ReactNode;
  /** Optional custom header content (e.g. segmented tabs) replacing eyebrow/title/subtitle. */
  headerContent?: ReactNode;
  /** Accessible dialog label used when `headerContent` replaces `title`. */
  ariaLabel?: string;
  layout?: DialogLayout;
  size?: DialogSize;
  zIndexClass?: string;
  /** Pause focus trap, Escape handling, and backdrop/drag dismiss while a nested dialog is open. */
  trapActive?: boolean;
  closeLabel?: string;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Optional overlay rendered inside the body container below the scrollable region (e.g. scroll fade). */
  bodyOverlay?: ReactNode;
}

/**
 * Portaled accessible modal / mobile bottom-sheet / desktop right-drawer shell
 * matching Speaq's opaque elevated obsidian surface (`overlay-backdrop` + `overlay-surface`).
 */
export function DialogShell({
  open,
  onClose,
  title,
  eyebrow,
  subtitle,
  headerContent,
  ariaLabel,
  layout = "dialog",
  size = "md",
  zIndexClass = "z-50",
  trapActive = true,
  closeLabel = "Close dialog",
  footer,
  children,
  className,
  bodyClassName,
  bodyOverlay,
}: DialogShellProps) {
  const [mounted, setMounted] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();
  const subtitleId = useId();
  const isDrawer = layout === "drawer";

  useEffect(() => {
    setMounted(true);
  }, []);

  useFocusTrap(dialogRef, open && mounted && trapActive);
  const drag = useSheetDragDismiss({
    open: open && mounted,
    onClose,
    scrollRef,
    enabled: trapActive,
  });

  useEffect(() => {
    if (!open || !mounted) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open, mounted]);

  useEffect(() => {
    if (!open || !mounted || !trapActive) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, mounted, trapActive, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className={cx(
        "fixed inset-0 flex items-end justify-center pb-[var(--kb-offset,0px)]",
        isDrawer ? "sm:items-stretch sm:justify-end sm:pb-0" : "sm:items-center sm:p-4",
        zIndexClass
      )}
      role="presentation"
      data-overlay="true"
    >
      <div
        aria-hidden="true"
        onClick={() => {
          if (trapActive) onClose();
        }}
        className="overlay-backdrop fixed inset-0"
        style={drag.backdropStyle}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headerContent || !title ? undefined : titleId}
        aria-label={headerContent || !title ? ariaLabel : undefined}
        aria-describedby={!headerContent && subtitle ? subtitleId : undefined}
        tabIndex={-1}
        style={drag.sheetStyle}
        className={cx(
          "overlay-surface animate-sheet-up relative z-10 flex max-h-[min(92dvh,calc(var(--vv-height,100dvh)-0.5rem))] w-full flex-col overflow-hidden rounded-t-[22px]",
          isDrawer
            ? cx(
                "sm:animate-drawer-in border-t border-[var(--top-border)] sm:h-full sm:max-h-none sm:rounded-none sm:border-t-0 sm:border-l",
                DRAWER_WIDTHS[size]
              )
            : cx("sm:max-h-[86dvh] sm:rounded-[20px]", DIALOG_WIDTHS[size]),
          className
        )}
        {...drag.sheetProps}
      >
        {/* Mobile bottom-sheet drag handle */}
        <div
          className="flex shrink-0 cursor-grab items-center justify-center pt-2.5 pb-1 active:cursor-grabbing sm:hidden"
          {...drag.handleProps}
        >
          <span
            aria-hidden="true"
            className="block h-1 w-9 rounded-full bg-[var(--border-strong)]"
          />
        </div>

        {/* Header */}
        <div
          className={cx(
            "flex shrink-0 justify-between gap-3 border-b border-[var(--border)] px-5 py-3.5 sm:px-6 sm:py-4",
            headerContent ? "items-center" : "items-start"
          )}
          {...drag.handleProps}
        >
          {headerContent ? (
            <div className="min-w-0 flex-1">{headerContent}</div>
          ) : (
            <div className="min-w-0 flex-1">
              {eyebrow && (
                <p className="m-0 mb-1 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--accent-strong)]">
                  {eyebrow}
                </p>
              )}
              {title && (
                <h2
                  id={titleId}
                  className="font-display-serif m-0 text-[1.35rem] font-medium leading-tight text-[var(--text)]"
                >
                  {title}
                </h2>
              )}
              {subtitle && (
                <p
                  id={subtitleId}
                  className="m-0 mt-1 text-[0.84rem] leading-relaxed text-[var(--muted)]"
                >
                  {subtitle}
                </p>
              )}
            </div>
          )}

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
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div
            ref={scrollRef}
            className={cx(
              "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5",
              !footer && "pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] sm:pb-5",
              bodyClassName
            )}
          >
            {children}
          </div>
          {bodyOverlay}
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
