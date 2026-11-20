"use client";

import { useLanguage } from "@/lib/i18n";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  Clock,
  Compass,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  PencilLine,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Tabs } from "@/components/ui/Tabs";
import { Textarea } from "@/components/ui/Textarea";
import { CreateStudySetForm } from "@/components/features/learn/CreateStudySetForm";
import { requestJson, toErrorMessage } from "@/lib/api-client";
import type {
  StudySetsResponse,
  StudySetStatus,
  StudySetSummary,
  UserProfile,
} from "@/types/student";

import { ActivityHeatmap } from "./ActivityHeatmap";
export type ProfileTabId = "overview" | "my-sets" | "edit";

export interface ProfileTabsProps {
  profile: UserProfile;
  sets: StudySetSummary[];
  activeTab: ProfileTabId;
  onTabChange: (tab: ProfileTabId) => void;
  onProfileUpdated: (updated: UserProfile) => void;
  onSetsUpdated: (sets: StudySetSummary[]) => void;
}

function getXpProgress(xp: number, level: number): {
  currentFloor: number;
  nextCeiling: number;
  percent: number;
} {
  const thresholds = [0, 100, 300, 600, 1000];
  const floorFor = (lv: number) => {
    if (lv <= 1) return 0;
    if (lv <= 5) return thresholds[lv - 1] ?? 0;
    return 1000 + (lv - 5) * 500;
  };
  const currentFloor = floorFor(level);
  const nextCeiling = floorFor(level + 1);
  const span = Math.max(1, nextCeiling - currentFloor);
  const gained = Math.max(0, xp - currentFloor);
  const percent = Math.min(100, Math.round((gained / span) * 100));
  return { currentFloor, nextCeiling, percent };
}

function getMasteryLabel(averageScore: number, totalAttempts: number): {
  label: string;
  variant: "emerald" | "amber" | "sky" | "slate";
} {
  if (totalAttempts === 0) {
    return { label: "Mới bắt đầu", variant: "slate" };
  }
  if (averageScore >= 8.0) {
    return { label: "Thành thạo cao", variant: "emerald" };
  }
  if (averageScore >= 6.0) {
    return { label: "Đang tiến bộ tốt", variant: "sky" };
  }
  return { label: "Cần rèn thêm phản xạ", variant: "amber" };
}

function statusBadgeConfig(status: StudySetStatus): {
  label: string;
  codeLabel: string;
  variant: "emerald" | "amber" | "red";
} {
  if (status === "READY") {
    return { label: "Sẵn sàng", codeLabel: "READY", variant: "emerald" };
  }
  if (status === "PENDING") {
    return { label: "Đang tạo", codeLabel: "PENDING", variant: "amber" };
  }
  return { label: "Lỗi", codeLabel: "ERROR", variant: "red" };
}

interface EditProfileFormProps {
  profile: UserProfile;
  onSaved: (updated: UserProfile) => void;
}

