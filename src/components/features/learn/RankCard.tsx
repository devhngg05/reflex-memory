"use client";
import { useState } from "react";
import { PawPrint } from "lucide-react";
import { Mascot } from "@/components/Mascot";
import { academicRank } from "@/lib/rank-system";
import { useLanguage } from "@/lib/i18n";
type Props = { level: number; streak: number; xp: number };
export function RankCard({ level, streak, xp }: Props) {
  const { language, t } = useLanguage();
  const rank = academicRank(level, streak, xp);
  return <section className={`flex items-center gap-3 rounded-2xl border-l-4 bg-card p-4 shadow-sm ${rank.frame}`}>
    <Mascot level={level} streak={streak} size={86} mood="idle"/>
    <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-muted">{t("Linh vật của bạn")} · {rank.evolutionStage}/5</p>
    <h2 className="my-1 font-bold">{rank.name[language]} {rank.division}</h2>
    <label className="block text-xs text-muted">{t("Tiến hóa")} · {rank.evolutionProgress}%<progress className="block h-2 w-full accent-amber-600" max={100} value={rank.evolutionProgress}/></label></div>
  </section>;
}
export function Companion(props: Props) {
  const [open, setOpen] = useState(false);
  const { t } = useLanguage();
  return <aside className="fixed bottom-3 right-3 z-30 flex flex-col items-end gap-2">
    {open && <RankCard {...props}/>}
    <button type="button" aria-label={t("Linh vật đồng hành")} aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-full border border-border bg-card p-3 text-primary shadow-lg"><PawPrint size={19}/></button>
  </aside>;
}