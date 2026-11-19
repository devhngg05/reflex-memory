import type { AcademicRank, EvolutionStage } from "@/types/student";

export type RankDefinition = { vi: string; en: string; frame: string; xp: number; divisions: boolean; division?: string };
export type Progression = {
  xp: number;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
  currentRank: RankDefinition & { division: string; lp: number; index: number };
  nextRank: (RankDefinition & { division: string; index: number }) | null;
  lpProgress: number;
  allRanks: RankDefinition[];
};

const LEVEL_THRESHOLDS = [0, 100, 300, 600, 1_000];
const RANKS: RankDefinition[] = [
  { vi: "Sắt", en: "Iron", frame: "border-stone-500", xp: 0, divisions: true },
  { vi: "Đồng", en: "Bronze", frame: "border-amber-700", xp: 800, divisions: true },
  { vi: "Bạc", en: "Silver", frame: "border-slate-400", xp: 1_800, divisions: true },
  { vi: "Vàng", en: "Gold", frame: "border-yellow-500", xp: 3_000, divisions: true },
  { vi: "Bạch Kim", en: "Platinum", frame: "border-orange-500", xp: 4_500, divisions: true },
  { vi: "Lục Bảo", en: "Emerald", frame: "border-emerald-500", xp: 6_500, divisions: true },
  { vi: "Kim Cương", en: "Diamond", frame: "border-orange-500", xp: 9_000, divisions: true },
  { vi: "Cao Thủ", en: "Master", frame: "border-purple-500", xp: 12_000, divisions: false },
  { vi: "Đại Cao Thủ", en: "Grandmaster", frame: "border-red-500", xp: 16_000, divisions: false },
  { vi: "Thách Đấu", en: "Challenger", frame: "border-orange-400", xp: 22_000, divisions: false },
];

export function levelProgress(xp: number): Pick<Progression, "level" | "currentLevelXp" | "nextLevelXp" | "progressPercent"> {
  const safeXp = Math.max(0, Math.floor(Number.isFinite(xp) ? xp : 0));
  let level = 1;
  while (level < LEVEL_THRESHOLDS.length && safeXp >= LEVEL_THRESHOLDS[level]) level += 1;
  if (level === 5) level += Math.floor((safeXp - 1000) / 500);
  const previous = LEVEL_THRESHOLDS[level - 1] ?? 1_000 + (level - 5) * 500;
  const nextAbsolute = LEVEL_THRESHOLDS[level] ?? previous + 500;
  const nextLevelXp = Math.max(1, nextAbsolute - previous);
  const currentLevelXp = Math.min(nextLevelXp - 1, Math.max(0, safeXp - previous));
  return { level, currentLevelXp, nextLevelXp, progressPercent: Math.min(100, Math.floor((currentLevelXp / nextLevelXp) * 100)) };
}

export function progression(xp: number, streak = 0): Progression {
  const baseXp = Math.max(0, Math.floor(Number.isFinite(xp) ? xp : 0));
  const rankXp = baseXp + Math.min(30, Math.max(0, streak)) * 10;
  const levelData = levelProgress(baseXp);
  const expandedRanks = RANKS.flatMap((item, itemIndex) => {
    if (!item.divisions) return [{ ...item, division: "", xp: item.xp }];
    const nextThreshold = RANKS[itemIndex + 1]?.xp ?? item.xp + 800;
    const width = (nextThreshold - item.xp) / 4;
    return ["IV", "III", "II", "I"].map((itemDivision, index) => ({ ...item, division: itemDivision, xp: Math.round(item.xp + width * index) }));
  });
  const currentIndex = expandedRanks.reduce((index, item, current) => rankXp >= item.xp ? current : index, 0);
  const current = expandedRanks[currentIndex];
  const next = expandedRanks[currentIndex + 1] ?? null;
  const lpProgress = next ? Math.floor(100 * (rankXp - current.xp) / (next.xp - current.xp)) : 100;
  return {
    xp: rankXp,
    ...levelData,
    currentRank: { ...current, lp: lpProgress, index: currentIndex },
    nextRank: next ? { ...next, index: currentIndex + 1 } : null,
    lpProgress,
    allRanks: expandedRanks,
  };
}

export function academicRank(level: number, streak: number, xp?: number): AcademicRank {
  const xpValue = xp ?? (level <= 1 ? 0 : level <= 4 ? [0, 0, 100, 300, 600][level] : 1_000 + (level - 5) * 500);
  const data = progression(xpValue, streak);
  const evolutionStage = Math.min(5, Math.floor(data.currentRank.index / 2) + 1) as EvolutionStage;
  return {
    index: data.currentRank.index,
    name: { vi: data.currentRank.vi, en: data.currentRank.en },
    frame: data.currentRank.frame,
    division: data.currentRank.division,
    progress: data.lpProgress,
    evolutionStage,
    evolutionProgress: data.progressPercent,
  };
}
