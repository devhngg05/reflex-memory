"use client";

import { useLanguage } from "@/lib/i18n";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Compass,
  Flag,
  Flame,
  Lightbulb,
  XCircle,
  Zap,
} from "lucide-react";
import { Mascot } from "@/components/Mascot";
import { Badge } from "@/components/ui/Badge";
import type { BadgeVariant } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import type {
  QuizResultItem,
  QuizSessionResponse,
  QuizSubmitResponse,
} from "@/types/student";

const LETTERS = ["A", "B", "C", "D"] as const;
const FAST_REFLEX_MS = 8_000;

const ratingConfigs: Record<
  QuizResultItem["rating"],
  { label: string; variant: BadgeVariant }
> = {
  MASTERED: { label: "Phản xạ xuất sắc", variant: "emerald" },
  GOOD: { label: "Phản xạ tốt", variant: "amber" },
  SLOW_REFLEX: { label: "Phản xạ chậm", variant: "orange" },
  GUESSED: { label: "Đoán vội", variant: "red" },
  WEAK: { label: "Chưa nắm vững", variant: "red" },
};

interface QuizResultReviewProps {
  session: QuizSessionResponse;
  result: QuizSubmitResponse;
  level: number;
  onReport: (questionId: string) => void;
  onFinish: () => void;
}

/** Màn hình sau khi nộp bài: điểm phản xạ, giải thích chi tiết và nút báo lỗi từng câu. */
export function QuizResultReview({
  session,
  result,
  level,
  onReport,
  onFinish,
}: QuizResultReviewProps) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState(0);
  const reviewed = result.results[selected];
  const questionById = useMemo(
    () => new Map(session.questions.map((item) => [item.id, item])),
    [session.questions],
  );
  const fastHits = result.results.filter(
    (item) => item.isCorrect && item.responseTimeMs < FAST_REFLEX_MS,
  ).length;
  const correctCount = result.results.filter((item) => item.isCorrect).length;

  return (
    <div className="min-w-0 space-y-6 [overflow-wrap:anywhere]">
      {/* Celebration Summary Card */}
      <Card className="p-4 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <Mascot streak={result.streakCount} level={level} mood={reviewed?.isCorrect ? reviewed.responseTimeMs < FAST_REFLEX_MS ? "excited" : "happy" : "sad"} size={92} />

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">
                  {t("Hoàn tất bài luyện!")}
                </h1>
                <Badge
                  variant="sky"
                  icon={<Zap size={12} fill="currentColor" />}
                >
                  +{result.xpEarned} XP
                </Badge>
                <Badge
                  variant="orange"
                  icon={<Flame size={12} fill="currentColor" />}
                >
                  {t("Streak")} {result.streakCount} {t("ngày")}
                </Badge>
              </div>

              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {t("Trả lời đúng")}{" "}
                <strong className="font-bold text-slate-900 dark:text-slate-100">
                  {correctCount}/{result.results.length}
                </strong>{" "}
                {t("câu · Tổng điểm phản xạ")}{" "}
                <strong className="font-bold text-primary">{result.score}</strong>
              </p>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t("Combo cao nhất ×")}{result.maxCombo} · {fastHits} {t("câu phản xạ nhanh dưới 8 giây")}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="primary"
            size="lg"
            leftIcon={<Compass size={17} />}
            className="max-w-full whitespace-normal"
            onClick={onFinish}
          >
            {t("Xem Dashboard Chòm Sao")}
          </Button>
        </div>
      </Card>

      <nav aria-label={t("Câu hỏi")} className="grid grid-cols-6 gap-2 sm:grid-cols-9 md:grid-cols-10">
        {result.results.map((item, i) => <a key={item.questionId} href={"#review-" + item.questionId} onClick={() => setSelected(i)}
          aria-label={t("Câu {0}{1}", i + 1, " · " + t(item.isCorrect ? "Đúng" : "Sai"))}
          aria-current={i === selected ? "true" : undefined}
          className={cn("rounded-lg py-2 text-center text-sm font-bold aria-[current=true]:ring-2 aria-[current=true]:ring-primary",
            item.isCorrect ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300")}>
          {i + 1} {item.isCorrect ? "✓" : "×"}
        </a>)}
      </nav>
      <ol className="space-y-4">
        {result.results.map((item, i) => {
          const source = questionById.get(item.questionId);
          const rating = ratingConfigs[item.rating];
          return (
            <li key={item.questionId} id={"review-" + item.questionId} className="scroll-mt-20">
              <Card className="p-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <p className="min-w-0 flex-1 text-sm font-semibold leading-relaxed text-slate-900 dark:text-slate-100 sm:text-base">
                    <span className="mr-1.5 text-primary">{t("Câu")} {i + 1}.</span>
                    {source?.questionText ?? "—"}
                  </p>

                  <Badge
                    variant={item.isCorrect ? "emerald" : "red"}
                    size="md"
                    icon={
                      item.isCorrect ? (
                        <CheckCircle2 size={13} />
                      ) : (
                        <XCircle size={13} />
                      )
                    }
                  >
                    {item.isCorrect ? t("Đúng") : t("Sai")} ·{" "}
                    {(item.responseTimeMs / 1000).toFixed(1)}s
                  </Badge>
                </div>

                <ul className="mt-4 space-y-2 text-sm">
                  {source?.options.map((option, optionIndex) => {
                    const isCorrectOption = optionIndex === item.correctIndex;
                    return (
                      <li
                        key={optionIndex}
                        className={cn(
                          "flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5",
                          isCorrectOption
                            ? "border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/80 font-medium text-emerald-900 dark:text-emerald-300"
                            : "border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-md text-xs font-bold",
                            isCorrectOption
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400",
                          )}
                        >
                          {LETTERS[optionIndex]}
                        </span>
                        <span className="min-w-0 flex-1">{option}</span>
                        {isCorrectOption && (
                          <Badge variant="emerald" size="sm">
                            {t("Đáp án đúng")}
                          </Badge>
                        )}
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-4 rounded-xl border border-slate-200/70 dark:border-slate-800/70 bg-slate-50/80 dark:bg-slate-800/80 px-4 py-3.5 text-sm text-slate-700 dark:text-slate-300">
                  <p className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
                    <Lightbulb
                      size={15}
                      className="text-amber-500 dark:text-amber-300"
                      aria-hidden="true"
                    />
                    {t("Giải thích chi tiết")}
                  </p>
                  <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.explanation ??
                      t("AI chưa tạo giải thích cho câu hỏi này. Bạn có thể báo lỗi để quản trị viên bổ sung.")}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 dark:border-slate-800 pt-3.5">
                  <Badge variant={rating.variant}>{t(rating.label)}</Badge>
                  <Badge variant="slate">{t("Điểm phản xạ")} {item.reflexScore}</Badge>
                  <Badge variant="sky">+{item.xpEarned} XP</Badge>
                  <Badge variant="slate">Combo ×{item.comboMultiplier}</Badge>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="ml-auto"
                    leftIcon={<Flag size={13} />}
                    onClick={() => onReport(item.questionId)}
                  >
                    {t("Báo lỗi câu hỏi này")}
                  </Button>
                </div>
              </Card>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
