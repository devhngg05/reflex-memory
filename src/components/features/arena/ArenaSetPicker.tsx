"use client";

import { useLanguage } from "@/lib/i18n";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Clock, GraduationCap, Loader2, Play, Sparkles, Zap } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { requestJson, toErrorMessage } from "@/lib/api-client";
import type { StudySetSummary } from "@/types/student";

export function ArenaSetPicker() {
  const { t, locale } = useLanguage();
  const router = useRouter();
  const [sets, setSets] = useState<StudySetSummary[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    requestJson<{ sets: StudySetSummary[] }>("/api/study-sets?page=1&limit=50&officialOnly=true", {
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return;
        setSets(data.sets.filter((set) => set.isOfficial && set.status === "READY"));
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(toErrorMessage(err, "Không thể tải danh sách bộ đề."));
      });
    return () => controller.abort();
  }, []);

  if (error) {
    return <Alert tone="error" message={error} />;
  }

  if (!sets) {
    return (
      <Card role="status" className="flex items-center justify-center gap-2.5 px-5 py-10 text-sm text-slate-500 dark:text-slate-400">
        <Loader2 size={18} className="animate-spin text-primary" aria-hidden="true" />
        {t("Đang tải bộ đề đấu trường…")}
      </Card>
    );
  }

  if (!sets.length) {
    return (
      <Card className="border-dashed px-6 py-12 text-center">
        <BookOpen size={32} className="mx-auto text-slate-300" aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
          {t("Chưa có bộ đề Official nào sẵn sàng cho Đấu trường")}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {t("Quản trị viên chưa ghim bộ đề chuẩn Official. Bạn có thể tự luyện bộ đề cá nhân tại Kho học liệu.")}
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <span className="eyebrow">
          <Zap size={14} fill="currentColor" aria-hidden="true" /> {t("THỬ THÁCH TỐC ĐỘ 60 GIÂY")}
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {t("Chọn bộ đề cho Đấu trường 60s")}
        </h1>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          {t("Trả lời chính xác dưới 8 giây để nhận điểm phản xạ tối đa và kích hoạt chuỗi Combo liên hoàn.")}
        </p>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2">
        {sets.map((set) => (
          <li key={set.id} className="min-w-0">
            <Card className="flex h-full flex-col justify-between p-5 transition hover:border-orange-300 dark:hover:border-orange-800 hover:shadow-sm">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="sky">{t("Official")}</Badge>
                  <Badge variant="emerald" dot>
                    {t("Sẵn sàng")}
                  </Badge>
                </div>

                <h2 className="mt-3 line-clamp-2 [overflow-wrap:anywhere] text-base font-bold text-slate-900 dark:text-slate-100">
                  {set.title}
                </h2>

                {set.author && (
                  <div className="mt-3 inline-flex max-w-full items-center gap-2 rounded-full border border-slate-200/80 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-800 py-1 pl-1 pr-3 text-xs">
                    <Avatar
                      image={set.author.image}
                      name={set.author.name}
                      size="sm"
                      className="[&>div]:size-5 [&>div]:text-[10px]"
                    />
                    <span className="truncate font-semibold text-slate-700 dark:text-slate-300">
                      {set.author.name}
                    </span>
                    {set.author.school && (
                      <span className="hidden items-center gap-1 truncate text-slate-500 dark:text-slate-400 sm:inline-flex">
                        <span aria-hidden="true">·</span>
                        <GraduationCap size={12} className="shrink-0" aria-hidden="true" />
                        <span className="max-w-[120px] truncate">{set.author.school}</span>
                      </span>
                    )}
                  </div>
                )}

                <p className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles size={13} aria-hidden="true" /> {set.questionCount} {t("câu hỏi")}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={13} aria-hidden="true" />
                    {new Date(set.createdAt).toLocaleDateString(locale)}
                  </span>
                </p>
              </div>

              <div className="mt-4 border-t border-slate-100 dark:border-slate-800 pt-4">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  fullWidth
                  leftIcon={<Play size={15} fill="currentColor" />}
                  onClick={() => router.push(`/learn/arena/${set.id}`)}
                >
                  {t("Bắt đầu Đấu trường")}
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
