"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Clock, Loader2, Sparkles } from "lucide-react";
import { requestJson, toErrorMessage } from "@/lib/api-client";
import type { StudySetSummary } from "@/types/student";

export function StudySetList({
  refreshKey,
  isOfficialFilter,
}: {
  refreshKey: number;
  isOfficialFilter: boolean;
}) {
  const [sets, setSets] = useState<StudySetSummary[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setSets(null);
    setError("");
    requestJson<{ sets: StudySetSummary[] }>("/api/study-sets?page=1&limit=50", { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        const filtered = isOfficialFilter ? data.sets.filter((set) => set.isOfficial) : data.sets;
        setSets(filtered);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(toErrorMessage(err, "Không thể tải danh sách bộ đề."));
      });
    return () => controller.abort();
  }, [refreshKey, isOfficialFilter]);

  if (error) {
    return (
      <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!sets) {
    return (
      <div role="status" className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-6 text-sm text-slate-500">
        <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Đang tải bộ đề…
      </div>
    );
  }

  if (sets.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
        <BookOpen size={28} className="mx-auto text-slate-300" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-slate-600">
          {isOfficialFilter ? "Kho bộ đề chuẩn đang trống." : "Bạn chưa có bộ đề nào."}
        </p>
        <p className="mt-1 text-sm text-slate-500">
          {isOfficialFilter
            ? "Quản trị viên chưa ghim bộ đề Official. Hãy tự tạo bộ đề từ tài liệu của bạn."
            : "Chuyển sang tab “Tự tạo từ tài liệu” để tạo bộ đề đầu tiên."}
        </p>
      </div>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {sets.map((set) => (
        <li key={set.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {set.isOfficial && (
                <span className="rounded-lg bg-violet-100 px-2 py-1 text-xs font-semibold text-violet-700">Official</span>
              )}
              <span
                className={`rounded-lg px-2 py-1 text-xs font-semibold ${
                  set.status === "READY"
                    ? "bg-emerald-100 text-emerald-700"
                    : set.status === "PENDING"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-red-100 text-red-700"
                }`}
              >
                {set.status === "READY" ? "Sẵn sàng" : set.status === "PENDING" ? "Đang tạo" : "Lỗi"}
              </span>
            </div>
            <h3 className="mt-3 line-clamp-2 text-base font-semibold text-slate-800">{set.title}</h3>
            <p className="mt-2 flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Sparkles size={13} aria-hidden="true" /> {set.questionCount} câu hỏi
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock size={13} aria-hidden="true" />
                {new Date(set.createdAt).toLocaleDateString("vi-VN")}
              </span>
            </p>
          </div>
          <div className="mt-4 flex gap-2">
            <Link
              href={`/learn/quiz/${set.id}`}
              aria-disabled={set.status !== "READY"}
              className={`inline-flex flex-1 items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                set.status === "READY"
                  ? "bg-violet-600 text-white hover:bg-violet-700"
                  : "pointer-events-none bg-slate-100 text-slate-400"
              }`}
            >
              Luyện tập
            </Link>
            <Link
              href={`/learn/dashboard/${set.id}`}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:border-violet-300 hover:text-violet-700"
            >
              Thống kê
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
