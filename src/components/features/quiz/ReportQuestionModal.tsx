"use client";

import { useLanguage } from "@/lib/i18n";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { requestJson, toErrorMessage } from "@/lib/api-client";
import type { ReportResponse } from "@/types/student";

export interface ReportQuestionModalProps {
  questionId: string;
  onClose: () => void;
  onReported: (message: string) => void;
}

export function ReportQuestionModal({
  questionId,
  onClose,
  onReported,
}: ReportQuestionModalProps) {
  const { t } = useLanguage();
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const trimmed = reason.trim();
  const isValid = trimmed.length >= 5 && trimmed.length <= 2000;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid || pending) return;
    setPending(true);
    setError("");
    try {
      await requestJson<ReportResponse>("/api/reports", {
        method: "POST",
        body: { questionId, reason: trimmed },
      });
      onReported(t("Cảm ơn bạn! Báo lỗi đã được gửi tới quản trị viên."));
    } catch (err) {
      setError(toErrorMessage(err, t("Không thể gửi báo lỗi. Vui lòng thử lại.")));
      setPending(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => {
        if (!pending) onClose();
      }}
      title={t("Báo lỗi câu hỏi này")}
      description={t("Mô tả lỗi bạn gặp (sai đáp án, đề mơ hồ, lỗi chính tả…). Quản trị viên sẽ xem xét và cập nhật câu hỏi.")}
      initialFocusRef={textareaRef}
      closeOnBackdrop={!pending}
      closeOnEscape={!pending}
      size="md"
    >
      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
        {error && (
          <Alert tone="error" message={error} onDismiss={() => setError("")} />
        )}

        <Textarea
          id="report-reason"
          ref={textareaRef}
          label={t("Nội dung báo lỗi")}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={2000}
          rows={4}
          disabled={pending}
          placeholder={t("Ví dụ: Đáp án B đúng theo tài liệu nhưng hệ thống chấm A là đúng.")}
          helperText={t("{0} / 2000 ký tự (tối thiểu 5 ký tự)", trimmed.length)}
          className="resize-none"
        />

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={onClose}
          >
            {t("Hủy")}
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!isValid}
            isLoading={pending}
          >
            {pending ? t("Đang gửi…") : t("Gửi báo lỗi")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
