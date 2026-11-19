"use client";

import { useLanguage } from "@/lib/i18n";

import { ShieldAlert } from "lucide-react";

interface ShieldBadgeProps {
  count: number;
}

export function ShieldBadge({ count }: ShieldBadgeProps) {
  const { t } = useLanguage();
  return (
    <div title={t("Khiên bảo vệ")} className="flex items-center gap-1">
      <ShieldAlert size={16} className="text-orange-500 dark:text-orange-300" aria-hidden="true" />
      <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
        {count}<span className="sr-only"> {t("Khiên")}</span>
      </span>
    </div>
  );
}
