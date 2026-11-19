"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Bell, Flame } from "lucide-react";
import Link from "next/link";
import { Mascot } from "@/components/Mascot";
import type { UserProfile } from "@/types/student";
import { useLanguage } from "@/lib/i18n";
import { levelProgress, progression } from "@/lib/rank-system";
export function StreakNotificationPopover({ lastActiveDate, streak, level, xp }: { lastActiveDate: string | null; streak: number; level: number; xp: number }) {
  const { t, locale, language } = useLanguage();
  const [activity, setActivity] = useState<UserProfile['activity'] | null>(null);
  const [open, toggle] = useState(false);
  const [now, tick] = useState<number | null>(null);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    fetch('/api/user/profile',{signal:controller.signal, cache:'no-store'}).then(async r=>{
      if(r.ok){const data:UserProfile=await r.json(); if (!controller.signal.aborted) setActivity(data.activity);}
    }).catch(()=>{});
    return ()=>controller.abort();
  },[open]);
  useEffect(() => { const update = () => tick(Date.now()); update(); const id = setInterval(update, 30000); return () => clearInterval(id); }, []);
  const local = now === null ? null : new Date(now + 7 * 3600000);
  const done = !!local && local.toISOString().slice(0,10) === lastActiveDate;
  const progress = levelProgress(xp);
  const rank = progression(xp, streak).currentRank;
  return <div className="relative" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) toggle(false); }} onKeyDown={e => { if(e.key === "Escape") toggle(false); }}>
    <button className="relative grid size-10 place-items-center rounded-full border border-border" aria-label={t("Nhắc chuỗi học")} aria-expanded={open} onClick={() => toggle(!open)}><Bell size={17}/>{local && !done && <span className="absolute right-2 top-2 size-2 rounded-full bg-orange-500"/>}</button>
    {open && local && <div className="fixed right-4 top-16 z-50 mt-2 w-[calc(100vw-2rem)] max-w-[360px] space-y-3 whitespace-normal rounded-2xl border border-border bg-card p-4 text-left shadow-xl sm:absolute sm:right-0 sm:top-full"><strong className="flex items-center gap-2"><Flame className="text-orange-500"/>{streak} {t("ngày")} · {t(done ? "Đã giữ chuỗi" : "Cần ôn tập")}</strong>
    <div className="grid grid-cols-7 gap-1">{Array.from({length:7},(_,i)=>{const day=new Date(local.getTime()+(i-(local.getUTCDay()+6)%7)*86400000);const date=day.toISOString().slice(0,10);return <div key={date} className="rounded bg-background p-1 text-center text-xs"><span>{new Intl.DateTimeFormat(locale,{weekday:'short',timeZone:'UTC'}).format(day)}</span><b className="block text-primary">{activity ? activity.some(d=>d.date===date)?'✓':'–':'…'}</b></div>})}</div>
    <div className="space-y-2 rounded-xl border border-border p-3"><div className="flex items-center justify-between gap-2"><span className="font-bold">Lv.{progress.level}</span><span className="text-sm font-semibold text-primary">{rank[language]} {rank.division}</span></div><p className="text-xs text-muted">{progress.currentLevelXp} / {progress.nextLevelXp} XP · {t("Còn {0} XP để lên Lv.{1}", progress.nextLevelXp - progress.currentLevelXp, progress.level + 1)}</p><div className="h-2 overflow-hidden rounded-full bg-background"><div className="h-full rounded-full bg-orange-500 transition-all" style={{ width: `${progress.progressPercent}%` }}/></div></div>
    <div className="flex items-center gap-3 rounded-xl border border-orange-100 bg-orange-50/80 p-3 dark:border-orange-900/40 dark:bg-orange-950/30">
      <div className="shrink-0"><Mascot level={level} streak={streak} mood={done?'happy':'thinking'} size={48}/></div>
      <p className="min-w-0 flex-1 break-words text-sm leading-relaxed text-slate-700 dark:text-slate-200">{done ? t("Hôm nay cậu đã học rồi. Giữ nhịp tốt lắm!") : t("Còn {0} giờ {1} phút để nuôi ngọn lửa hôm nay!",23-local.getUTCHours(),59-local.getUTCMinutes())}</p>
    </div>
    <Link className="block w-full rounded-xl" href="/learn#study-space" onClick={()=>toggle(false)}>
      <span className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-700">{t("Luyện tập ngay")}<ArrowRight size={16} className="shrink-0" aria-hidden="true"/></span>
    </Link></div>}
  </div>;
}
