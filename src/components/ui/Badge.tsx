import { forwardRef } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant = "sky" | "emerald" | "amber" | "orange" | "red" | "slate";
export type BadgeSize = "sm" | "md" | "lg";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: ReactNode;
  dot?: boolean;
}

const variantClasses: Record<BadgeVariant, string> = {
  sky: "border-orange-200/80 dark:border-orange-800/80 bg-orange-50 dark:bg-orange-950 text-orange-700 dark:text-orange-300",
  emerald: "border-emerald-200/80 dark:border-emerald-800/80 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300",
  amber: "border-amber-200/80 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300",
  orange: "border-orange-200/80 dark:border-orange-800/80 bg-orange-50 dark:bg-orange-950 text-orange-700 dark:text-orange-300",
  red: "border-red-200/80 dark:border-red-800/80 bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300",
  slate: "border-slate-200/80 dark:border-slate-800/80 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300",
};

const dotClasses: Record<BadgeVariant, string> = {
  sky: "bg-orange-600",
  emerald: "bg-emerald-600",
  amber: "bg-amber-500",
  orange: "bg-orange-500",
  red: "bg-red-600",
  slate: "bg-slate-500",
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: "gap-1 rounded-md px-2 py-0.5 text-[11px]",
  md: "gap-1.5 rounded-lg px-2.5 py-1 text-xs",
  lg: "gap-1.5 rounded-xl px-3 py-1.5 text-xs",
};

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  {
    variant = "slate",
    size = "md",
    icon,
    dot = false,
    className,
    children,
    ...props
  },
  ref,
) {
  return (
    <span
      ref={ref}
      className={cn(
        "inline-flex items-center whitespace-nowrap border font-semibold leading-none tracking-tight transition-colors",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn("size-1.5 shrink-0 rounded-full", dotClasses[variant])}
          aria-hidden="true"
        />
      )}
      {icon && (
        <span className="inline-flex shrink-0 items-center justify-center" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </span>
  );
});
