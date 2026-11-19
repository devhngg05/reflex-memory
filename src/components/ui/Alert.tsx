"use client";

import { useLanguage } from "@/lib/i18n";

interface AlertProps {
  tone: "error" | "success" | "info";
  message: string;
  onDismiss?: () => void;
}

const tones: Record<AlertProps["tone"], string> = {
  error: "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300",
  success: "border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300",
  info: "border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950 text-orange-700 dark:text-orange-300",
};

export function Alert({ tone, message, onDismiss }: AlertProps) {
  const { t } = useLanguage();
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${tones[tone]}`}>
      <span>{t(message)}</span>
      {onDismiss && (
        <button onClick={onDismiss} aria-label={t("Đóng thông báo")} className="shrink-0 font-semibold opacity-60 hover:opacity-100">
          ×
        </button>
      )}
    </div>
  );
}