function EditProfileForm({ profile, onSaved }: EditProfileFormProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [school, setSchool] = useState(profile.school ?? "");
  const [major, setMajor] = useState(profile.major ?? "");
  const [studyGoal, setStudyGoal] = useState(profile.studyGoal ?? "");
  const [targetScore, setTargetScore] = useState(profile.targetScore ?? "");

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validateClient = (): boolean => {
    const nextErrors: Record<string, string> = {};
    const trimmedName = name.trim();

    if (trimmedName.length < 2) {
      nextErrors.name = t("Tên hiển thị cần ít nhất 2 ký tự.");
    } else if (trimmedName.length > 80) {
      nextErrors.name = t("Tên hiển thị tối đa 80 ký tự.");
    }

    if (bio.trim().length > 500) {
      nextErrors.bio = t("Giới thiệu tối đa 500 ký tự.");
    }
    if (school.trim().length > 160) {
      nextErrors.school = t("Trường / lớp / đơn vị tối đa 160 ký tự.");
    }
    if (major.trim().length > 160) {
      nextErrors.major = t("Chuyên ngành / môn trọng tâm tối đa 160 ký tự.");
    }
    if (studyGoal.trim().length > 300) {
      nextErrors.studyGoal = t("Mục tiêu học tập tối đa 300 ký tự.");
    }
    if (targetScore.trim().length > 60) {
      nextErrors.targetScore = t("Điểm mục tiêu tối đa 60 ký tự.");
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleReset = () => {
    setName(profile.name);
    setBio(profile.bio ?? "");
    setSchool(profile.school ?? "");
    setMajor(profile.major ?? "");
    setStudyGoal(profile.studyGoal ?? "");
    setTargetScore(profile.targetScore ?? "");
    setFieldErrors({});
    setFormError("");
    setSuccessMessage("");
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    setFormError("");
    setSuccessMessage("");

    if (!validateClient()) {
      return;
    }

    setSaving(true);
    try {
      const updated = await requestJson<UserProfile>("/api/user/profile", {
        method: "PATCH",
        body: {
          name: name.trim(),
          bio: bio.trim() || null,
          school: school.trim() || null,
          major: major.trim() || null,
          studyGoal: studyGoal.trim() || null,
          targetScore: targetScore.trim() || null,
        },
      });
      onSaved(updated);
      setSuccessMessage(t("Đã cập nhật thông tin cá nhân thành công!"));
      router.refresh();
    } catch (err) {
      setFormError(toErrorMessage(err, t("Không thể lưu thông tin hồ sơ. Vui lòng thử lại.")));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("Chỉnh sửa hồ sơ cá nhân")}</CardTitle>
        <CardDescription>
          {t("Cập nhật thông tin hiển thị và định hướng học tập của bạn. Tên và ảnh đại diện sẽ được đồng bộ ngay trên thanh điều hướng.")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5">
          {formError && (
            <Alert
              tone="error"
              message={formError}
              onDismiss={() => setFormError("")}
            />
          )}
          {successMessage && (
            <Alert
              tone="success"
              message={successMessage}
              onDismiss={() => setSuccessMessage("")}
            />
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label={t("Tên hiển thị")}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              required
              disabled={saving}
              placeholder={t("Nguyễn Minh Anh")}
              error={fieldErrors.name}
              helperText={t("Hiển thị trên hồ sơ, bảng xếp hạng Đấu trường và bộ đề do bạn tạo.")}
            />

            <Input
              label={t("Email đăng nhập")}
              value={profile.email}
              disabled
              helperText={t("Email định danh tài khoản (không thể thay đổi).")}
            />
          </div>

          <Textarea
            label={t("Giới thiệu ngắn (Bio)")}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={500}
            rows={3}
            disabled={saving}
            placeholder={t("Chia sẻ châm ngôn học tập, sở thích hoặc phương pháp ôn luyện của bạn…")}
            error={fieldErrors.bio}
            helperText={t("{0} / 500 ký tự", bio.length)}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label={t("Trường / Lớp / Đơn vị")}
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              maxLength={160}
              disabled={saving}
              leftIcon={<GraduationCap size={17} />}
              placeholder={t("Ví dụ: THPT Chuyên Hà Nội - Amsterdam / ĐH Bách Khoa")}
              error={fieldErrors.school}
            />

            <Input
              label={t("Chuyên ngành / Môn trọng tâm")}
              value={major}
              onChange={(e) => setMajor(e.target.value)}
              maxLength={160}
              disabled={saving}
              leftIcon={<BookOpen size={17} />}
              placeholder={t("Ví dụ: Toán - Lý - Anh / Khoa học máy tính")}
              error={fieldErrors.major}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label={t("Mục tiêu học tập")}
              value={studyGoal}
              onChange={(e) => setStudyGoal(e.target.value)}
              maxLength={300}
              disabled={saving}
              leftIcon={<Target size={17} />}
              placeholder={t("Ví dụ: Chinh phục kỳ thi THPT Quốc gia 2027")}
              error={fieldErrors.studyGoal}
            />

            <Input
              label={t("Điểm mục tiêu")}
              value={targetScore}
              onChange={(e) => setTargetScore(e.target.value)}
              maxLength={60}
              disabled={saving}
              leftIcon={<Award size={17} />}
              placeholder={t("Ví dụ: 28.5+ Khối A01 / IELTS 8.0")}
              error={fieldErrors.targetScore}
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800 pt-5">
            <Button
              type="button"
              variant="ghost"
              disabled={saving}
              onClick={handleReset}
            >
              {t("Hoàn tác thay đổi")}
            </Button>
            <Button type="submit" variant="primary" isLoading={saving}>
              {t("Lưu thông tin hồ sơ")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function ProfileTabs({
  profile,
  sets,
  activeTab,
  onTabChange,
  onProfileUpdated,
  onSetsUpdated,
}: ProfileTabsProps) {
  const { t, locale } = useLanguage();
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [refreshingSets, setRefreshingSets] = useState(false);

  const mySets = sets.filter((set) => set.creatorId === profile.id);
  const activeLearningSets = sets.filter((set) => set.status === "READY").slice(0, 6);
  const xpProgress = getXpProgress(profile.stats.xp, profile.level);
  const mastery = getMasteryLabel(profile.stats.averageScore, profile.stats.totalAttempts);

  const refreshProfileAndSets = async () => {
    setRefreshingSets(true);
    try {
      const [freshProfile, freshSets] = await Promise.all([
        requestJson<UserProfile>("/api/user/profile"),
        requestJson<StudySetsResponse>("/api/study-sets?page=1&limit=50"),
      ]);
      onProfileUpdated(freshProfile);
      onSetsUpdated(freshSets.sets);
    } catch {
      // CreateStudySetForm tự chuyển hướng sang trang làm bài sau khi tạo thành công.
    } finally {
      setRefreshingSets(false);
    }
  };

  const overviewContent = (
    <div className="grid gap-6 lg:grid-cols-12">
      <ActivityHeatmap activity={profile.activity}/>
      {/* Left Column: Study Goal & Target Score Card */}
      <div className="min-w-0 space-y-6 lg:col-span-5">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
            <div>
              <CardTitle>{t("Mục tiêu & Định hướng")}</CardTitle>
              <CardDescription className="mt-1">
                {t("Kim chỉ nam cho lộ trình rèn phản xạ mỗi ngày")}
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<PencilLine size={14} />}
              onClick={() => onTabChange("edit")}
            >
              {t("Sửa")}
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-orange-100 dark:border-orange-800 bg-primary-tint/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                <Target size={14} aria-hidden="true" />
                {t("Mục tiêu học tập")}
              </div>
              <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {profile.studyGoal ?? t("Chưa đặt mục tiêu học tập cụ thể")}
              </p>

              <div className="mt-4 flex items-center justify-between rounded-lg bg-surface px-3.5 py-2.5 shadow-2xs">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Award size={15} className="text-amber-500 dark:text-amber-300" aria-hidden="true" />
                  {t("Điểm mục tiêu")}
                </span>
                <span className="text-sm font-bold text-primary">
                  {profile.targetScore ?? t("Chưa thiết lập")}
                </span>
              </div>
            </div>

            <dl className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="inline-flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <GraduationCap size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
                  {t("Trường / Đơn vị")}
                </dt>
                <dd className="min-w-0 [overflow-wrap:anywhere] text-right font-medium text-slate-800 dark:text-slate-100">
                  {profile.school ?? t("Chưa cập nhật")}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="inline-flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <BookOpen size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
                  {t("Trọng tâm")}
                </dt>
                <dd className="min-w-0 [overflow-wrap:anywhere] text-right font-medium text-slate-800 dark:text-slate-100">
                  {profile.major ?? t("Chưa cập nhật")}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="inline-flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <Clock size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
                  {t("Tham gia từ")}
                </dt>
                <dd className="min-w-0 [overflow-wrap:anywhere] text-right font-medium text-slate-800 dark:text-slate-100">
                  {new Date(profile.createdAt).toLocaleDateString(locale)}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* XP Level Progress Card */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base">{t("Tiến trình Cấp độ")}</CardTitle>
              <Badge variant={mastery.variant}>{t(mastery.label)}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-semibold text-slate-800 dark:text-slate-100">{t("Level")} {profile.level}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {profile.stats.xp.toLocaleString(locale)} /{" "}
                {xpProgress.nextCeiling.toLocaleString(locale)} XP
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={xpProgress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t("Tiến độ lên cấp tiếp theo")}
              className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
            >
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${xpProgress.percent}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t("Còn")}{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {Math.max(0, xpProgress.nextCeiling - profile.stats.xp).toLocaleString(locale)} XP
              </span>{" "}
              {t("để thăng hạng lên Level")} {profile.level + 1}.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Right Column: Practice Metrics & Quick Knowledge Map Links */}
      <div className="min-w-0 space-y-6 lg:col-span-7">
        <Card>
          <CardHeader>
            <CardTitle id="learning-stats" className="scroll-mt-24">{t("Tổng hợp chỉ số luyện tập")}</CardTitle>
            <CardDescription>
              {t("Thống kê thực tế từ các phiên Luyện tập hằng ngày và Đấu trường 60 giây")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3.5 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/70 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <BarChart3 size={15} className="text-primary" aria-hidden="true" />
                  {t("Số lượt làm câu hỏi")}
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {profile.stats.totalAttempts.toLocaleString(locale)}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {profile.stats.completedQuizzes} {t("phiên hoàn thành")}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/70 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Award size={15} className="text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
                  {t("Điểm trung bình")}
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {profile.stats.averageScore.toFixed(1)}
                  <span className="text-sm font-normal text-slate-400"> / 10</span>
                </p>
                <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                  {t("Chính xác")} {profile.stats.accuracyRate}%
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/70 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <TrendingUp size={15} className="text-amber-500 dark:text-amber-300" aria-hidden="true" />
                  {t("Điểm phản xạ TB")}
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {profile.stats.avgReflexScore > 0 ? "+" : ""}
                  {profile.stats.avgReflexScore}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("Khiên bảo vệ:")} {profile.stats.streakFreezeCount}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Links to Knowledge Maps */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
            <div>
              <CardTitle>{t("Bản đồ kiến thức đang theo học")}</CardTitle>
              <CardDescription className="mt-1">
                {t("Truy cập nhanh Cây Tri Thức để nhận diện chủ đề cần ôn tập")}
              </CardDescription>
            </div>
            <Link
              href="/learn"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover"
            >
              {t("Kho học liệu")} <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent>
            {activeLearningSets.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 px-5 py-9 text-center">
                <Compass size={28} className="mx-auto text-slate-300" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                  {t("Chưa có bộ đề nào sẵn sàng")}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("Hãy tạo bộ đề đầu tiên từ tài liệu của bạn để mở khóa Cây Tri Thức.")}
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  className="mt-4"
                  leftIcon={<Plus size={15} />}
                  onClick={() => onTabChange("my-sets")}
                >
                  {t("Tạo bộ đề ngay")}
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeLearningSets.map((set) => (
                  <li
                    key={set.id}
                    className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {set.title}
                        </p>
                        {set.isOfficial && (
                          <Badge variant="sky" size="sm">
                            {t("Official")}
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {set.questionCount} {t("câu hỏi · Tác giả:")} {set.author.name}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href={`/learn/dashboard/${set.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 transition hover:border-orange-300 dark:hover:border-orange-800 hover:text-primary"
                      >
                        <Compass size={14} aria-hidden="true" />
                        {t("Bản đồ kiến thức")}
                      </Link>
                      <Link
                        href={`/learn/quiz/${set.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary-hover"
                      >
                        {t("Luyện tập")}
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const mySetsContent = (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t("Bộ đề do tôi tạo (")}{mySets.length})
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {t("Quản lý các bộ câu hỏi trắc nghiệm bạn đã khởi tạo hoặc nhân bản cá nhân.")}
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          isLoading={refreshingSets}
          leftIcon={<Plus size={16} />}
          onClick={() => setCreateModalOpen(true)}
        >
          {t("Tạo bộ đề mới")}
        </Button>
      </div>

      {mySets.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FolderKanban size={32} className="mx-auto text-slate-300" aria-hidden="true" />
            <p className="mt-3 text-base font-semibold text-slate-700 dark:text-slate-300">
              {t("Bạn chưa tạo bộ đề trắc nghiệm nào")}
            </p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
              {t("Dán nội dung bài giảng, giáo trình hoặc ghi chú (tối đa 15.000 ký tự) để AI tự động biên soạn bộ câu hỏi rèn phản xạ cho riêng bạn.")}
            </p>
            <Button
              variant="primary"
              size="md"
              className="mt-5"
              leftIcon={<Plus size={16} />}
              onClick={() => setCreateModalOpen(true)}
            >
              {t("Tạo bộ đề đầu tiên")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {mySets.map((set) => {
            const statusCfg = statusBadgeConfig(set.status);
            return (
              <li key={set.id}>
                <Card className="flex h-full flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={statusCfg.variant} dot>
                        {t(statusCfg.label)} · {statusCfg.codeLabel}
                      </Badge>
                      {set.isOfficial && <Badge variant="sky">{t("Official")}</Badge>}
                    </div>

                    <h3 className="mt-3 line-clamp-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                      {set.title}
                    </h3>

                    <p className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles size={13} aria-hidden="true" />
                        {set.questionCount} {t("câu hỏi")}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={13} aria-hidden="true" />
                        {new Date(set.createdAt).toLocaleDateString(locale)}
                      </span>
                    </p>
                  </div>

                  <div className="mt-5 flex items-center gap-2 border-t border-slate-100 dark:border-slate-800 pt-4">
                    <Link
                      href={`/learn/quiz/${set.id}`}
                      aria-disabled={set.status !== "READY"}
                      className={`inline-flex flex-1 items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                        set.status === "READY"
                          ? "bg-primary text-white hover:bg-primary-hover"
                          : "pointer-events-none bg-slate-100 dark:bg-slate-800 text-slate-400"
                      }`}
                    >
                      {t("Luyện tập")}
                    </Link>
                    <Link
                      href={`/learn/dashboard/${set.id}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 transition hover:border-orange-300 dark:hover:border-orange-800 hover:text-primary"
                    >
                      <Compass size={15} aria-hidden="true" />
                      {t("Bản đồ")}
                    </Link>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title={t("Tạo bộ đề trắc nghiệm mới từ tài liệu")}
        description={t("Dán nội dung tài liệu ôn tập của bạn để AI trích xuất chủ đề và sinh bộ câu hỏi.")}
        size="lg"
      >
        <CreateStudySetForm
          profile={profile}
          compact
          onCreated={() => {
            setCreateModalOpen(false);
            void refreshProfileAndSets();
          }}
        />
      </Modal>
    </div>
  );

  return (
    <Tabs
      variant="underline"
      activeTab={activeTab}
      onTabChange={(id) => onTabChange(id as ProfileTabId)}
      tabs={[
        {
          id: "overview",
          label: (
            <span className="inline-flex items-center gap-2">
              <LayoutDashboard size={16} aria-hidden="true" />
              <span>{t("Tổng quan & Tiến độ học")}</span>
            </span>
          ),
          content: overviewContent,
        },
        {
          id: "my-sets",
          label: (
            <span className="inline-flex items-center gap-2">
              <FolderKanban size={16} aria-hidden="true" />
              <span>{t("Bộ đề của tôi")}</span>
              <Badge variant="sky" size="sm">
                {mySets.length}
              </Badge>
            </span>
          ),
          content: mySetsContent,
        },
        {
          id: "edit",
          label: (
            <span className="inline-flex items-center gap-2">
              <PencilLine size={16} aria-hidden="true" />
              <span>{t("Chỉnh sửa thông tin")}</span>
            </span>
          ),
          content: (
            <EditProfileForm
              key={profile.updatedAt}
              profile={profile}
              onSaved={onProfileUpdated}
            />
          ),
        },
      ]}
    />
  );
}
