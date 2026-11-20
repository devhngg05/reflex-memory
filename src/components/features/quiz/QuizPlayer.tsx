"use client";

import { celebrate } from "@/components/ui/CelebrationOverlay";
import { useLanguage } from "@/lib/i18n";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Flag,
  GraduationCap,
  Loader2,
  Send,
  Timer,
  Zap,
} from "lucide-react";
import { AnimatedCounter } from "@/components/ui/MotionPrimitives";
import { Mascot } from "@/components/Mascot";
import type { Mood } from "@/components/Mascot";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { requestJson, toErrorMessage } from "@/lib/api-client";
import { initAudioContext, playSound } from "@/lib/sound-fx";
import { shouldPlayTickSound } from "@/lib/quiz-timer";
import { getComboMilestone } from "@/lib/combo";
import {
  ComboBadge,
  CountdownRing,
  QuestionTimer,
  toneForElapsed,
  useElapsed,
} from "@/components/features/quiz/QuizHud";
import { ReportQuestionModal } from "@/components/features/quiz/ReportQuestionModal";
import { QuizResultReview } from "@/components/features/quiz/QuizResultReview";
import { cn } from "@/lib/utils";
import type {
  QuizAnswer,
  QuizSessionResponse,
  QuizSubmitResponse,
} from "@/types/student";

interface QuizPlayerProps {
  nodeId?: string;
  setId: string;
  mode: "daily" | "arena";
}

type PendingAnswer = { selectedIndex: number; responseTimeMs: number };

/** Thứ tự chữ cái của 4 lựa chọn; phím 1–4 và A–D cùng ánh xạ 0–3. */
const LETTERS = ["A", "B", "C", "D"] as const;
const KEY_HINTS = ["1 / A", "2 / B", "3 / C", "4 / D"] as const;
const FAST_REFLEX_MS = 8_000;

function choiceFromKey(key: string): number | null {
  if (key.length !== 1) return null;
  const upper = key.toUpperCase();
  const numeric = upper.charCodeAt(0) - 49;
  if (numeric >= 0 && numeric <= 3) return numeric;
  const letter = LETTERS.indexOf(upper as (typeof LETTERS)[number]);
  return letter >= 0 ? letter : null;
}

/** Biểu cảm linh vật theo độ trễ phản xạ: xanh < 8s, vàng 8–12s, cam > 12s. */
function moodForSpeed(elapsedMs: number): Mood {
  const tone = toneForElapsed(elapsedMs);
  if (tone === "green") return "excited";
  if (tone === "yellow") return "thinking";
  return "thinking";
}

function burst() {
  void confetti({ particleCount: 90, spread: 70, origin: { y: 0.7 } });
}

/** Các câu đã trả lời liên tiếp từ câu 1 — server yêu cầu đúng thứ tự snapshot. */
function orderedAnswers(
  questions: QuizSessionResponse["questions"],
  answers: Record<string, PendingAnswer>,
): QuizAnswer[] {
  const payload: QuizAnswer[] = [];
  for (const item of questions) {
    const answer = answers[item.id];
    if (!answer) break;
    payload.push({
      questionId: item.id,
      selectedIndex: answer.selectedIndex,
      responseTimeMs: answer.responseTimeMs,
    });
  }
  return payload;
}

