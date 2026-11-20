"use client";

import { useLanguage } from "@/lib/i18n";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Clock, GraduationCap, Loader2, Sparkles } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { requestJson, toErrorMessage } from "@/lib/api-client";
import type { StudySetsResponse, StudySetSummary } from "@/types/student";

export function StudySetList({
  refreshKey,
  isOfficialFilter,
  initial,
}: {
  refreshKey: number;
  isOfficialFilter: boolean;
  initial?: StudySetsResponse;
}) {
  const { t, locale } = useLanguage();
  const [page, setPage] = useState(1);
  const requestKey = `${page}:${refreshKey}:${String(isOfficialFilter)}`;
  const [fetchState, setFetchState] = useState<{
    key: string;
    sets: StudySetSummary[] | null;
    total: number;
    error: string;
  }>({ key: "", sets: null, total: 0, error: "" });
  const firstPage = page === 1 && refreshKey === 0 ? initial : undefined;

  useEffect(() => {
    if (firstPage) return;
    const controller = new AbortController();
    requestJson<StudySetsResponse>(`/api/study-sets?page=${page}&limit=50&officialOnly=${isOfficialFilter}`, {
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return;
        setFetchState({ key: requestKey, sets: data.sets, total: data.total, error: "" });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setFetchState({
          key: requestKey,
          sets: null,
          total: 0,
          error: toErrorMessage(err, "Không thể tải danh sách bộ đề."),
        });
      });
    return () => controller.abort();
  }, [requestKey, isOfficialFilter, firstPage, page]);

  const sets = firstPage?.sets ?? (fetchState.key === requestKey ? fetchState.sets : null);
  const total = firstPage?.total ?? fetchState.total;
  const error = fetchState.key === requestKey ? fetchState.error : "";

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 px-5 py-4 text-sm text-red-700 dark:text-red-300"
      >
        {t(error)}
      </div>
    );
  }

  if (!sets) {
    return (
      <div
        role="status"
        className="flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-6 text-sm text-slate-500 dark:text-slate-400"
      >
        <Loader2 size={16} className="animate-spin" aria-hidden="true" /> {t("Đang tải bộ đề…")}
      </div>
    );
  }

  if (sets.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-10 text-center">
        <BookOpen size={28} className="mx-auto text-slate-300" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
          {isOfficialFilter ? t("Kho bộ đề chuẩn đang trống.") : t("Bạn chưa có bộ đề nào.")}
        </p>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isOfficialFilter
            ? t("Quản trị viên chưa ghim bộ đề Official. Hãy tự tạo bộ đề từ tài liệu của bạn.")
            : t("Chuyển sang tab “Tự tạo từ tài liệu” hoặc bấm “Tạo bộ đề mới” để tạo bộ đề đầu tiên.")}
        </p>
      </div>
    );
  }

  return (
    <>
    <ul className="grid min-w-0 w-full grid-cols-1 gap-3.5 sm:grid-cols-2">
      {sets.map((set) => (
        <li
          key={set.id}
          className="flex min-w-0 flex-col justify-between rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-4 shadow-2xs transition hover:border-orange-200 dark:hover:border-orange-800"
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {set.isOfficial && <Badge variant="sky">{t("Official")}</Badge>}
              <Badge
                variant={
                  set.status === "READY"
                    ? "emerald"
                    : set.status === "PENDING"
                      ? "amber"
                      : "red"
                }
                dot
              >
                {set.status === "READY"
                  ? t("Sẵn sàng")
                  : set.status === "PENDING"
                    ? t("Đang tạo")
                    : t("Lỗi")}
              </Badge>
            </div>

            <h3 className="mt-3 line-clamp-2 wrap-anywhere text-base font-semibold text-slate-900 dark:text-slate-100">
              {set.title}
            </h3>

            {/* Author Mini Badge */}
            {set.author && (
              <div className="mt-3 inline-flex max-w-full items-center gap-2 rounded-full border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/90 dark:bg-slate-800/90 py-1 pl-1 pr-3 text-xs">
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
                    <span className="max-w-[140px] truncate">{set.author.school}</span>
                  </span>
                )}
              </div>
            )}

            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Sparkles size={13} aria-hidden="true" /> {set.questionCount} {t("câu hỏi")}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock size={13} aria-hidden="true" />
                {new Date(set.createdAt).toLocaleDateString(locale)}
              </span>
            </p>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
            <Link
              href={`/learn/quiz/${set.id}`}
              aria-disabled={set.status !== "READY"}
              className={`inline-flex flex-1 items-center justify-center rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                set.status === "READY"
                  ? "bg-orange-600 text-white hover:bg-orange-700"
                  : "pointer-events-none bg-slate-100 dark:bg-slate-800 text-slate-400"
              }`}
            >
              {t("Luyện tập")}
            </Link>
            <Link
              href={`/learn/dashboard/${set.id}`}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 transition hover:border-orange-300 dark:hover:border-orange-800 hover:text-orange-700 dark:hover:text-orange-300"
            >
              {t("Thống kê")}
            </Link>
          </div>
        </li>
      ))}
    </ul>
    {total > 50 && <div className="mt-4 flex items-center justify-center gap-4 text-sm"><button disabled={page === 1} onClick={() => setPage(page - 1)}>{t("Trước")}</button><span>{page} / {Math.ceil(total / 50)}</span><button disabled={page * 50 >= total} onClick={() => setPage(page + 1)}>{t("Tiếp")}</button></div>}
    </>
  );
}
