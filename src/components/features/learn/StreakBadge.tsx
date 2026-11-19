"use client";

import { useLanguage } from "@/lib/i18n";
import { Flame, ShieldCheck } from "lucide-react";

interface StreakBadgeProps {
  count: number;
  freezeCount: number;
  /** Hiển thị số khiên bảo vệ bên cạnh streak (mặc định true). */
  showShield?: boolean;
}

export function StreakBadge({ count, freezeCount, showShield = true }: StreakBadgeProps) {
  const { t } = useLanguage();
  return (
    <div title={t("Chuỗi ngày học")} className="flex items-center gap-1">
      <Flame size={16} className="text-orange-500 dark:text-orange-300" aria-hidden="true" />
      <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{count}</span>
      {showShield && freezeCount > 0 && (
        <>
          <div className="w-1 h-1 bg-slate-200 dark:bg-slate-800 rounded-full" />
          <ShieldCheck size={14} className="text-orange-500 dark:text-orange-300" aria-hidden="true" />
          <span className="text-xs text-slate-500 dark:text-slate-400">{freezeCount}</span>
        </>
      )}
    </div>
  );
}
