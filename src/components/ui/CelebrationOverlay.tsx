"use client";
import { useEffect, useState } from "react";
import { Award } from "lucide-react";
import { Mascot } from "@/components/Mascot";
import { useLanguage } from "@/lib/i18n";
import { academicRank } from "@/lib/rank-system";
import type { QuizSubmitResponse } from "@/types/student";
interface Celebration { labels: string[]; level: number; streak: number }
const signal = "reflex:milestone";
export function celebrate(before: { level: number; streak: number }, after: QuizSubmitResponse) {
  const labels: string[] = [];
  if (academicRank(after.level, after.streakCount, after.xp).index > academicRank(before.level, before.streak, after.xp - after.xpEarned).index) labels.push("Thăng hạng!");
  if (after.level > before.level) labels.push("Lên cấp!");
  if (after.streakCount > before.streak && after.streakCount > 1) labels.push("Nối dài chuỗi học!");
  if (after.results.length && after.results.filter(r => r.isCorrect).length / after.results.length >= 0.9) labels.push("Bài làm xuất sắc!");
  if (labels.length) window.dispatchEvent(new CustomEvent<Celebration>(signal, { detail: { labels, level: after.level, streak: after.streakCount } }));
}
export function CelebrationOverlay() {
  const [event, setEvent] = useState<Celebration | null>(null);
  const { t } = useLanguage();
  useEffect(() => {
    let timer: number;
    function show(e: Event) { setEvent((e as CustomEvent<Celebration>).detail); clearTimeout(timer); timer = window.setTimeout(() => setEvent(null), 3200); }
    window.addEventListener(signal, show);
    return () => { clearTimeout(timer); window.removeEventListener(signal, show); };
  }, []);
  if (!event) return null;
  return <div role="status" className="pointer-events-none fixed inset-0 z-[60] grid place-items-center bg-slate-950/35">
    {Array.from({length: 24}, (_,i) => <i key={i} aria-hidden className="absolute h-4 w-2 rounded bg-amber-400 motion-safe:animate-bounce even:bg-amber-400" style={{left: (i*37%99)+"%", top: (i*23%95)+"%", animationDelay: (i%6)*80+"ms"}}/>)}
    <div className="rounded-3xl border-2 border-amber-400 bg-card p-8 text-center shadow-2xl"><Award className="mx-auto text-amber-500 motion-safe:animate-bounce"/><Mascot level={event.level} streak={event.streak} mood="excited"/><p className="text-2xl font-extrabold">{event.labels.map(key=>t(key)).join(" · ")}</p></div>
  </div>;
}