import { CelebrationOverlay } from "@/components/ui/CelebrationOverlay";
import { Companion } from "@/components/features/learn/RankCard";
import { Suspense } from "react";
import type { ReactNode } from "react";
import { requireUser } from "@/lib/session-guard";
import {
  LearnHeader,
  LearnHeaderFallback,
} from "@/components/features/learn/LearnHeader";

async function HeaderGate() {
  const user = await requireUser();
  return (
    <><div className="hidden md:block"><Companion level={user.level} streak={user.streakCount} xp={user.xp}/></div><LearnHeader
      profile={{
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        coverImage: user.coverImage,
        school: user.school,
        role: user.role === "ADMIN" ? "ADMIN" : "STUDENT",
        xp: user.xp,
        level: user.level,
        streakCount: user.streakCount,
        streakFreezeCount: user.streakFreezeCount,
        lastActiveDate: user.lastActiveDate ?? null,
      }}
    /></>
  );
}

export default function LearnLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen min-w-0 w-full flex-col bg-background">
      <Suspense fallback={<LearnHeaderFallback />}>
        <HeaderGate />
      </Suspense>
      <CelebrationOverlay/>
      <main className="mx-auto min-w-0 w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
