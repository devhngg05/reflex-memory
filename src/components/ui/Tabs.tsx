"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useId } from "react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface Tab {
  id: string;
  label: ReactNode;
  content: ReactNode;
}

export interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (id: string) => void;
  variant?: "pills" | "underline";
  className?: string;
  panelClassName?: string;
}

export function Tabs({
  tabs,
  activeTab,
  onTabChange,
  variant = "pills",
  className,
  panelClassName,
}: TabsProps) {
  const activeItem = tabs.find((t) => t.id === activeTab);
  const indicator = useId();
  const reduce = useReducedMotion();

  return (
    <div className={className}>
      <div
        role="tablist"
        className={cn(
          variant === "pills"
            ? "flex gap-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 p-1"
            : "flex gap-1 overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-surface px-3 pt-1.5 shadow-2xs",
        )}
      >
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`tabpanel-${tab.id}`}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                variant === "pills"
                  ? cn(
                      "relative flex-1 rounded-xl px-4 py-2 text-sm font-medium transition",
                      isSelected
                        ? "bg-white dark:bg-slate-900 text-orange-700 dark:text-orange-300 shadow-sm"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300",
                    )
                  : cn(
                      "relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-[3px] px-4 py-3.5 text-sm font-semibold transition-colors",
                      isSelected
                        ? "border-primary text-primary"
                        : "rounded-t-lg border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 hover:text-slate-800 dark:hover:text-slate-100",
                    ),
              )}
            >
              {tab.label}
              {isSelected && <motion.span aria-hidden="true" layoutId={reduce ? undefined : indicator} className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-orange-600" />}
            </button>
          );
        })}
      </div>

      <div
        id={`tabpanel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        className={cn("mt-6", panelClassName)}
      >
        {activeItem?.content}
      </div>
    </div>
  );
}
