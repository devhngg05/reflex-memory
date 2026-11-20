"use client";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { useLanguage } from "@/lib/i18n";
import type { HonorStudent } from "@/types/student";
export function HallOfFame({ students, compact = false }: { students: HonorStudent[]; compact?: boolean }) {
  const { t, language, locale } = useLanguage();
  return <section className={`rounded-2xl border border-border bg-card ${compact ? "space-y-4 p-4" : "space-y-6 p-4 sm:p-6"}`}>
    <h2 className={`flex items-center gap-2 font-bold ${compact ? "text-base" : "text-xl"}`}><Trophy className="shrink-0 text-amber-600 dark:text-amber-400"/>{t(compact ? "Thi đua học tập" : "Vinh danh")}</h2>
    {!compact && students.length > 0 && <div className={`grid items-end gap-3 sm:gap-4 ${students.length >= 3 ? "sm:grid-cols-3" : students.length === 2 ? "sm:grid-cols-2" : "grid-cols-1"}`}>{students.slice(0,3).map((s,i) =>
      <article key={s.id} className={`min-w-0 break-words rounded-xl border bg-primary-tint p-4 text-center ${s.rank.frame} ${i === 0 ? "sm:order-2 sm:pb-10" : i === 1 ? "sm:order-1 sm:pb-6" : "sm:order-3"}`}>
        <strong className="block text-3xl text-primary">#{i+1}</strong><span className="font-bold">{s.name}</span><p>{s.rank.name[language]} {s.rank.division}</p></article>)}</div>}
    <ol className="divide-y divide-border">{students.map((s,i) => <li key={s.id} className={`items-center py-3 ${compact ? "flex gap-2.5" : "grid grid-cols-[1.25rem_2rem_minmax(0,1fr)] gap-x-3 gap-y-2 sm:grid-cols-[1.25rem_2rem_minmax(0,1fr)_auto] sm:py-4"}`}>
      <span className={`w-5 shrink-0 text-center text-xs font-bold ${i === 0 ? "text-amber-600 dark:text-amber-400" : i === 1 ? "text-slate-500 dark:text-slate-300" : i === 2 ? "text-orange-600 dark:text-orange-400" : "text-muted"}`}>{i+1}</span>
      <span className="h-8 w-8 shrink-0 [&>*]:size-8"><Avatar name={s.name} image={s.image} size="sm"/></span>
      <div className="min-w-0 flex-1">
        <strong title={s.name} className="block truncate text-sm font-semibold">{s.name}</strong>
        <span className="mt-0.5 inline-flex items-center whitespace-nowrap rounded-md bg-orange-50 px-1.5 py-0.5 text-[11px] font-medium text-orange-700 dark:bg-orange-950/50 dark:text-orange-300">{s.rank.name[language]} {s.rank.division}</span>
      </div>
      <div className={`text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200 ${compact ? "shrink-0 text-right" : "col-start-3 min-w-0 sm:col-start-4 sm:text-right"}`}><span className="whitespace-nowrap">{s.xp.toLocaleString(locale)} XP</span>{!compact && <p className="font-normal">{s.streak} {t("ngày")} · {t("Chính xác")} {s.accuracy}%</p>}</div></li>)}</ol>
    {!students.length && <p>{t("Chưa có học viên.")}</p>}
    {compact && <Link href="/learn/hall-of-fame" className="text-sm font-bold text-primary">{t("Xem bảng vinh danh")} →</Link>}
  </section>;
}
