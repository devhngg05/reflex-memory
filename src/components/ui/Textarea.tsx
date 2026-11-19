import { forwardRef, useId } from "react";
import type { ReactNode, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: ReactNode;
  helperText?: ReactNode;
  error?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  containerClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    id,
    label,
    helperText,
    error,
    leftIcon,
    rightIcon,
    disabled,
    rows = 4,
    containerClassName,
    className,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const helperId = `${textareaId}-helper`;
  const errorId = `${textareaId}-error`;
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
          htmlFor={textareaId}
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
              "pointer-events-none absolute left-0 top-3.5 flex w-11 items-center justify-center text-slate-400",
              hasError && "text-danger",
            )}
          >
            {leftIcon}
          </span>
        )}

        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          disabled={disabled}
          aria-invalid={hasError || ariaInvalid || undefined}
          aria-describedby={describedByIds || undefined}
          className={cn(
            "form-input min-h-28 resize-y text-foreground focus:bg-surface disabled:cursor-not-allowed",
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
              "pointer-events-none absolute right-0 top-3.5 flex w-11 items-center justify-center text-slate-400 [&_a]:pointer-events-auto [&_button]:pointer-events-auto",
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
