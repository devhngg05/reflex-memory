"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";
import { requestJson, toErrorMessage } from "@/lib/api-client";
import type { ReportResponse } from "@/types/student";

interface ReportQuestionModalProps {
  questionId: string;
  onClose: () => void;
  onReported: (message: string) => void;
}

export function ReportQuestionModal({ questionId, onClose, onReported }: ReportQuestionModalProps) {
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Focus the textarea so keyboard answer shortcuts never steal the first keystroke.
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  // Trap Escape to close while the modal is open.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const trimmed = reason.trim();
  const isValid = trimmed.length >= 5 && trimmed.length <= 2000;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid || pending) return;
    setPending(true);
    setError("");
    try {
      await requestJson<ReportResponse>("/api/reports", {
        method: "POST",
        body: { questionId, reason: trimmed },
      });
      onReported("Cảm ơn bạn! Báo lỗi đã được gửi tới quản trị viên.");
    } catch (err) {
      setError(toErrorMessage(err, "Không thể gửi báo lỗi. Vui lòng thử lại."));
      setPending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="presentation" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="report-title" className="text-lg font-semibold text-slate-900">Báo lỗi câu hỏi này</h2>
          <button onClick={onClose} aria-label="Đóng" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2 text-sm text-slate-500">
          Mô tả lỗi bạn gặp (sai đáp án, đề mơ hồ, lỗi chính tả…). Quản trị viên sẽ xem xét và cập nhật câu hỏi.
        </p>

        <form onSubmit={submit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="report-reason" className="form-label">Nội dung báo lỗi</label>
            <textarea
              id="report-reason"
              ref={textareaRef}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={2000}
              rows={4}
              disabled={pending}
              placeholder="Ví dụ: Đáp án B đúng nhưng hệ thống chấm A là đúng."
              className="form-input resize-none"
            />
            <p className="mt-1 text-xs text-slate-500">{trimmed.length} / 2000 ký tự (tối thiểu 5)</p>
          </div>

          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} disabled={pending} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-violet-700 disabled:opacity-60">
              Hủy
            </button>
            <button type="submit" disabled={!isValid || pending} className="button-primary disabled:pointer-events-none disabled:opacity-60">
              {pending ? (<><Loader2 size={16} className="animate-spin" aria-hidden="true" /> Đang gửi…</>) : "Gửi báo lỗi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
