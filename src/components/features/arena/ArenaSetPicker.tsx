"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Clock, Loader2, Sparkles, Zap } from "lucide-react";
import { requestJson, toErrorMessage } from "@/lib/api-client";
import { Alert } from "@/components/ui/Alert";
import type { StudySetSummary } from "@/types/student";

export function ArenaSetPicker() {
  const router = useRouter();
  const [sets, setSets] = useState<StudySetSummary[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    requestJson<{ sets: StudySetSummary[] }>("/api/study-sets?page=1&limit=50", { signal: controller.signal })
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
      <div role="status" className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-8 text-sm text-slate-500">
        <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Đang tải bộ đề…
      </div>
    );
  }

  if (!sets.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
        <BookOpen size={32} className="mx-auto text-slate-300" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-slate-600">Không có bộ đề chính thức nào sẵn sàng.</p>
        <p className="mt-1 text-sm text-slate-500">Quản trị viên chưa ghim bộ đề Official. Hãy quay lại hoặc thử sau.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold text-slate-900">
          <Zap size={24} className="text-amber-500" aria-hidden="true" /> Chọn bộ đề cho Đấu trường 60 giây
        </h2>
        <p className="mt-2 text-sm text-slate-500">Trả lời càng nhanh càng tốt, combo sẽ tăng lên! Hãy chọn 1 bộ đề chính thức để bắt đầu.</p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {sets.map((set) => (
          <li key={set.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-violet-300 hover:shadow-md">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="rounded-lg bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700">Official</span>
                <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">Sẵn sàng</span>
              </div>
              <h3 className="line-clamp-2 text-base font-semibold text-slate-800">{set.title}</h3>
              <p className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Sparkles size={12} aria-hidden="true" /> {set.questionCount} câu
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} aria-hidden="true" />
                  {new Date(set.createdAt).toLocaleDateString("vi-VN")}
                </span>
              </p>
            </div>
            <button
              onClick={() => router.push(`/learn/arena/${set.id}`)}
              className="mt-3 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-700"
            >
              Bắt đầu Đấu trường
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
