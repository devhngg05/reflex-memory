"use client";

import { useLanguage } from "@/lib/i18n";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BookMarked,
  BookOpen,
  Flame,
  GraduationCap,
  ShieldCheck,
  Target,
  UserPen,
  Zap,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { requestJson } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/types/student";

export interface StudentAuthorCardProps {
  profile?: UserProfile | null;
  className?: string;
}

export function StudentAuthorCardSkeleton({ className }: { className?: string }) {
  const { t } = useLanguage();
  return (
    <Card
      role="status"
      aria-label={t("Đang tải thẻ tác giả học viên")}
      className={cn("overflow-hidden", className, "hidden lg:block")}
    >
      <div className="h-20 w-full animate-pulse bg-slate-200/80 dark:bg-slate-800/80" />
      <div className="p-5">
        <div className="flex items-end gap-3.5">
          <div className="-mt-10 size-14 shrink-0 animate-pulse rounded-full border-4 border-white bg-slate-200 dark:bg-slate-800" />
          <div className="flex-1 space-y-2 pb-0.5">
            <div className="h-4 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-24 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
          </div>
        </div>
        <div className="mt-4 space-y-2">
          <div className="h-3.5 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
          <div className="h-3.5 w-3/4 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="mt-4 h-9 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      </div>
    </Card>
  );
}

export function StudentAuthorCard({ profile, className }: StudentAuthorCardProps) {
  const { t, locale } = useLanguage();
  const [fetchedProfile, setFetchedProfile] = useState<UserProfile | null>(null);
  const [fetchFinished, setFetchFinished] = useState(false);
  const [failedCoverSrc, setFailedCoverSrc] = useState<string | null>(null);

  useEffect(() => {
    if (profile) return;

    const controller = new AbortController();
    requestJson<UserProfile>("/api/user/profile", { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setFetchedProfile(data);
        setFetchFinished(true);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setFetchFinished(true);
      });

    return () => controller.abort();
  }, [profile]);

  const activeProfile = profile ?? fetchedProfile;

  if (!activeProfile && !fetchFinished) {
    return <StudentAuthorCardSkeleton className={className} />;
  }

  if (!activeProfile) {
    return null;
  }

  const coverUrl = activeProfile.coverImage?.trim() || null;
  const showCover = Boolean(coverUrl) && failedCoverSrc !== coverUrl;

  return (
    <Card className={cn("overflow-hidden", className, "hidden lg:block")}>
      {/* Mini Cover Banner */}
      <div className="relative h-20 w-full overflow-hidden bg-linear-to-r from-orange-700 via-primary to-slate-800">
        {showCover && coverUrl ? (
          <>
            <Image
              src={coverUrl}
              alt=""
              fill
              unoptimized
              sizes="420px"
              className="object-cover"
              onError={() => setFailedCoverSrc(coverUrl)}
            />
            <div
              className="pointer-events-none absolute inset-0 bg-linear-to-t from-slate-950/40 to-transparent"
              aria-hidden="true"
            />
          </>
        ) : (
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18),transparent_60%)]"
            aria-hidden="true"
          />
        )}

        <div className="absolute right-3 top-2.5">
          <Badge
            variant="sky"
            size="sm"
            icon={<ShieldCheck size={11} />}
            className="border-white/30 bg-white/90 dark:bg-slate-900/90 text-primary-hover shadow-2xs backdrop-blur-xs"
          >
            {t("Tác giả bộ đề")}
          </Badge>
        </div>
      </div>

      {/* Author Identity & Academic Context */}
      <div className="p-5">
        <div className="flex items-end gap-3.5">
          <div className="-mt-10 shrink-0">
            <Avatar
              image={activeProfile.image}
              name={activeProfile.name}
              size="lg"
              className="[&>div]:size-14 [&>div]:border-4 [&>div]:border-white [&>div]:shadow-sm"
            />
          </div>

          <div className="min-w-0 flex-1 pb-0.5">
            <h3 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
              {activeProfile.name}
            </h3>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{activeProfile.email}</p>
          </div>
        </div>

        <div className="mt-4 space-y-2 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70 p-3 text-xs">
          <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
            <GraduationCap
              size={15}
              className="mt-0.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="line-clamp-2">
              {activeProfile.school || t("Chưa cập nhật trường / lớp")}
            </span>
          </div>

          {activeProfile.major && (
            <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
              <BookOpen
                size={15}
                className="mt-0.5 shrink-0 text-orange-500 dark:text-orange-300"
                aria-hidden="true"
              />
              <span className="line-clamp-1">{activeProfile.major}</span>
            </div>
          )}

          <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
            <Target
              size={15}
              className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-300"
              aria-hidden="true"
            />
            <span className="line-clamp-2">
              {activeProfile.studyGoal || t("Đang xây dựng mục tiêu học tập cá nhân")}
            </span>
          </div>
        </div>

        {/* 2x2 Personal Learning Metrics */}
        <dl className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Zap size={13} className="text-primary" fill="currentColor" aria-hidden="true" />
              {t("Cấp độ")}
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              {t("Level")} {activeProfile.level}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Zap size={13} className="text-amber-500 dark:text-amber-300" aria-hidden="true" />
              {t("Tổng XP")}
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              {activeProfile.stats.xp.toLocaleString(locale)} XP
            </dd>
          </div>

          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Flame size={13} className="text-orange-500 dark:text-orange-300" fill="currentColor" aria-hidden="true" />
              {t("Chuỗi Streak")}
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              {activeProfile.stats.streakCount} {t("ngày")}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <BookMarked size={13} className="text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
              {t("Đã tạo")}
            </dt>
            <dd className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              {activeProfile.stats.studySetsCount} {t("bộ đề")}
            </dd>
          </div>
        </dl>

        {/* Update Profile Quick Link */}
        <div className="mt-4">
          <Link href="/learn/profile" className="block">
            <Button
              type="button"
              variant="outline"
              size="sm"
              fullWidth
              leftIcon={<UserPen size={14} />}
            >
              {t("Cập nhật hồ sơ")}
            </Button>
          </Link>
        </div>

        <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {t("Bộ đề sau khi tạo sẽ gắn tên và huy hiệu tác giả của bạn.")}
        </p>
      </div>
    </Card>
  );
}
