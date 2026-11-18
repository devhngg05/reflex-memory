"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { Flag, Loader2, Timer, Zap } from "lucide-react";
import { Mascot } from "@/components/Mascot";
import type { Mood } from "@/components/Mascot";
import { Alert } from "@/components/ui/Alert";
import { requestJson, toErrorMessage } from "@/lib/api-client";
import { initAudioContext, playSound } from "@/lib/sound-fx";
import { shouldPlayTickSound } from "@/lib/quiz-timer";
import { getComboMilestone } from "@/lib/combo";
import { ComboBadge, CountdownRing, QuestionTimer, toneForElapsed, useElapsed } from "@/components/features/quiz/QuizHud";
import { ReportQuestionModal } from "@/components/features/quiz/ReportQuestionModal";
import { QuizResultReview } from "@/components/features/quiz/QuizResultReview";
import type { QuizAnswer, QuizSessionResponse, QuizSubmitResponse } from "@/types/student";

interface QuizPlayerProps {
  setId: string;
  mode: "daily" | "arena";
}

type PendingAnswer = { selectedIndex: number; responseTimeMs: number };

/** Thứ tự chữ cái của 4 lựa chọn; phím 1–4 và A–D cùng ánh xạ 0–3. */
const LETTERS = ["A", "B", "C", "D"] as const;
const KEY_HINTS = ["1 / A", "2 / B", "3 / C", "4 / D"] as const;
const FAST_REFLEX_MS = 8_000;

function choiceFromKey(key: string): number | null {
  const upper = key.toUpperCase();
  const numeric = upper.charCodeAt(0) - 49;
  if (numeric >= 0 && numeric <= 3) return numeric;
  const letter = LETTERS.indexOf(upper as (typeof LETTERS)[number]);
  return letter >= 0 ? letter : null;
}

/** Biểu cảm linh vật theo độ trễ phản xạ: xanh < 8s, vàng 8–12s, cam > 12s. */
function moodForSpeed(elapsedMs: number): Mood {
  const tone = toneForElapsed(elapsedMs);
  if (tone === "green") return "fast";
  if (tone === "yellow") return "thinking";
  return "slow";
}

function burst() {
  void confetti({ particleCount: 90, spread: 70, origin: { y: 0.7 } });
}

/** Các câu đã trả lời liên tiếp từ câu 1 — server yêu cầu đúng thứ tự snapshot. */
function orderedAnswers(questions: QuizSessionResponse["questions"], answers: Record<string, PendingAnswer>): QuizAnswer[] {
  const payload: QuizAnswer[] = [];
  for (const item of questions) {
    const answer = answers[item.id];
    if (!answer) break;
    payload.push({ questionId: item.id, selectedIndex: answer.selectedIndex, responseTimeMs: answer.responseTimeMs });
  }
  return payload;
}