export function QuizPlayer({ setId, mode, nodeId }: QuizPlayerProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const [session, setSession] = useState<QuizSessionResponse | null>(null);
  const [answers, setAnswers] = useState<Record<string, PendingAnswer>>({});
  const [index, setIndex] = useState(0);
  const [questionStart, setQuestionStart] = useState(() => Date.now());
  const [mood, setMood] = useState<Mood>("thinking");
  const [message, setMessage] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [reportQuestionId, setReportQuestionId] = useState<string | null>(null);
  const [reportNotice, setReportNotice] = useState("");
  const [error, setError] = useState("");
  const [remainingMs, setRemainingMs] = useState(0);
  const [result, setResult] = useState<QuizSubmitResponse | null>(null);
  /** Chuỗi đúng liên tiếp ước lượng ở client (server chấm lại khi nộp). */
  const [streak, setStreak] = useState(0);

  const expiresAt = useRef<number | null>(null);
  const lastTicked = useRef(-1);
  const submittingRef = useRef(false);
  const answersRef = useRef(answers);
  /** Auto-advance timer — xoá trước mỗi lần đặt lịch mới để tránh nhảy 2 câu. */
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoSubmitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasAutoSubmittedRef = useRef(false);

  const clearPendingTimers = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    if (autoSubmitTimerRef.current !== null) {
      clearTimeout(autoSubmitTimerRef.current);
      autoSubmitTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Dọn cả hai timer khi component unmount.
  useEffect(() => {
    return clearPendingTimers;
  }, [clearPendingTimers]);

  const isArena = mode === "arena";
  const total = session?.questions.length ?? 0;
  const question = session?.questions[index];
  const clearMessage = useCallback(() => setMessage(undefined), []);
  const answeredCount = Object.keys(answers).length;
  const progressPercent = total > 0 ? Math.round((answeredCount / total) * 100) : 0;
  const elapsedMs = useElapsed(questionStart, result === null);
  const level = result?.level ?? session?.learner.level ?? 1;
  /** Khóa phím tắt + nút chọn khi đang nộp, khi modal báo lỗi mở hoặc khi đã có kết quả. */
  const isLocked = submitting || reportQuestionId !== null || result !== null;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        initAudioContext();
        const data = await requestJson<QuizSessionResponse>(
          `/api/quiz/${setId}?mode=${mode}${nodeId ? "&nodeId=" + encodeURIComponent(nodeId) : ""}`,
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        setSession(data);
        expiresAt.current = Date.parse(data.expiresAt);
        setRemainingMs(Math.max(0, expiresAt.current - Date.now()));
        setQuestionStart(Date.now());
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(toErrorMessage(err, "Không thể tải bài."));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [setId, mode, nodeId]);

  const goTo = useCallback(
    (next: number) => {
      if (hasAutoSubmittedRef.current || submittingRef.current) return;
      if (next === index || next < 0 || next >= total || (isArena && next > answeredCount)) return;
      // Huỷ auto-advance khi người dùng bấm chuyển câu thủ công.
      if (autoAdvanceTimerRef.current !== null) {
        clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
      setIndex(Math.max(0, Math.min(total - 1, next)));
      setMood("thinking");
      setMessage(undefined);
      setQuestionStart(Date.now());
    },
    [total, index, isArena, answeredCount],
  );

  const submit = useCallback(
    async (nextAnswers: Record<string, PendingAnswer>) => {
      clearPendingTimers();
      if (!session || submittingRef.current) return;
      const payload = orderedAnswers(session.questions, nextAnswers);
      submittingRef.current = true;
      setSubmitting(true);
      setError("");
      try {
        const data = await requestJson<QuizSubmitResponse>("/api/attempts/submit", {
          method: "POST",
          body: { quizSessionToken: session.quizSessionToken, answers: payload },
        });
        celebrate(session.learner, data);
        setResult(data);
        router.refresh();
        setMood("happy");
        setStreak(0);
        if (
          data.results.some(
            (item) => item.isCorrect && item.responseTimeMs < FAST_REFLEX_MS,
          )
        ) {
          burst();
        }
        if (data.maxCombo >= 3) {
          playSound(
            "combo",
            data.maxCombo >= 10 ? 5 : data.maxCombo >= 5 ? 3 : 2,
          );
        }
      } catch (err) {
        setError(toErrorMessage(err, "Không thể nộp bài. Vui lòng thử lại."));
        submittingRef.current = false;
        hasAutoSubmittedRef.current = false;
      } finally {
        setSubmitting(false);
      }
    },
    [router, session, clearPendingTimers],
  );

  // Đồng hồ tổng của phiên: arena 60s, daily 30 phút. Tích tắc ở giây cuối và tự nộp khi hết giờ Arena.
  useEffect(() => {
    if (!session || result) return;
    const timer = window.setInterval(() => {
      const left = Math.max(0, (expiresAt.current ?? 0) - Date.now());
      setRemainingMs(left);
      const sec = Math.ceil(left / 1000);
      if (shouldPlayTickSound(sec) && lastTicked.current !== sec) {
        lastTicked.current = sec;
        playSound("tick");
      }
      if (isArena && left === 0 && !submittingRef.current) {
        window.clearInterval(timer);
        const payload = orderedAnswers(session.questions, answersRef.current);
        if (!payload.length) {
          setError(
            "Hết 60 giây mà chưa trả lời câu nào. Hãy vào lại Đấu trường và thử nhanh hơn!",
          );
          return;
        }
        void submit(answersRef.current);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [session, result, isArena, submit]);

  const choose = useCallback(
    (choice: number) => {
      if (!session || !question || isLocked || submittingRef.current || hasAutoSubmittedRef.current) return;
      const responseTimeMs = Math.min(
        1_800_000,
        Math.max(50, Date.now() - questionStart),
      );
      const nextAnswers = {
        ...answersRef.current,
        [question.id]: { selectedIndex: choice, responseTimeMs },
      };
      answersRef.current = nextAnswers;
      setAnswers(nextAnswers);
      const answeredCount = Object.keys(nextAnswers).length;

      const fast = responseTimeMs < FAST_REFLEX_MS;
      playSound("select");
      setMood(moodForSpeed(responseTimeMs));
      setMessage(
        fast ? "Phản xạ tốt!" : responseTimeMs <= 12_000 ? "Ổn định" : "Chậm rồi…",
      );

      if (isArena) {
        const nextStreak = fast ? streak + 1 : 0;
        setStreak(nextStreak);
        if (fast && getComboMilestone(nextStreak)) {
          void confetti({ particleCount: 40, spread: 55, origin: { y: 0.75 } });
        }
      }

      clearPendingTimers();
      if (answeredCount === session.questions.length) {
        if (!hasAutoSubmittedRef.current && !submitting) {
          hasAutoSubmittedRef.current = true;
          autoSubmitTimerRef.current = setTimeout(() => {
            autoSubmitTimerRef.current = null;
            void submit(nextAnswers);
          }, 350);
        }
        return;
      }

      const nextIndex = index === total - 1
        ? session.questions.findIndex((item) => !nextAnswers[item.id])
        : index + 1;
      autoAdvanceTimerRef.current = setTimeout(() => {
        autoAdvanceTimerRef.current = null;
        setIndex(nextIndex);
        setMood("thinking");
        setMessage(undefined);
        setQuestionStart(Date.now());
      }, 300);
    },
    [session, question, isLocked, questionStart, isArena, index, total, streak, submitting, submit, clearPendingTimers],
  );

  // Phím tắt 1–4 và A–D; tự khóa khi modal báo lỗi mở hoặc đang nộp bài.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isLocked || !question || event.repeat || event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" || target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (["ArrowLeft", "<", "ArrowRight", ">"].includes(event.key)) {
        event.preventDefault();
        goTo(index + (event.key === "ArrowLeft" || event.key === "<" ? -1 : 1));
        return;
      }
      const choice = choiceFromKey(event.key);
      if (choice === null) return;
      event.preventDefault();
      choose(choice);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [choose, goTo, index, isLocked, question]);

  async function handleSubmit() {
    clearPendingTimers();
    if (!session || isLocked || answeredCount === 0) return;
    if (!isArena && answeredCount !== total) {
      setError(
        t("Còn {0} câu chưa trả lời. Hãy hoàn thành tất cả trước khi nộp bài.", total - answeredCount),
      );
      return;
    }
    const ans = orderedAnswers(session.questions, answersRef.current);
    if (!ans.length) {
      setError(t("Bạn chưa trả lời câu nào. Hãy chọn đáp án trước khi nộp bài."));
      return;
    }
    await submit(answersRef.current);
  }

  if (loading) {
    return (
      <Card role="status" className="flex items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
        <Loader2 size={20} className="animate-spin text-primary" aria-hidden="true" />
        {t("Đang tải bài luyện…")}
      </Card>
    );
  }

  if (!session || !question) {
    return (
      <Alert
        tone="error"
        message={error || t("Không thể tải bài.")}
        onDismiss={() => router.push("/learn")}
      />
    );
  }

  if (result) {
    return (
      <>
        {reportNotice && (
          <div className="mb-4">
            <Alert
              tone="success"
              message={reportNotice}
              onDismiss={() => setReportNotice("")}
            />
          </div>
        )}
        <QuizResultReview
          session={session}
          result={result}
          level={level}
          onReport={(questionId) => setReportQuestionId(questionId)}
          onFinish={() => router.push(`/learn/dashboard/${setId}`)}
        />
        {reportQuestionId && (
          <ReportQuestionModal
            questionId={reportQuestionId}
            onClose={() => setReportQuestionId(null)}
            onReported={(msg) => {
              setReportQuestionId(null);
              setReportNotice(msg);
            }}
          />
        )}
      </>
    );
  }

  return (
    <div className="space-y-5">
      {error && <Alert tone="error" message={error} onDismiss={() => setError("")} />}
      {reportNotice && (
        <Alert
          tone="success"
          message={reportNotice}
          onDismiss={() => setReportNotice("")}
        />
      )}

      {/* Study Set & Author Header */}
      {(session.title || session.author) && (
        <Card className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={isArena ? "orange" : "sky"} size="sm">
                {isArena ? t("Đấu trường 60s") : t("Luyện tập hằng ngày")}
              </Badge>
              {session.isOfficial && (
                <Badge variant="emerald" size="sm">
                  {t("Official")}
                </Badge>
              )}
            </div>
            {session.title && (
              <h1 className="mt-1.5 truncate text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">
                {session.title}
              </h1>
            )}
          </div>

          {session.author && (
            <div className="inline-flex min-w-0 max-w-full items-center gap-2.5 self-start rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/80 dark:bg-slate-800/80 px-3 py-2 sm:self-auto">
              <Avatar
                image={session.author.image}
                name={session.author.name}
                size="sm"
              />
              <div className="min-w-0 leading-tight">
                <p className="text-[11px] font-medium text-slate-400">{t("Tác giả bộ đề")}</p>
                <p className="max-w-[160px] truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {session.author.name}
                </p>
                {session.author.school && (
                  <p className="mt-0.5 flex max-w-[180px] items-center gap-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    <GraduationCap size={11} className="shrink-0" aria-hidden="true" />
                    <span className="truncate">{session.author.school}</span>
                  </p>
                )}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Live HUD + Smooth Progress Bar */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {t("Câu")} {index + 1} <span className="font-normal text-slate-400">/ {total}</span>
            </span>
            <Badge variant="slate" icon={<Zap size={12} className="text-primary" />}>
              <AnimatedCounter value={answeredCount}/>/{total} {t("đã chọn")}
            </Badge>
            {isArena && <ComboBadge combo={streak} show={streak > 0} />}
          </div>

          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 sm:gap-3.5">
            <QuestionTimer elapsedMs={elapsedMs} />
            {isArena && (
              <Badge variant="sky" size="sm" icon={<Timer size={12} />}>
                60s
              </Badge>
            )}
            <CountdownRing
              remainingMs={remainingMs}
              totalMs={isArena ? 60_000 : 30 * 60_000}
            />
          </div>
        </div>

        <div
          role="progressbar"
          aria-label={t("Tiến độ hoàn thành bài làm")}
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-1.5 w-full bg-slate-100 dark:bg-slate-800"
        >
          <div
            className="h-full bg-linear-to-r from-orange-500 to-primary transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </Card>

      {/* Mascot + Question Card */}
      <div className="grid gap-5 md:grid-cols-[180px_minmax(0,1fr)]">
        <div className="flex justify-center self-center">
          <Mascot streak={session?.learner.streak}
            level={level}
            size={160}
            mood={remainingMs <= 5000 || elapsedMs > 12_000 ? "urgent" : message ? mood : "thinking"}
            message={message}
            onMessageDone={clearMessage}
          />
        </div>

        <Card className="min-w-0 p-4 sm:p-6">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs text-slate-400">
            <span className="font-semibold uppercase tracking-wider text-primary">
              {t("Câu hỏi")} {index + 1}
            </span>
            <span>{t("Chọn 1 đáp án đúng nhất")}</span>
          </div>

          <h2 className="mb-6 [overflow-wrap:anywhere] text-base font-semibold leading-relaxed text-slate-900 dark:text-slate-100 sm:text-lg">
            {question.questionText}
          </h2>

          <ul className="space-y-3">
            {question.options.map((option, optionIndex) => {
              const selected = answers[question.id]?.selectedIndex === optionIndex;
              return (
                <li key={optionIndex}>
                  <button
                    type="button"
                    data-option={optionIndex}
                    onClick={() => choose(optionIndex)}
                    disabled={isLocked}
                    aria-pressed={selected}
                    className={cn(
                      "option-btn group flex w-full items-start gap-2 sm:gap-3.5 rounded-2xl border px-3 sm:px-4 py-3.5 text-left text-sm font-medium transition-all duration-150 disabled:opacity-70",
                      selected
                        ? "border-2 border-primary bg-primary-tint text-slate-900 dark:text-slate-100 shadow-2xs"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-orange-300 dark:hover:border-orange-800 hover:bg-primary-tint/40",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-xl text-xs font-bold transition-colors",
                        selected
                          ? "bg-primary text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-orange-100 dark:group-hover:bg-orange-950 group-hover:text-primary",
                      )}
                      aria-hidden="true"
                    >
                      {LETTERS[optionIndex]}
                    </span>

                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere] leading-relaxed">{option}</span>

                    <span className="flex shrink-0 items-center gap-2">
                      {selected && (
                        <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary/15 text-primary">
                          <Check size={13} aria-hidden="true" />
                        </span>
                      )}
                      <kbd className="whitespace-nowrap hidden rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400 sm:inline">
                        {KEY_HINTS[optionIndex]}
                      </kbd>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-4 text-xs text-slate-500 dark:text-slate-400">
            <p className="hidden sm:block">
              {t("Chọn đáp án để tự động chuyển câu · Tự động nộp khi đủ câu · Phím tắt:")}{" "}
              <kbd className="whitespace-nowrap rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono">
                1–4
              </kbd>{" "}
              {t("hoặc")}{" "}
              <kbd className="whitespace-nowrap rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono">
                A–D
              </kbd>
            </p>
            <p className="hidden items-center gap-1 sm:flex">{t("Chuyển câu")} <kbd className="whitespace-nowrap font-mono">&lt;</kbd> <kbd className="whitespace-nowrap font-mono">&gt;</kbd></p>
            <p className="text-slate-400">{t("Trả lời < 8 giây đạt mức Phản xạ xuất sắc")}</p>
          </div>
        </Card>
      </div>

      {/* Question Grid & Prev/Next Controls */}
      <Card className="grid grid-cols-2 items-center gap-3 p-4 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={index === 0 || isLocked}
          leftIcon={<ArrowLeft size={14} />}
          className="whitespace-nowrap"
          onClick={() => goTo(index - 1)}
          aria-label={t("Câu trước")}
        >
          {t("Câu trước")}
        </Button>

        <div className="order-first col-span-2 grid min-w-0 grid-cols-[repeat(auto-fit,minmax(2rem,1fr))] gap-2 lg:order-none lg:col-span-1">
          {session.questions.map((item, i) => {
            const isCurrent = i === index;
            const isAnswered = Boolean(answers[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goTo(i)}
                disabled={isLocked || (isArena && i > answeredCount)}
                aria-label={t("Câu {0}{1}", i + 1, " · " + t(isCurrent ? "Đang chọn" : isAnswered ? "Đã trả lời" : "Chưa làm"))}
                aria-current={isCurrent ? "true" : undefined}
                className={cn(
                  "h-9 w-full rounded-lg text-xs font-bold transition",
                  isCurrent
                    ? "bg-primary text-white shadow-2xs"
                    : isAnswered
                      ? "border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800/80",
                )}
              >
                {i + 1}
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={index === total - 1 || isLocked || (isArena && index >= answeredCount)}
          rightIcon={<ArrowRight size={14} />}
          className="whitespace-nowrap"
          onClick={() => goTo(index + 1)}
          aria-label={t("Câu tiếp theo")}
        >
          {t("Câu tiếp")}
        </Button>
      </Card>

      {/* Report & Submit Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="md"
          disabled={isLocked}
          leftIcon={<Flag size={15} />}
          onClick={() => setReportQuestionId(question.id)}
        >
          {t("Báo lỗi câu hỏi này")}
        </Button>

        <Button
          type="button"
          variant="primary"
          size="lg"
          disabled={isLocked || answeredCount === 0}
          isLoading={submitting}
          leftIcon={<Send size={16} />}
          onClick={() => void handleSubmit()}
          className={
            // Làm nổi bật nút Nộp bài khi người dùng đang ở câu cuối và đã chọn đáp án.
            index === total - 1 && answers[question?.id ?? ""] !== undefined && !isLocked
              ? "ring-2 ring-primary ring-offset-2"
              : ""
          }
        >
          {submitting ? t("Đang chấm bài…") : t("Nộp Bài")}
        </Button>
      </div>

      {reportQuestionId && (
        <ReportQuestionModal
          questionId={reportQuestionId}
          onClose={() => setReportQuestionId(null)}
          onReported={(msg) => {
            setReportQuestionId(null);
            setReportNotice(msg);
          }}
        />
      )}
    </div>
  );
}
