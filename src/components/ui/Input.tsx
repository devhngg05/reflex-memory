import { forwardRef, useId } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: ReactNode;
  helperText?: ReactNode;
  error?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    id,
    label,
    helperText,
    error,
    leftIcon,
    rightIcon,
    disabled,
    containerClassName,
    className,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;
  const hasError = Boolean(error);

  const describedByIds = [
    ariaDescribedBy,
    hasError ? errorId : undefined,
    helperText ? helperId : undefined,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cn("w-full", containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className={cn(
            "form-label",
            disabled && "opacity-60",
          )}
        >
          {label}
        </label>
      )}

      <div className="relative">
        {leftIcon && (
          <span
            className={cn(
              "pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-slate-400",
              hasError && "text-danger",
            )}
          >
            {leftIcon}
          </span>
        )}

        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          aria-invalid={hasError || ariaInvalid || undefined}
          aria-describedby={describedByIds || undefined}
          className={cn(
            "form-input text-foreground focus:bg-surface disabled:cursor-not-allowed",
            leftIcon ? "pl-11" : undefined,
            rightIcon ? "pr-11" : undefined,
            hasError &&
              "border-red-300 dark:border-red-800 bg-red-50/40 dark:bg-red-950/40 focus:border-danger focus:ring-red-100",
            className,
          )}
          {...props}
        />

        {rightIcon && (
          <span
            className={cn(
              "pointer-events-none absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 [&_a]:pointer-events-auto [&_button]:pointer-events-auto",
              hasError && "text-danger",
            )}
          >
            {rightIcon}
          </span>
        )}
      </div>

      {hasError && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      )}

      {helperText && (
        <div id={helperId} className="mt-1.5 text-xs text-muted">
          {helperText}
        </div>
      )}
    </div>
  );
});
