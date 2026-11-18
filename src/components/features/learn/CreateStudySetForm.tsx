"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { requestJson, toErrorMessage, ApiClientError } from "@/lib/api-client";
import { Alert } from "@/components/ui/Alert";
import type { CreateStudySetResponse, DurationDays } from "@/types/student";

export function CreateStudySetForm({ onCreated }: { onCreated: () => void }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [duration, setDuration] = useState<DurationDays>(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const charCount = sourceText.length;
  const charLimit = 15000;
  const estimatedQuestions = Math.min(50, Math.max(10, Math.ceil(charCount / 150)));

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await requestJson<CreateStudySetResponse>("/api/study-sets", {
        method: "POST",
        body: { title, sourceText, durationDays: duration },
      });
      onCreated();
      router.push(`/learn/quiz/${result.setId}`);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "GENERATION_IN_PROGRESS") {
        setError("Tài liệu này đang được xử lý. Vui lòng thử lại sau 5 phút.");
      } else {
        setError(toErrorMessage(err, "Không thể tạo bộ đề. Vui lòng thử lại."));
      }
      setLoading(false);
    }
  };

  const isValid = title.trim().length > 0 && charCount >= 30 && charCount <= charLimit;

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6">
      {error && <Alert tone="error" message={error} onDismiss={() => setError("")} />}

      <div>
        <label htmlFor="title" className="form-label">
          Tiêu đề bộ đề
        </label>
        <input
          type="text"
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          placeholder="Ví dụ: Sinh học 10 - Chương 1"
          disabled={loading}
          className="form-input"
        />
        <p className="mt-1 text-xs text-slate-500">{title.length} / 200 ký tự</p>
      </div>

      <div>
        <label htmlFor="sourceText" className="form-label">
          Dán văn bản để AI tạo câu hỏi (tối đa {charLimit.toLocaleString("vi-VN")} ký tự)
        </label>
        <textarea
          id="sourceText"
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value)}
          maxLength={charLimit}
          placeholder="Dán nội dung tài liệu, sách, bài viết... mà bạn muốn tạo câu hỏi từ đó."
          disabled={loading}
          rows={6}
          className="form-input resize-none"
        />
        <p className="mt-1 flex items-center justify-between text-xs text-slate-500">
          <span>
            {charCount} / {charLimit} ký tự
            {charCount < 30 && ` (tối thiểu 30 ký tự)`}
          </span>
          {charCount > 0 && <span className="font-medium">Dự kiến {estimatedQuestions}–{Math.min(50, estimatedQuestions + 10)} câu hỏi</span>}
        </p>
      </div>

      <div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-slate-700">Lộ trình ôn tập</legend>
          <div className="flex gap-4">
            {([7, 30, 60] as const).map((days) => (
              <label key={days} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="duration"
                  value={days}
                  checked={duration === days}
                  onChange={() => setDuration(days)}
                  disabled={loading}
                  className="h-4 w-4 accent-violet-600"
                />
                <span className="text-sm text-slate-600">{days} ngày</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <button
        type="submit"
        disabled={!isValid || loading}
        className="button-primary w-full disabled:pointer-events-none disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Đang tạo bộ đề…
          </>
        ) : (
          "Tạo Bộ Đề"
        )}
      </button>
    </form>
  );
}
