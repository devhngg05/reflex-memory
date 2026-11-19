import { forwardRef } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover active:bg-primary-active",
  secondary:
    "border border-primary-tint-strong bg-primary-tint text-primary-hover hover:bg-primary-tint-strong active:bg-orange-200/70 dark:active:bg-orange-800/70",
  outline:
    "border border-slate-200 dark:border-slate-800 bg-surface text-slate-700 dark:text-slate-300 hover:border-orange-300 dark:hover:border-orange-800 hover:bg-primary-tint/50 hover:text-primary-hover active:bg-primary-tint",
  ghost:
    "bg-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 active:bg-slate-200/70 dark:active:bg-slate-800/70",
  danger:
    "bg-danger text-white shadow-xs hover:bg-red-700 active:bg-red-800",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-9 gap-1.5 rounded-xl px-3.5 py-1.5 text-xs",
  md: "min-h-11 gap-2 rounded-xl px-4 py-2.5 text-sm",
  lg: "min-h-12 gap-2.5 rounded-xl px-6 py-3 text-sm",
  icon: "size-10 rounded-xl p-0",
};

const spinnerSizes: Record<ButtonSize, number> = {
  sm: 14,
  md: 16,
  lg: 18,
  icon: 18,
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    isLoading = false,
    leftIcon,
    rightIcon,
    fullWidth = false,
    disabled,
    type = "button",
    className,
    children,
    ...props
  },
  ref,
) {
  const isDisabled = Boolean(disabled || isLoading);
  const spinnerSize = spinnerSizes[size];

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={cn(
        "inline-flex select-none items-center justify-center font-semibold transition-all duration-150",
        "disabled:pointer-events-none disabled:opacity-60 motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[0.985] motion-reduce:transition-none",
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    >
      {isLoading ? (
        <Loader2 size={spinnerSize} className="shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        leftIcon && (
          <span className="inline-flex shrink-0 items-center justify-center" aria-hidden="true">
            {leftIcon}
          </span>
        )
      )}

      {size === "icon" && isLoading ? null : children}

      {!isLoading && rightIcon && size !== "icon" && (
        <span className="inline-flex shrink-0 items-center justify-center" aria-hidden="true">
          {rightIcon}
        </span>
      )}
    </button>
  );
});
