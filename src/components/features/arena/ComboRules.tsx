import { Flame } from "lucide-react";

/** Bảng quy tắc combo Đấu trường: khớp với `ComboBadge` và `getComboMilestone`. */
const TIERS = [
  { streak: "3 câu đúng liên tiếp", multiplier: "x2", style: "bg-amber-100 text-amber-700 border-amber-200" },
  { streak: "5 câu đúng liên tiếp", multiplier: "x3", style: "bg-orange-100 text-orange-700 border-orange-200" },
  { streak: "10 câu đúng liên tiếp", multiplier: "x5", style: "bg-fuchsia-100 text-fuchsia-700 border-fuchsia-200" },
] as const;

export function ComboRules() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
        <Flame size={20} className="text-orange-500" aria-hidden="true" /> Luật Combo
      </h2>
      <p className="mt-1 text-sm text-slate-500">Chuỗi câu đúng liên tiếp sẽ nhân điểm. Sai một câu là combo về 0.</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {TIERS.map((tier) => (
          <li key={tier.multiplier} className={`rounded-xl border px-4 py-3 ${tier.style}`}>
            <p className="text-2xl font-black">{tier.multiplier}</p>
            <p className="mt-1 text-xs font-medium">{tier.streak}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
