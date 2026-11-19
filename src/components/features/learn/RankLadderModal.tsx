"use client";

import { Shield } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { progression } from "@/lib/rank-system";
import { useLanguage } from "@/lib/i18n";

export function RankLadderModal({ open, onClose, xp, streak }: { open: boolean; onClose: () => void; xp: number; streak: number }) {
  const { language, t } = useLanguage();
  const data = progression(xp, streak);
  return <Modal open={open} onClose={onClose} size="xl" title={t("Bảng xếp hạng Rank")} description={t("Tiến trình XP và Streak quyết định bậc thi đấu của bạn.")}>
    <div className="space-y-5">
      <div className="flex items-center gap-4 rounded-xl bg-primary-tint p-4">
        <div className={`grid size-16 shrink-0 place-items-center rounded-2xl border-4 bg-card text-primary ${data.currentRank.frame}`}><Shield size={30} /></div>
        <div className="min-w-0"><p className="text-xs text-muted">Lv.{data.level} · {streak} {t("ngày")}</p><h3 className="text-xl font-bold">{data.currentRank[language]} {data.currentRank.division} · {data.lpProgress} LP</h3><p className="text-sm text-muted">{data.currentLevelXp} / {data.nextLevelXp} XP</p></div>
      </div>
      <label className="block text-sm">{data.nextRank ? `${t("Tiến độ LP")} · ${data.nextRank[language]} ${data.nextRank.division}` : t("Đã đạt bậc cao nhất")}<progress className="block w-full accent-orange-500" max={100} value={data.lpProgress}/></label>
      <div className="grid max-h-[42vh] gap-2 overflow-y-auto sm:grid-cols-2">
        {data.allRanks.map((rank, index) => <div key={`${rank.en}-${rank.division ?? ""}`} className={`flex items-center justify-between rounded-lg border p-3 ${index === data.currentRank.index ? "border-primary bg-primary-tint" : index < data.currentRank.index ? "border-orange-300 text-foreground" : "border-border text-muted"}`}><span className="font-semibold">{rank[language]} {rank.division}</span><span className="text-xs text-muted">{rank.xp.toLocaleString()} XP</span></div>)}
      </div>
    </div>
  </Modal>;
}