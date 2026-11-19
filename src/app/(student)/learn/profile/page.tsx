import { Suspense } from "react";
import type { Metadata } from "next";
import { ProfilePageClient } from "@/components/features/profile/ProfilePageClient";
import { Card } from "@/components/ui/Card";
import { requireUser } from "@/lib/session-guard";
import {
  getStudentProfileWithStats,
  listStudySetsForUser,
} from "@/lib/study-service";

export const metadata: Metadata = {
  title: "Trang cá nhân | Reflex Memory",
  description: "Quản lý hồ sơ cá nhân, mục tiêu học tập và tiến độ rèn phản xạ của bạn.",
};

function ProfileSkeleton() {
  return (
    <div role="status" aria-label="Đang tải hồ sơ cá nhân" className="space-y-6">
      <div className="h-5 w-48 animate-pulse rounded-lg bg-slate-200/80 dark:bg-slate-800/80" />

      <Card className="overflow-hidden">
        <div className="h-48 w-full animate-pulse bg-slate-200/80 dark:bg-slate-800/80 sm:h-64" />
        <div className="px-5 pb-6 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
            <div className="-mt-14 size-28 animate-pulse rounded-full border-4 border-white bg-slate-200 dark:bg-slate-800 sm:-mt-18 sm:size-36" />
            <div className="flex-1 space-y-2.5 pt-2">
              <div className="h-7 w-56 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-80 max-w-full animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
            </div>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-100 dark:border-slate-800 pt-5">
            <div className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
            <div className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
            <div className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          </div>
        </div>
      </Card>

      <div className="h-12 w-full animate-pulse rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 lg:col-span-5" />
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 lg:col-span-7" />
      </div>
    </div>
  );
}

async function ProfileContent() {
  const user = await requireUser();
  const [initialProfile, setsResponse] = await Promise.all([
    getStudentProfileWithStats(user.id),
    listStudySetsForUser(user.id, { page: 1, limit: 50, search: "" }),
  ]);

  return (
    <ProfilePageClient
      initialProfile={initialProfile}
      initialSets={setsResponse.sets}
    />
  );
}

export default function StudentProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}
