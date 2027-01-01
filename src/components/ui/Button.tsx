import type { ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cx } from "./cx";

export type ButtonVariant = "primary" | "ghost" | "accent" | "danger" | "quiet";
export type ButtonSize = "sm" | "md" | "lg";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "button button--primary",
  ghost: "button button--ghost",
  accent: "button button--accent",
  danger: "button button--danger",
  quiet:
    "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-transparent text-[var(--muted)] font-medium transition-colors hover:bg-white/[0.04] hover:text-[var(--text-soft)] disabled:cursor-not-allowed disabled:opacity-45 touch-manipulation",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "min-h-[44px] px-3.5 text-[12.5px] sm:min-h-[38px]",
  md: "min-h-[44px] px-4 text-[0.86rem]",
  lg: "min-h-[50px] rounded-[12px] px-7 text-[0.94rem] font-semibold",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  type = "button",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={Boolean(disabled) || loading}
      className={cx(BUTTON_VARIANTS[variant], BUTTON_SIZES[size], className)}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : children}
    </button>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  "aria-label": string;
  variant?: "default" | "quiet";
}

export function IconButton({
  variant = "default",
  type = "button",
  className,
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        variant === "default"
          ? "icon-button"
          : "inline-grid place-items-center rounded-full border-0 bg-white/[0.04] text-[var(--muted)] transition-colors hover:bg-white/[0.08] hover:text-[var(--text)] disabled:cursor-not-allowed disabled:opacity-45 touch-manipulation",
        "h-11 w-11 min-h-[44px] min-w-[44px] shrink-0",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
