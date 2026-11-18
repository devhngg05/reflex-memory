"use client";

import { ShieldAlert } from "lucide-react";

interface ShieldBadgeProps {
  count: number;
}

export function ShieldBadge({ count }: ShieldBadgeProps) {
  return (
    <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200">
      <ShieldAlert size={16} className="text-blue-500" aria-hidden="true" />
      <span className="text-sm font-semibold text-slate-700">
        {count} Khiên
      </span>
    </div>
  );
}
