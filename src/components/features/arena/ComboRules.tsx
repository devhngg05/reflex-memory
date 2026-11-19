"use client";

import { useLanguage } from "@/lib/i18n";
import { Flame } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";

/** Bảng quy tắc combo Đấu trường: khớp với `ComboBadge` và `getComboMilestone`. */
const TIERS = [
  {
    streak: "3–4 câu đúng liên tiếp",
    multiplier: "×2",
    note: "Nhân đôi điểm & XP",
    style: "border-amber-200/80 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300",
  },
  {
    streak: "5–9 câu đúng liên tiếp",
    multiplier: "×3",
    note: "Tăng tốc bứt phá",
    style: "border-orange-200/80 dark:border-orange-800/80 bg-orange-50/80 dark:bg-orange-950/80 text-orange-800 dark:text-orange-300",
  },
  {
    streak: "Từ 10 câu đúng liên tiếp",
    multiplier: "×5",
    note: "Đỉnh cao phản xạ",
    style: "border-orange-200/80 dark:border-orange-800/80 bg-primary-tint text-primary-hover",
  },
] as const;

export function ComboRules() {
  const { t } = useLanguage();
  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <Flame size={20} className="text-orange-500 dark:text-orange-300" fill="currentColor" aria-hidden="true" />
            {t("Luật nhân điểm Combo Đấu trường")}
          </CardTitle>
          <Badge variant="orange">{t("Chống gian lận HMAC")}</Badge>
        </div>
        <CardDescription>
          {t("Chuỗi câu đúng liên tiếp sẽ nhân hệ số điểm phản xạ và XP. Trả lời sai một câu chuỗi sẽ quay về ×1.")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-3 sm:grid-cols-3">
          {TIERS.map((tier) => (
            <li
              key={tier.multiplier}
              className={`rounded-2xl border p-4 ${tier.style}`}
            >
              <p className="text-3xl font-black tracking-tight">{tier.multiplier}</p>
              <p className="mt-1.5 text-xs font-bold">{t(tier.streak)}</p>
              <p className="mt-0.5 text-[11px] opacity-80">{t(tier.note)}</p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
