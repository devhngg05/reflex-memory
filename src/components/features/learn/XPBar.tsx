"use client";

import { useLanguage } from "@/lib/i18n";

import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { levelProgress } from "@/lib/rank-system";

export interface XPBarProps {
  xp: number;
  level: number;
  compact?: boolean;
  className?: string;
  onClick?: () => void;
}

export function XPBar({ xp, compact = false, className, onClick }: XPBarProps) {
  const { t, locale } = useLanguage();
  const { level: currentLevel, currentLevelXp, nextLevelXp: requiredXp, progressPercent: progress } = levelProgress(xp);

  if (compact) {
    return (
      <button type="button" title={t("Nhấn để xem bậc Rank")} onClick={onClick} className={cn("flex cursor-pointer rounded-lg hover:bg-primary-tint focus-visible:outline-orange-500 items-center gap-2", className)}>
        <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
          <Zap size={13} fill="currentColor" aria-hidden="true" />
          Lv.{currentLevel}
        </span>
        <div
          className="h-1.5 w-10 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 xl:w-12"
          role="progressbar"
          aria-label={t("Cấp độ {0}: {1} trên {2} XP", currentLevel, currentLevelXp, requiredXp)}
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-linear-to-r from-orange-500 to-primary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {xp.toLocaleString(locale)} XP
        </span>
      </button>
    );
  }

  return (
    <button type="button" title={t("Nhấn để xem bậc Rank")} onClick={onClick} className={cn("flex cursor-pointer rounded-lg hover:bg-primary-tint focus-visible:outline-orange-500 flex-col gap-1.5 text-left", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-300">
          <Zap size={13} className="text-primary" fill="currentColor" aria-hidden="true" />
          Lv {currentLevel}
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {currentLevelXp} / {requiredXp} XP
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-linear-to-r from-orange-500 to-primary transition-all duration-300"
          style={{ width: `${progress}%` }}
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    </button>
  );
}

