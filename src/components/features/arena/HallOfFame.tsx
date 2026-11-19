"use client";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Mascot } from "@/components/Mascot";
import { useLanguage } from "@/lib/i18n";
import type { HonorStudent } from "@/types/student";
export function HallOfFame({ students, compact = false }: { students: HonorStudent[]; compact?: boolean }) {
  const { t, language, locale } = useLanguage();
  const legends = [...students].sort((a,b) => b.rank.evolutionStage - a.rank.evolutionStage);
  return <section className={`rounded-2xl border border-border bg-card ${compact ? "space-y-4 p-4" : "space-y-5 p-5"}`}>
    <h2 className={`flex items-center gap-2 font-bold ${compact ? "text-base" : "text-xl"}`}><Trophy className="shrink-0 text-amber-600 dark:text-amber-400"/>{t(compact ? "Thi đua học tập" : "Vinh danh")}</h2>
    {!compact && students.length > 0 && <div className="grid items-end gap-3 sm:grid-cols-3">{students.slice(0,3).map((s,i) =>
      <article key={s.id} className={`rounded-xl border bg-primary-tint p-4 text-center ${s.rank.frame} ${i === 0 ? "sm:order-2 sm:pb-10" : i === 1 ? "sm:order-1 sm:pb-6" : "sm:order-3"}`}>
        <strong className="block text-3xl text-primary">#{i+1}</strong><span className="font-bold">{s.name}</span><p>{s.rank.name[language]} {s.rank.division}</p></article>)}</div>}
    <ol className="divide-y divide-border">{students.map((s,i) => <li key={s.id} className={`flex items-center py-3 ${compact ? "gap-2.5" : "gap-2"}`}>
      <span className={`w-5 shrink-0 text-center text-xs font-bold ${i === 0 ? "text-amber-600 dark:text-amber-400" : i === 1 ? "text-slate-500 dark:text-slate-300" : i === 2 ? "text-orange-600 dark:text-orange-400" : "text-muted"}`}>{i+1}</span>
      <span className="h-8 w-8 shrink-0 [&>*]:size-8"><Avatar name={s.name} image={s.image} size="sm"/></span>
      <div className="min-w-0 flex-1">
        <strong title={s.name} className="block truncate text-sm font-semibold">{s.name}</strong>
        <span className="mt-0.5 inline-flex items-center whitespace-nowrap rounded-md bg-orange-50 px-1.5 py-0.5 text-[11px] font-medium text-orange-700 dark:bg-orange-950/50 dark:text-orange-300">{s.rank.name[language]} {s.rank.division}</span>
      </div>
      <div className="shrink-0 text-right text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200"><span className="whitespace-nowrap">{s.xp.toLocaleString(locale)} XP</span>{!compact && <p className="font-normal">{s.streak} {t("ngày")} · {t("Chính xác")} {s.accuracy}%</p>}</div></li>)}</ol>
    {!students.length && <p>{t("Chưa có học viên.")}</p>}
    {compact ? <Link href="/learn/hall-of-fame" className="text-sm font-bold text-primary">{t("Xem bảng vinh danh")} →</Link> :
    <section className="border-t border-border pt-4"><h3 className="font-bold">{t("Linh thú tối thượng")}</h3>
    {legends.length ? <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{legends.map(s => <div key={s.id} className="rounded-xl bg-primary-tint p-3 text-center"><Mascot mood="happy" level={s.level} streak={s.streak} size={80}/><p>{s.name}</p></div>)}</div> : <p className="mt-2 text-sm text-muted">{t("Chưa có linh vật đạt cấp tiến hóa 5.")}</p>}</section>}
  </section>;
}
