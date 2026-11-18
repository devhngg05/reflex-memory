"use client";

import { Flame, ShieldCheck } from "lucide-react";

interface StreakBadgeProps {
  count: number;
  freezeCount: number;
  /** Hiển thị số khiên bảo vệ bên cạnh streak (mặc định true). */
  showShield?: boolean;
}

export function StreakBadge({ count, freezeCount, showShield = true }: StreakBadgeProps) {
  return (
    <div className="flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200">
      <Flame size={16} className="text-orange-500" aria-hidden="true" />
      <span className="text-sm font-semibold text-slate-700">{count}</span>
      {showShield && freezeCount > 0 && (
        <>
          <div className="w-1 h-1 bg-slate-200 rounded-full" />
          <ShieldCheck size={14} className="text-blue-500" aria-hidden="true" />
          <span className="text-xs text-slate-500">{freezeCount}</span>
        </>
      )}
    </div>
  );
}
