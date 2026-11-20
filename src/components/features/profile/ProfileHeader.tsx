"use client";

import { AnimatedCounter } from "@/components/ui/MotionPrimitives";
import { useLanguage } from "@/lib/i18n";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Award,
  BookMarked,
  BookOpen,
  Flame,
  GraduationCap,
  PencilLine,
  ShieldCheck,
  Target,
  Zap,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ImageUploadTrigger } from "@/components/features/profile/ImageUploadTrigger";
import { requestJson, toErrorMessage } from "@/lib/api-client";
import type { UserProfile } from "@/types/student";

export interface ProfileHeaderProps {
  profile: UserProfile;
  onProfileUpdated: (updated: UserProfile) => void;
  onEditClick: () => void;
}

export function ProfileHeader({
  profile,
  onProfileUpdated,
  onEditClick,
}: ProfileHeaderProps) {
  const { t, locale } = useLanguage();
  const router = useRouter();
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [failedCoverSrc, setFailedCoverSrc] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [uploadNotice, setUploadNotice] = useState("");

  const activeCoverUrl = coverPreview ?? profile.coverImage;
  const showCoverImage =
    Boolean(activeCoverUrl && activeCoverUrl.trim()) && failedCoverSrc !== activeCoverUrl;
  const activeAvatarUrl = avatarPreview ?? profile.image;

  const handleImageSaved = async (field: "image" | "coverImage", url: string) => {
    setUploadError("");
    setUploadNotice("");
    try {
      const updated = await requestJson<UserProfile>("/api/user/profile", {
        method: "PATCH",
        body: { [field]: url },
      });
      onProfileUpdated(updated);
      setUploadNotice(
        field === "image"
          ? t("Đã cập nhật ảnh đại diện thành công.")
          : t("Đã cập nhật ảnh bìa thành công."),
      );
      router.refresh();
    } catch (err) {
      setUploadError(toErrorMessage(err, t("Không thể lưu ảnh vào hồ sơ.")));
      throw err;
    }
  };

  const hasAcademicTags = Boolean(
    profile.school || profile.major || profile.studyGoal || profile.targetScore,
  );

  return (
    <Card className="overflow-hidden">
      {/* Cover Photo Banner */}
      <div className="relative h-48 w-full overflow-hidden bg-linear-to-br from-orange-700 via-primary to-slate-900 sm:h-64">
        {showCoverImage && activeCoverUrl ? (
          <>
            <Image
              src={activeCoverUrl}
              alt={t("Ảnh bìa của {0}", profile.name)}
              fill
              unoptimized
              sizes="(max-width: 1200px) 100vw, 1152px"
              className="object-cover"
              onError={() => setFailedCoverSrc(activeCoverUrl)}
            />
            <div
              className="pointer-events-none absolute inset-0 bg-linear-to-t from-slate-950/45 via-slate-950/10 to-transparent"
              aria-hidden="true"
            />
          </>
        ) : (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <div className="absolute -left-16 -top-16 size-64 rounded-full bg-orange-400/25 blur-3xl" />
            <div className="absolute -bottom-20 right-10 size-72 rounded-full bg-amber-400/20 blur-3xl" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.14),transparent_55%)]" />
          </div>
        )}

        <div className="absolute bottom-3.5 right-3.5 z-10 sm:bottom-4 sm:right-5">
          <ImageUploadTrigger
            uploadType="cover"
            variant="cover-button"
            label={t("Chỉnh sửa ảnh bìa")}
            onPreviewChange={setCoverPreview}
            onUploaded={(url) => handleImageSaved("coverImage", url)}
            onError={setUploadError}
          />
        </div>
      </div>

      {/* Lower Body Overlapping Cover Edge */}
      <div className="px-5 pb-6 sm:px-8 sm:pb-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          {/* Avatar + Identity Column */}
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
            <div className="relative -mt-14 inline-flex shrink-0 self-start sm:-mt-18">
              <Avatar
                image={activeAvatarUrl}
                name={profile.name}
                alt={t("Ảnh đại diện của {0}", profile.name)}
                className="[&>div]:h-28 [&>div]:w-28 [&>div]:border-4 [&>div]:border-white [&>div]:bg-primary-tint [&>div]:text-3xl [&>div]:shadow-md sm:[&>div]:h-36 sm:[&>div]:w-36 sm:[&>div]:text-4xl"
                badge={
                  <ImageUploadTrigger
                    uploadType="avatar"
                    variant="camera-icon"
                    label={t("Đổi ảnh đại diện")}
                    onPreviewChange={setAvatarPreview}
                    onUploaded={(url) => handleImageSaved("image", url)}
                    onError={setUploadError}
                    className="translate-x-0.5 translate-y-0.5"
                  />
                }
              />
            </div>

            <div className="min-w-0 pt-1 sm:pb-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="truncate text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
                  {profile.name}
                </h1>
                <Badge
                  variant="sky"
                  size="lg"
                  icon={<Zap size={13} fill="currentColor" />}
                >
                  {t("Level")} {profile.level}
                </Badge>
                <Badge
                  variant={profile.role === "ADMIN" ? "amber" : "emerald"}
                  size="lg"
                  icon={<ShieldCheck size={13} />}
                >
                  {profile.role === "ADMIN" ? t("Quản trị viên") : t("Học viên")}
                </Badge>
              </div>

              {profile.bio ? (
                <p className="mt-2 max-w-2xl [overflow-wrap:anywhere] text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {profile.bio}
                </p>
              ) : (
                <p className="mt-2 text-sm text-slate-400">
                  {t("Chưa có lời giới thiệu cá nhân. Hãy bổ sung mục tiêu và định hướng học tập của bạn!")}
                </p>
              )}
            </div>
          </div>

          {/* Action Button */}
          <div className="flex shrink-0 items-center gap-2 sm:pt-3 lg:pt-4">
            <Button
              variant="outline"
              size="md"
              leftIcon={<PencilLine size={16} />}
              onClick={onEditClick}
            >
              {t("Chỉnh sửa hồ sơ")}
            </Button>
          </div>
        </div>

        {/* Academic Info Tags + Quick Stats Bar */}
        <div className="mt-6 flex flex-col gap-5 border-t border-slate-100 dark:border-slate-800 pt-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {profile.school && (
              <Badge variant="slate" size="lg" icon={<GraduationCap size={14} />}>
                {profile.school}
              </Badge>
            )}
            {profile.major && (
              <Badge variant="sky" size="lg" icon={<BookOpen size={14} />}>
                {profile.major}
              </Badge>
            )}
            {profile.studyGoal && (
              <Badge variant="emerald" size="lg" icon={<Target size={14} />}>
                {profile.studyGoal}
              </Badge>
            )}
            {profile.targetScore && (
              <Badge variant="amber" size="lg" icon={<Award size={14} />}>
                {t("Mục tiêu:")} {profile.targetScore}
              </Badge>
            )}
            {!hasAcademicTags && (
              <button
                type="button"
                onClick={onEditClick}
                className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-800 px-3 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 transition hover:border-orange-300 dark:hover:border-orange-800 hover:text-primary"
              >
                <GraduationCap size={14} aria-hidden="true" />
                {t("+ Thêm trường lớp, chuyên ngành & điểm mục tiêu")}
              </button>
            )}
          </div>

          {/* Quick Stats Cluster: Tổng XP, Chuỗi Streak, Số bộ đề đã tạo */}
          <dl className="grid min-w-0 grid-cols-1 gap-2 min-[400px]:grid-cols-3 sm:gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2 [overflow-wrap:anywhere] rounded-xl border border-slate-200/80 dark:border-stone-800 bg-slate-50/80 dark:bg-stone-900/90 p-2.5 sm:p-3.5">
              <span className="flex size-7 sm:size-9 shrink-0 items-center justify-center rounded-lg bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-300">
                <Zap className="w-4 h-4 sm:w-[18px] sm:h-[18px]" fill="currentColor" aria-hidden="true" />
              </span>
              <div>
                <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{t("Tổng XP")}</dt>
                <dd className="font-mono text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  {profile.stats.xp.toLocaleString(locale)}
                </dd>
              </div>
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-2 [overflow-wrap:anywhere] rounded-xl border border-slate-200/80 dark:border-stone-800 bg-slate-50/80 dark:bg-stone-900/90 p-2.5 sm:p-3.5">
              <span className="flex size-7 sm:size-9 shrink-0 items-center justify-center rounded-lg bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-300">
                <Flame className="w-4 h-4 sm:w-[18px] sm:h-[18px]" fill="currentColor" aria-hidden="true" />
              </span>
              <div>
                <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{t("Streak")}</dt>
                <dd className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  <AnimatedCounter value={profile.stats.streakCount}/> {t("ngày")}
                </dd>
              </div>
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-2 [overflow-wrap:anywhere] rounded-xl border border-slate-200/80 dark:border-stone-800 bg-slate-50/80 dark:bg-stone-900/90 p-2.5 sm:p-3.5">
              <span className="flex size-7 sm:size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-300">
                <BookMarked className="w-4 h-4 sm:w-[18px] sm:h-[18px]" aria-hidden="true" />
              </span>
              <div>
                <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{t("Bộ đề tạo")}</dt>
                <dd className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  {profile.stats.studySetsCount}
                </dd>
              </div>
            </div>
          </dl>
        </div>

        {(uploadError || uploadNotice) && (
          <div className="mt-4">
            {uploadError && (
              <Alert
                tone="error"
                message={uploadError}
                onDismiss={() => setUploadError("")}
              />
            )}
            {!uploadError && uploadNotice && (
              <Alert
                tone="success"
                message={uploadNotice}
                onDismiss={() => setUploadNotice("")}
              />
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
