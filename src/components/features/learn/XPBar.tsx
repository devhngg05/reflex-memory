"use client";

interface XPBarProps {
  xp: number;
  level: number;
}

function getXpThreshold(level: number): number {
  if (level === 1) return 100;
  if (level === 2) return 300;
  if (level === 3) return 600;
  if (level === 4) return 1000;
  return 1000 + (level - 5) * 500;
}

function getPreviousXpThreshold(level: number): number {
  if (level === 1) return 0;
  if (level === 2) return 100;
  if (level === 3) return 300;
  if (level === 4) return 600;
  return 1000 + (level - 5) * 500;
}

export function XPBar({ xp, level }: XPBarProps) {
  const currentThreshold = getXpThreshold(level);
  const previousThreshold = getPreviousXpThreshold(level);
  const currentLevelXp = xp - previousThreshold;
  const requiredXp = currentThreshold - previousThreshold;
  const progress = Math.min(100, (currentLevelXp / requiredXp) * 100);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-700">Lv {level}</span>
        <span className="text-xs text-slate-500">
          {currentLevelXp} / {requiredXp} XP
        </span>
      </div>
      <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-violet-500 to-violet-600 transition-all duration-300"
          style={{ width: `${progress}%` }}
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    </div>
  );
}