export function QuizPlayer({ setId, mode }: QuizPlayerProps) {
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
  const [error, setError] = useState("");
  const [remainingMs, setRemainingMs] = useState(0);
  const [result, setResult] = useState<QuizSubmitResponse | null>(null);
  /** Chuỗi đúng liên tiếp ước lượng ở client (server chấm lại khi nộp). */
  const [streak, setStreak] = useState(0);

  const expiresAt = useRef<number | null>(null);
  const lastTicked = useRef(-1);
  const submittingRef = useRef(false);

  const isArena = mode === "arena";
  const total = session?.questions.length ?? 0;
  const question = session?.questions[index];
  const answeredCount = Object.keys(answers).length;
  const elapsedMs = useElapsed(questionStart, result === null);
  const level = result?.level ?? 1;
  /** Khóa phím tắt + nút chọn khi đang nộp, khi modal báo lỗi mở hoặc khi đã có kết quả. */
  const isLocked = submitting || reportQuestionId !== null || result !== null;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        // AudioContext phải được tạo trong ngữ cảnh trang; lượt click đầu tiên sẽ resume.
        initAudioContext();
        const data = await requestJson<QuizSessionResponse>(`/api/quiz/${setId}?mode=${mode}`, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setSession(data);
        expiresAt.current = Date.parse(data.expiresAt);
        setRemainingMs(Math.max(0, expiresAt.current - Date.now()));
        setQuestionStart(Date.now());
      } catch (err) {
        if (!controller.signal.aborted) setError(toErrorMessage(err, "Không thể tải bài."));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [setId, mode]);

  // Đồng hồ tổng của phiên: arena 60s, daily 30 phút. Tích tắc ở giây cuối.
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
    }, 100);
    return () => window.clearInterval(timer);
  }, [session, result]);

  const goTo = useCallback(
    (next: number) => {
      setIndex(Math.max(0, Math.min(total - 1, next)));
      setMood("thinking");
      setMessage(undefined);
      setQuestionStart(Date.now());
    },
    [total]
  );

  const submit = useCallback(
    async (payload: QuizAnswer[]) => {
      if (!session || submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      setError("");
      try {
        const data = await requestJson<QuizSubmitResponse>("/api/attempts/submit", {
          method: "POST",
          body: { quizSessionToken: session.quizSessionToken, answers: payload },
        });
        setResult(data);
        setMood("celebrate");
        setStreak(0); // Reset streak dự phóng khi nộp (server dùng giá trị thực).
        if (data.results.some((item) => item.isCorrect && item.responseTimeMs < FAST_REFLEX_MS)) burst();
        if (data.maxCombo >= 3) playSound("combo", data.maxCombo >= 10 ? 5 : data.maxCombo >= 5 ? 3 : 2);
      } catch (err) {
        setError(toErrorMessage(err, "Không thể nộp bài. Vui lòng thử lại."));
        submittingRef.current = false;
      } finally {
        setSubmitting(false);
      }
    },
    [session]
  );

  const choose = useCallback(
    (choice: number) => {
      if (!question || isLocked) return;
      const responseTimeMs = Math.min(1_800_000, Math.max(50, Date.now() - questionStart));
      setAnswers((prev) => ({ ...prev, [question.id]: { selectedIndex: choice, responseTimeMs } }));

      const fast = responseTimeMs < FAST_REFLEX_MS;
      playSound("select");
      // Đổi biểu cảm linh vật tức thì theo tốc độ phản xạ của câu vừa chọn.
      setMood(moodForSpeed(responseTimeMs));
      setMessage(fast ? "Phản xạ tốt!" : responseTimeMs <= 12_000 ? "Ổn định" : "Chậm rồi…");

      // Arena: server không trả đáp án đúng khi đang làm, nên HUD chỉ dự phóng
      // chuỗi theo tốc độ trả lời (< 8s). Combo thật do server chấm khi nộp bài.
      if (isArena) {
        const nextStreak = fast ? streak + 1 : 0;
        setStreak(nextStreak);
        if (fast && getComboMilestone(nextStreak)) {
          void confetti({ particleCount: 40, spread: 55, origin: { y: 0.75 } });
        }
      }

      // Arena trả lời liên hoàn: tự sang câu kế tiếp, không cần bấm "Sau".
      if (isArena && index < total - 1) {
        const nextIndex = index + 1;
        window.setTimeout(() => {
          setIndex(nextIndex);
          setQuestionStart(Date.now());
        }, 150);
      }
    },
    [question, isLocked, questionStart, isArena, index, total, streak]
  );

  // Hết 60 giây ở Đấu trường → tự nộp các câu đã trả lời liên tiếp.
  useEffect(() => {
    if (!session || !isArena || result || submittingRef.current) return;
    if (remainingMs > 0) return;
    const payload = orderedAnswers(session.questions, answers);
    if (!payload.length) {
      setError("Hết 60 giây mà chưa trả lời câu nào. Hãy vào lại Đấu trường và thử nhanh hơn!");
      return;
    }
    void submit(payload);
  }, [session, isArena, result, remainingMs, answers, submit]);

  // Phím tắt 1–4 và A–D; tự khóa khi modal báo lỗi mở hoặc đang nộp bài.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isLocked) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      const choice = choiceFromKey(event.key);
      if (choice === null) return;
      event.preventDefault();
      choose(choice);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [choose, isLocked]);

  async function handleSubmit() {
    if (!session || isLocked || answeredCount === 0) return;
    if (!isArena && answeredCount !== total) {
      setError(`Còn ${total - answeredCount} câu chưa trả lời. Hãy hoàn thành tất cả trước khi nộp bài.`);
      return;
    }
    // Server chấm theo đúng thứ tự snapshot và từ chối câu trả lời bị hở,
    // nên chỉ gửi chuỗi câu đã trả lời liên tiếp — không bao giờ tự điền option A.
    const ans = orderedAnswers(session.questions, answers);
    if (!ans.length) {
      setError("Bạn chưa trả lời câu nào. Hãy chọn đáp án trước khi nộp bài.");
      return;
    }
    await submit(ans);
  }

  if (loading) {
    return (
      <div role="status" className="flex items-center justify-center gap-3 py-16 text-slate-500">
        <Loader2 size={20} className="animate-spin text-violet-600" aria-hidden="true" /> Đang tải bài luyện…
      </div>
    );
  }

  if (!session || !question) {
    return <Alert tone="error" message={error || "Không thể tải bài."} onDismiss={() => router.push("/learn")} />;
  }

  if (result) {
    return (
      <>
        <QuizResultReview
          session={session}
          result={result}
          level={level}
          onReport={(questionId) => setReportQuestionId(questionId)}
          onFinish={() => router.push(`/learn/dashboard/${setId}`)}
        />
        <AnimatePresence>
          {reportQuestionId && (
            <ReportQuestionModal
              questionId={reportQuestionId}
              onClose={() => setReportQuestionId(null)}
              onReported={() => setReportQuestionId(null)}
            />
          )}
        </AnimatePresence>
      </>
    );
  }


  return (
    <div className="space-y-6">
      {error && <Alert tone="error" message={error} onDismiss={() => setError("")} />}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-slate-600">Câu {index + 1} / {total}</span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
            <Zap size={13} aria-hidden="true" /> {answeredCount} đã trả lời
          </span>
          {isArena && <ComboBadge combo={streak} show={streak > 0} />}
        </div>
        <div className="flex items-center gap-4">
          <QuestionTimer elapsedMs={elapsedMs} />
          {isArena && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600">
              <Timer size={14} aria-hidden="true" /> 60s
            </span>
          )}
          <CountdownRing remainingMs={remainingMs} totalMs={isArena ? 60_000 : 30 * 60_000} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[160px_1fr]">
        <div className="flex justify-center lg:justify-start">
          <Mascot level={level} mood={mood} message={message} onMessageDone={() => setMessage(undefined)} />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-6 text-lg font-semibold leading-relaxed text-slate-900">{question.questionText}</h2>
          <ul className="space-y-2.5">
            {question.options.map((option, optionIndex) => {
              const selected = answers[question.id]?.selectedIndex === optionIndex;
              return (
                <li key={optionIndex}>
                  <button
                    type="button"
                    onClick={() => choose(optionIndex)}
                    disabled={isLocked}
                    aria-pressed={selected}
                    className={`flex w-full items-start gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition disabled:opacity-70 ${
                      selected
                        ? "border-2 border-violet-600 bg-violet-50 text-violet-900"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-violet-300 hover:bg-violet-50/40"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        selected ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600"
                      }`}
                      aria-hidden="true"
                    >
                      {LETTERS[optionIndex]}
                    </span>
                    <span className="flex-1">{option}</span>
                    <kbd className="hidden shrink-0 rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 sm:inline">
                      {KEY_HINTS[optionIndex]}
                    </kbd>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-xs text-slate-500">
            Phím tắt: <kbd className="rounded border border-slate-200 px-1">1–4</kbd> hoặc{" "}
            <kbd className="rounded border border-slate-200 px-1">A–D</kbd>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => goTo(index - 1)} disabled={index === 0 || isLocked} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 disabled:opacity-50">
          ← Trước
        </button>
        <div className="flex flex-wrap gap-1">
          {session.questions.map((item, i) => (
            <button key={item.id} type="button" onClick={() => goTo(i)} disabled={isLocked} aria-current={i === index ? "true" : undefined} className={`h-8 w-8 rounded-lg text-xs font-semibold transition ${i === index ? "bg-violet-600 text-white" : answers[item.id] ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>
              {i + 1}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => goTo(index + 1)} disabled={index === total - 1 || isLocked} className="ml-auto rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 disabled:opacity-50">
          Sau →
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setReportQuestionId(question.id)} disabled={isLocked} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:border-violet-300 hover:text-violet-700 disabled:opacity-50">
          <Flag size={16} aria-hidden="true" /> Báo lỗi câu hỏi này
        </button>
        <button type="button" onClick={handleSubmit} disabled={isLocked || answeredCount === 0} className="button-primary ml-auto disabled:pointer-events-none disabled:opacity-60">
          {submitting ? (<><Loader2 size={18} className="animate-spin" aria-hidden="true" /> Đang chấm…</>) : "Nộp Bài"}
        </button>
      </div>

      <AnimatePresence>
        {reportQuestionId && (
          <ReportQuestionModal
            questionId={reportQuestionId}
            onClose={() => setReportQuestionId(null)}
            onReported={() => setReportQuestionId(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}


