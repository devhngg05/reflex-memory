"use client";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import type { UserProfile } from "@/types/student";
export function WelcomeHeroBanner({ profile, today }: { profile: UserProfile; today: string }) {
  const { language, t } = useLanguage();
  const parts = profile.name.trim().split(/\s+/);
  const name = language === "vi" ? parts.at(-1) : parts[0];
  const days = profile.lastStudyDate ? Math.max(0, Math.round((Date.parse(today) - Date.parse(profile.lastStudyDate)) / 86400000)) : null;
  return <section className="flex min-w-0 w-full items-center gap-3 rounded-2xl border border-border bg-gradient-to-br from-primary-tint via-card to-amber-500/10 p-4 sm:p-7">
    <div className="min-w-0 w-full wrap-anywhere"><h2 className="text-2xl font-extrabold tracking-tight">Hiiiii, {name}!</h2><p className="my-2 text-sm">{days === null ? t("Sẵn sàng cho buổi học đầu tiên chưa?") : days ? t("Đã {0} ngày không gặp cậu rồi... cậu quên bọn tớ rồi phải không?", days) : t("Hôm nay cậu đã học rồi. Giữ nhịp tốt lắm!")}</p>
    <Link href="#study-space" className="text-sm font-bold text-primary">{t("Ôn tập ngay")} →</Link></div></section>;
}
