import { Suspense } from "react";
import type { ReactNode } from "react";
import { requireUser } from "@/lib/session-guard";
import { LearnHeader, LearnHeaderFallback } from "@/components/features/learn/LearnHeader";

async function HeaderGate() {
  const user = await requireUser();
  return (
    <LearnHeader
      profile={{
        id: user.id,
        name: user.name,
        role: user.role === "ADMIN" ? "ADMIN" : "STUDENT",
        xp: user.xp,
        level: user.level,
        streakCount: user.streakCount,
        streakFreezeCount: user.streakFreezeCount,
        lastActiveDate: user.lastActiveDate,
      }}
    />
  );
}

export default function LearnLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <Suspense fallback={<LearnHeaderFallback />}>
        <HeaderGate />
      </Suspense>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">{children}</main>
    </div>
  );
}
