import { T } from "@/lib/i18n";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { CreateStudySetForm } from "@/components/features/learn/CreateStudySetForm";
import { StudentAuthorCardSkeleton } from "@/components/features/learn/StudentAuthorCard";
import { Card } from "@/components/ui/Card";
import { requireUser } from "@/lib/session-guard";
import { getStudentProfileWithStats } from "@/lib/study-service";

export const metadata: Metadata = {
  title: "Tạo bộ đề trắc nghiệm AI | Reflex Memory",
  description: "Khởi tạo bộ đề trắc nghiệm cá nhân hóa từ tài liệu học tập bằng AI.",
};

function CreateStudySetSkeleton() {
  return (
    <div
      role="status"
      aria-label="Đang tải không gian tạo bộ đề"
      className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]"
    >
      <Card className="p-6">
        <div className="h-6 w-64 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="mt-6 h-56 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
        <div className="mt-6 h-36 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
        <div className="mt-6 h-12 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      </Card>

      <div className="space-y-5">
        <StudentAuthorCardSkeleton />
        <Card className="h-44 animate-pulse bg-slate-100/70 dark:bg-slate-800/70" />
      </div>
    </div>
  );
}

async function CreateStudySetContent() {
  const user = await requireUser();
  const profile = await getStudentProfileWithStats(user.id);
  return <CreateStudySetForm profile={profile} />;
}

export default function CreateStudySetPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/learn"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 transition hover:text-primary"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <T message={"Quay lại không gian học tập"} />
          </Link>
          <div className="mt-3">
            <span className="eyebrow">
              <Sparkles size={14} aria-hidden="true" /> <T message={"PHÒNG SOẠN ĐỀ AI CÁ NHÂN HÓA"} />
            </span>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              <T message={"Tạo bộ đề trắc nghiệm mới"} />
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              <T message={"Biến tài liệu, bài giảng hoặc ghi chú thành bộ câu hỏi luyện phản xạ mang dấu ấn tác giả của riêng bạn."} />
            </p>
          </div>
        </div>
      </div>

      <Suspense fallback={<CreateStudySetSkeleton />}>
        <CreateStudySetContent />
      </Suspense>
    </div>
  );
}
