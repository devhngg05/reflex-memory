import { T } from "@/lib/i18n";
import { Suspense } from "react";
import { requireUser } from "@/lib/session-guard";
import { ArenaSetPicker } from "@/components/features/arena/ArenaSetPicker";
import { Leaderboard } from "@/components/features/arena/Leaderboard";
import { ComboRules } from "@/components/features/arena/ComboRules";

async function ArenaSets() {
  await requireUser();
  return <ArenaSetPicker />;
}

async function ArenaLeaderboard() {
  await requireUser();
  return <Leaderboard />;
}

export default function ArenaPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <Suspense fallback={<p role="status" className="text-slate-500 dark:text-slate-400"><T message={"Đang tải bộ đề đấu trường…"} /></p>}>
        <ArenaSets />
      </Suspense>
      <ComboRules />
      <Suspense fallback={<p role="status" className="text-slate-500 dark:text-slate-400"><T message={"Đang tải bảng xếp hạng…"} /></p>}>
        <ArenaLeaderboard />
      </Suspense>
    </div>
  );
}

