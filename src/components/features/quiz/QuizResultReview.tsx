"use client";

import { useMemo } from "react";
import { Flag, Lightbulb } from "lucide-react";
import { Mascot } from "@/components/Mascot";
import type { QuizResultItem, QuizSessionResponse, QuizSubmitResponse } from "@/types/student";

const LETTERS = ["A", "B", "C", "D"] as const;
const FAST_REFLEX_MS = 8_000;

const ratingLabels: Record<QuizResultItem["rating"], { label: string; className: string }> = {
  MASTERED: { label: "Phản xạ xuất sắc", className: "bg-emerald-100 text-emerald-700" },
  GOOD: { label: "Tốt", className: "bg-amber-100 text-amber-700" },
  SLOW_REFLEX: { label: "Chậm", className: "bg-orange-100 text-orange-700" },
  GUESSED: { label: "Đoán mò", className: "bg-red-100 text-red-700" },
  WEAK: { label: "Chưa nắm", className: "bg-red-100 text-red-700" },
};

interface QuizResultReviewProps {
  session: QuizSessionResponse;
  result: QuizSubmitResponse;
  level: number;
  onReport: (questionId: string) => void;
  onFinish: () => void;
}

/** Màn hình sau khi nộp bài: điểm phản xạ, giải thích chi tiết và nút báo lỗi từng câu. */
export function QuizResultReview({ session, result, level, onReport, onFinish }: QuizResultReviewProps) {
  const questionById = useMemo(() => new Map(session.questions.map((item) => [item.id, item])), [session.questions]);
  const fastHits = result.results.filter((item) => item.isCorrect && item.responseTimeMs < FAST_REFLEX_MS).length;
  const correctCount = result.results.filter((item) => item.isCorrect).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Mascot level={level} mood="celebrate" size={96} />
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Hoàn tất bài luyện!</h1>
            <p className="mt-1 text-sm text-slate-500">
              {correctCount}/{result.results.length} câu đúng · {result.xpEarned} XP · Streak {result.streakCount} ngày
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Combo cao nhất ×{result.maxCombo} · {fastHits} câu đúng dưới 8 giây · Điểm phản xạ {result.score}
            </p>
          </div>
        </div>
        <button type="button" onClick={onFinish} className="button-primary">
          Xem Dashboard Chòm Sao
        </button>
      </div>

      <ol className="space-y-4">
        {result.results.map((item, i) => {
          const source = questionById.get(item.questionId);
          const rating = ratingLabels[item.rating];
          return (
            <li key={item.questionId} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="font-semibold text-slate-900">
                  Câu {i + 1}. {source?.questionText ?? "—"}
                </p>
                <span
                  className={`shrink-0 rounded-lg px-2 py-1 text-xs font-semibold ${
                    item.isCorrect ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                  }`}
                >
                  {item.isCorrect ? "Đúng" : "Sai"} · {(item.responseTimeMs / 1000).toFixed(1)}s
                </span>
              </div>

              <ul className="mt-3 space-y-1.5 text-sm">
                {source?.options.map((option, optionIndex) => {
                  const isCorrectOption = optionIndex === item.correctIndex;
                  return (
                    <li
                      key={optionIndex}
                      className={`rounded-lg px-3 py-2 ${isCorrectOption ? "bg-emerald-50 font-medium text-emerald-800" : "text-slate-600"}`}
                    >
                      <span className="mr-2 font-semibold">{LETTERS[optionIndex]}.</span>
                      {option}
                      {isCorrectOption && <span className="ml-2 text-xs font-semibold">← đáp án đúng</span>}
                    </li>
                  );
                })}
              </ul>

              <div className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <p className="flex items-center gap-2 font-semibold text-slate-800">
                  <Lightbulb size={15} className="text-amber-500" aria-hidden="true" /> Giải thích chi tiết
                </p>
                <p className="mt-1.5 leading-relaxed">
                  {item.explanation ?? "AI chưa tạo giải thích cho câu hỏi này. Bạn có thể báo lỗi để quản trị viên bổ sung."}
                </p>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className={`rounded-lg px-2 py-1 font-semibold ${rating.className}`}>{rating.label}</span>
                <span className="rounded-lg bg-slate-100 px-2 py-1 font-semibold text-slate-600">Điểm phản xạ {item.reflexScore}</span>
                <span className="rounded-lg bg-slate-100 px-2 py-1 font-semibold text-slate-600">+{item.xpEarned} XP</span>
                <span className="rounded-lg bg-slate-100 px-2 py-1 font-semibold text-slate-600">Combo ×{item.comboMultiplier}</span>
                <button
                  type="button"
                  onClick={() => onReport(item.questionId)}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-600 transition hover:border-violet-300 hover:text-violet-700"
                >
                  <Flag size={13} aria-hidden="true" /> Báo lỗi câu hỏi này
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
