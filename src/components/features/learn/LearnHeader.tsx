"use client";

import Link from "next/link";
import { LogOut, Timer } from "lucide-react";
import { Brand } from "@/components/ui/Brand";
import { StreakBadge } from "@/components/features/learn/StreakBadge";
import { ShieldBadge } from "@/components/features/learn/ShieldBadge";
import { XPBar } from "@/components/features/learn/XPBar";
import { SoundToggle } from "@/components/features/learn/SoundToggle";
import { SignOutButton } from "@/components/features/auth/SignOutButton";
import type { StudentProfile } from "@/types/student";

export function LearnHeader({ profile }: { profile: StudentProfile }) {
  return (
    <header className="border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-3">
            <Brand />
            <div className="flex items-center gap-2 lg:hidden">
              <Link
                href="/learn/arena"
                aria-label="Đấu Trường 60s"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white transition hover:bg-violet-700"
              >
                <Timer size={18} aria-hidden="true" />
              </Link>
              <SoundToggle />
              <SignOutButton compact />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <StreakBadge count={profile.streakCount} freezeCount={profile.streakFreezeCount} showShield={false} />
            <ShieldBadge count={profile.streakFreezeCount} />
            <div className="min-w-[180px] rounded-xl border border-slate-200 bg-white px-4 py-2">
              <XPBar xp={profile.xp} level={profile.level} />
            </div>
            <Link
              href="/learn/arena"
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
            >
              <Timer size={16} aria-hidden="true" /> Đấu Trường 60s
            </Link>
            <div className="hidden items-center gap-2 lg:flex">
              <SoundToggle />
              <SignOutButton compact />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export function LearnHeaderFallback() {
  return (
    <header className="border-b border-slate-200 bg-white/80">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-8">
        <Brand />
        <p role="status" className="flex items-center gap-2 text-sm text-slate-400">
          <LogOut size={16} className="animate-pulse" aria-hidden="true" /> Đang tải hồ sơ…
        </p>
      </div>
    </header>
  );
}
