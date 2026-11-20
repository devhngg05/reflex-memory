"use client";

import { useLanguage } from "@/lib/i18n";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarRange,
  CheckCircle2,
  Clock,
  FileText,
  FileUp,
  Gauge,
  Lightbulb,
  Sparkles,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { StudentAuthorCard } from "@/components/features/learn/StudentAuthorCard";
import { ApiClientError, requestJson, toErrorMessage } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type {
  CreateStudySetResponse,
  DurationDays,
  ExamDurationMinutes,
  StudySetDifficulty,
  UserProfile,
} from "@/types/student";

const CHAR_LIMIT = 15_000;
const MIN_CHARS = 30;

const SAMPLE_TITLE = "Sinh học Tế bào — Quang hợp & Hô hấp tế bào";
const SAMPLE_DESCRIPTION =
  "Tổng hợp bản chất hai pha quang hợp, chu trình Calvin và quá trình chuyển hóa năng lượng ATP";
const SAMPLE_SOURCE_TEXT = `1. Khái quát về Quang hợp ở thực vật
Quang hợp là quá trình lục lạp hấp thụ và sử dụng năng lượng ánh sáng để tổng hợp chất hữu cơ (chủ yếu là glucose) từ khí carbon dioxide (CO2) và nước (H2O), đồng thời giải phóng khí oxygen (O2). Phương trình tổng quát: 6CO2 + 12H2O -> C6H12O6 + 6O2 + 6H2O. Quang hợp đóng vai trò điều hòa khí quyển, cung cấp nguồn chất hữu cơ và năng lượng cho hầu hết sinh giới trên Trái Đất.

2. Hai pha của quá trình Quang hợp
- Pha sáng diễn ra tại màng thylakoid của lục lạp, cần sự tham gia trực tiếp của ánh sáng và hệ sắc tố (diệp lục a ở trung tâm phản ứng, diệp lục b và carotenoid là sắc tố phụ). Tại pha sáng diễn ra quá trình quang phân li nước (2H2O -> 4H+ + 4e- + O2), giải phóng O2 có nguồn gốc từ nước và tạo ra ATP cùng NADPH để cung cấp cho pha tối.
- Pha tối (pha cố định CO2) diễn ra trong chất nền (stroma) của lục lạp, sử dụng ATP và NADPH từ pha sáng để khử CO2 thành carbohydrate thông qua chu trình Calvin (ở thực vật C3), chu trình Hatch-Slack kết hợp Calvin (ở thực vật C4) hoặc cố định CO2 vào ban đêm (ở thực vật CAM thích nghi điều kiện khô hạn).

3. Hô hấp tế bào và mối quan hệ với Quang hợp
Hô hấp tế bào là quá trình phân giải phân tử hữu cơ (glucose) thành CO2 và H2O, đồng thời giải phóng năng lượng tích lũy trong các phân tử ATP phục vụ hoạt động sống của tế bào. Ở sinh vật nhân thực, hô hấp hiếu khí gồm 3 giai đoạn chính: Đường phân (diễn ra ở bào tương, tạo 2 pyruvate, 2 ATP và 2 NADH), Chu trình Krebs (diễn ra trong chất nền ti thể) và Chuỗi truyền electron hô hấp (diễn ra trên màng trong ti thể, tạo ra phần lớn số phân tử ATP, khoảng 26–28 ATP). Quang hợp và hô hấp tế bào là hai quá trình ngược chiều nhưng phụ thuộc chặt chẽ: sản phẩm của quang hợp là nguyên liệu của hô hấp và ngược lại.`;

const EXAM_DURATIONS: readonly { value: ExamDurationMinutes; label: string; hint: string }[] = [
  { value: 15, label: "15 phút", hint: "Ôn nhanh" },
  { value: 30, label: "30 phút", hint: "Tiêu chuẩn" },
  { value: 45, label: "45 phút", hint: "Kiểm tra 1 tiết" },
  { value: 60, label: "60 phút", hint: "Tổng duyệt" },
];

const DIFFICULTY_OPTIONS: readonly {
  value: StudySetDifficulty;
  label: string;
  description: string;
}[] = [
  {
    value: "basic",
    label: "Cơ bản",
    description: "Nhận biết & thông hiểu khái niệm cốt lõi",
  },
  {
    value: "applied",
    label: "Vận dụng",
    description: "Tình huống, so sánh & suy luận logic",
  },
  {
    value: "comprehensive",
    label: "Tổng hợp",
    description: "Cân bằng từ nền tảng đến nâng cao",
  },
];

const ROADMAP_DAYS: readonly { value: DurationDays; label: string }[] = [
  { value: 7, label: "7 ngày (Nước rút)" },
  { value: 30, label: "30 ngày (Chuẩn)" },
  { value: 60, label: "60 ngày (Dài hạn)" },
];

function getLengthGuidance(charCount: number, t: ReturnType<typeof useLanguage>["t"]): {
  label: string;
  variant: "slate" | "amber" | "emerald" | "sky";
} {
  if (charCount === 0) {
    return { label: " Tối ưu: 800 – 5.000 ký tự", variant: "slate" };
  }
  if (charCount < MIN_CHARS) {
    return { label: t("Cần thêm {0} ký tự", MIN_CHARS - charCount), variant: "amber" };
  }
  if (charCount < 600) {
    return { label: "Tài liệu ngắn (~10 câu hỏi)", variant: "amber" };
  }
  if (charCount <= 6000) {
    return { label: "Độ dài tối ưu cho AI", variant: "emerald" };
  }
  return { label: "Tài liệu chuyên sâu (tối đa 50 câu)", variant: "sky" };
}

export interface CreateStudySetFormProps {
  hideAuthorCard?: boolean;
  profile?: UserProfile | null;
  onCreated?: () => void;
  compact?: boolean;
}

export function CreateStudySetForm({
  profile,
  onCreated,
  compact = false,
  hideAuthorCard = false,
}: CreateStudySetFormProps) {
  const { t, locale } = useLanguage();
  const router = useRouter();
  const textFileInputRef = useRef<HTMLInputElement | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const refreshOnReturnRef = useRef(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [examDuration, setExamDuration] = useState<ExamDurationMinutes>(30);
  const [difficulty, setDifficulty] = useState<StudySetDifficulty>("comprehensive");
  const [roadmapDays, setRoadmapDays] = useState<DurationDays>(30);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoNotice, setInfoNotice] = useState("");

  useEffect(() => {
    let active = true;
    const resetRequest = () => {
      requestRef.current?.abort();
      requestRef.current = null;
      setLoading(false);
    };
    const syncLoading = () => {
      setLoading(requestRef.current !== null && !requestRef.current.signal.aborted);
    };
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        resetRequest();
        router.refresh();
      }
    };
    const handleVisibilityChange = () => {
      // Switching tabs must not unlock a request that is still running.
      if (document.visibilityState === "visible") syncLoading();
    };

    // Activity re-runs effects when a cached route becomes visible again.
    queueMicrotask(() => {
      if (!active) return;
      syncLoading();
      if (refreshOnReturnRef.current) {
        refreshOnReturnRef.current = false;
        router.refresh();
      }
    });
    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("pagehide", resetRequest);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      active = false;
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("pagehide", resetRequest);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      resetRequest();
    };
  }, [router]);

  const trimmedSource = sourceText.trim();
  const charCount = sourceText.length;
  const isValid =
    title.trim().length > 0 &&
    trimmedSource.length >= MIN_CHARS &&
    charCount <= CHAR_LIMIT;

  const estimatedMin = Math.min(50, Math.max(10, Math.ceil(trimmedSource.length / 180)));
  const estimatedMax = Math.min(50, estimatedMin + 8);
  const lengthBadge = getLengthGuidance(trimmedSource.length, t);

  const handleInsertSample = () => {
    setError("");
    if (!title.trim()) setTitle(SAMPLE_TITLE);
    if (!description.trim()) setDescription(SAMPLE_DESCRIPTION);
    setSourceText(SAMPLE_SOURCE_TEXT);
    setInfoNotice(t("Đã chèn tài liệu mẫu. Bạn có thể chỉnh sửa thêm hoặc bấm tạo bộ đề ngay!"));
  };

  const handleImportTextFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setInfoNotice("");

    const lowerName = file.name.toLowerCase();
    const isTextOrMarkdown =
      lowerName.endsWith(".txt") ||
      lowerName.endsWith(".md") ||
      file.type === "text/plain" ||
      file.type === "text/markdown";

    if (!isTextOrMarkdown) {
      event.target.value = "";
      setError(t("Chỉ hỗ trợ đọc tệp văn bản .txt hoặc .md."));
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      event.target.value = "";
      setError(t("Tệp văn bản quá lớn (tối đa 2MB)."));
      return;
    }

    try {
      const rawContent = (await file.text()).replaceAll("\r\n", "\n").trim();
      if (!rawContent) {
        setError(t("Tệp văn bản đang trống."));
        return;
      }

      const truncated = rawContent.slice(0, CHAR_LIMIT);
      setSourceText(truncated);

      if (!title.trim()) {
        const cleanBaseName = file.name.replace(/\.(txt|md)$/i, "").trim();
        if (cleanBaseName) {
          setTitle(cleanBaseName.slice(0, 200));
        }
      }

      if (rawContent.length > CHAR_LIMIT) {
        setInfoNotice(
          t("Đã nạp nội dung từ “{0}” và tự động giới hạn ở {1} ký tự đầu tiên.", file.name, CHAR_LIMIT.toLocaleString(locale)),
        );
      } else {
        setInfoNotice(
          t("Đã nạp thành công {0} ký tự từ tệp “{1}”.", truncated.length.toLocaleString(locale), file.name),
        );
      }
    } catch {
      setError(t("Không thể đọc nội dung tệp văn bản đã chọn."));
    } finally {
      event.target.value = "";
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValid || requestRef.current) return;

    const controller = new AbortController();
    requestRef.current = controller;

    setError("");
    setInfoNotice("");
    setLoading(true);

    try {
      const result = await requestJson<CreateStudySetResponse>("/api/study-sets", {
        method: "POST",
        signal: controller.signal,
        body: {
          title: title.trim(),
          description: description.trim() || undefined,
          sourceText: trimmedSource,
          duration: examDuration,
          difficulty,
          durationDays: roadmapDays,
        },
      });
      if (controller.signal.aborted || requestRef.current !== controller) return;
      setTitle("");
      setDescription("");
      setSourceText("");
      setExamDuration(30);
      setDifficulty("comprehensive");
      setRoadmapDays(30);
      if (textFileInputRef.current) textFileInputRef.current.value = "";
      setLoading(false);
      refreshOnReturnRef.current = true;
      router.refresh();
      onCreated?.();
      router.push(`/learn/quiz/${result.setId}`);
    } catch (err) {
      if (controller.signal.aborted || requestRef.current !== controller) return;
      if (err instanceof ApiClientError && err.code === "GENERATION_IN_PROGRESS") {
        setError(t("Tài liệu này đang được xử lý. Vui lòng thử lại sau ít phút."));
      } else {
        setError(toErrorMessage(err, t("Không thể tạo bộ đề. Vui lòng thử lại.")));
      }
    } finally {
      // A late response from an aborted request must not unlock a newer one.
      if (requestRef.current === controller) {
        requestRef.current = null;
        setLoading(false);
      }
    }
  };

  const formCard = (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-xl">{t("Thiết lập & Biên soạn bộ đề AI")}</CardTitle>
            <CardDescription className="mt-1">
              {t("AI tự động chia chủ đề kiến thức (Knowledge Nodes) và sinh 10–50 câu hỏi trắc nghiệm có giải thích chi tiết.")}
            </CardDescription>
          </div>
          <Badge variant="sky" icon={<Sparkles size={12} />}>
            SHA-256 Smart Cache
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-6">
          {error && <Alert tone="error" message={error} onDismiss={() => setError("")} />}
          {infoNotice && (
            <Alert
              tone="info"
              message={infoNotice}
              onDismiss={() => setInfoNotice("")}
            />
          )}

          {/* Title & Subject Description */}
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              id="title"
              label={t("Tiêu đề bộ đề")}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              required
              disabled={loading}
              placeholder={t("Ví dụ: Sinh học 12 — Cơ chế di truyền phân tử")}
              helperText={t("{0} / 200 ký tự", title.length)}
            />

            <Input
              id="study-set-description"
              label={t("Mô tả ngắn / Chủ đề môn học")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              disabled={loading}
              placeholder={t("Ví dụ: Trọng tâm ôn thi học kỳ I — Phiên mã & Dịch mã")}
              helperText={t("Tùy chọn · Định hướng AI phân nhóm chủ đề sát hơn")}
            />
          </div>

          {/* Source Text Area with Sample & .txt/.md Importer */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="sourceText" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {t("Tài liệu nguồn (tối đa")} {CHAR_LIMIT.toLocaleString(locale)} {t("ký tự)")}
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={textFileInputRef}
                  type="file"
                  accept=".txt,.md,text/plain,text/markdown"
                  disabled={loading}
                  onChange={(event) => void handleImportTextFile(event)}
                  className="sr-only"
                />

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loading}
                  leftIcon={<FileUp size={14} />}
                  onClick={() => textFileInputRef.current?.click()}
                >
                  {t("Đọc file .txt / .md")}
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={loading}
                  leftIcon={<FileText size={14} />}
                  onClick={handleInsertSample}
                >
                  {t("Chèn tài liệu mẫu")}
                </Button>
              </div>
            </div>

            <Textarea
              id="sourceText"
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              maxLength={CHAR_LIMIT}
              rows={compact ? 6 : 9}
              disabled={loading}
              placeholder={t("Dán nội dung giáo trình, bài giảng, tóm tắt chương học hoặc tải tệp .txt / .md từ máy tính…")}
            />

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  <strong className="font-semibold text-slate-700 dark:text-slate-300">
                    {charCount.toLocaleString(locale)}
                  </strong>{" "}
                  / {CHAR_LIMIT.toLocaleString(locale)} {t("ký tự")}
                </span>
                <Badge variant={lengthBadge.variant} size="sm">
                  {t(lengthBadge.label)}
                </Badge>
              </div>

              {trimmedSource.length >= MIN_CHARS && (
                <span className="font-medium text-primary">
                  {t("Dự kiến sinh")} {estimatedMin}–{estimatedMax} {t("câu hỏi")}
                </span>
              )}
            </div>
          </div>

          {/* Exam Settings: Duration (15p/30p/45p/60p) + Difficulty */}
          <div className="grid gap-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-800/60 p-4 sm:p-5">
            <fieldset disabled={loading}>
              <legend className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                <Clock size={16} className="text-primary" aria-hidden="true" />
                {t("Thời gian làm bài mục tiêu")}
              </legend>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {EXAM_DURATIONS.map((item) => {
                  const active = examDuration === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setExamDuration(item.value)}
                      className={cn(
                        "flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition",
                        active
                          ? "border-primary bg-primary-tint text-primary-hover shadow-2xs"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-orange-300 dark:hover:border-orange-800",
                      )}
                    >
                      <span className="text-sm font-bold">{t(item.label)}</span>
                      <span className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{t(item.hint)}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset disabled={loading}>
              <legend className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                <Gauge size={16} className="text-primary" aria-hidden="true" />
                {t("Mức độ câu hỏi AI biên soạn")}
              </legend>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                {DIFFICULTY_OPTIONS.map((item) => {
                  const active = difficulty === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDifficulty(item.value)}
                      className={cn(
                        "flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition",
                        active
                          ? "border-primary bg-primary-tint text-primary-hover shadow-2xs"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-orange-300 dark:hover:border-orange-800",
                      )}
                    >
                      <span className="text-sm font-bold">{t(item.label)}</span>
                      <span className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                        {t(item.description)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset disabled={loading}>
              <legend className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                <CalendarRange size={16} className="text-primary" aria-hidden="true" />
                {t("Lộ trình nhắc ôn ngắt quãng (Spaced Repetition)")}
              </legend>
              <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {ROADMAP_DAYS.map((item) => {
                  const active = roadmapDays === item.value;
                  return (
                    <label
                      key={item.value}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition",
                        active
                          ? "border-primary bg-white dark:bg-slate-900 text-primary shadow-2xs"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-orange-300 dark:hover:border-orange-800",
                      )}
                    >
                      <input
                        type="radio"
                        name="roadmapDays"
                        value={item.value}
                        checked={active}
                        onChange={() => setRoadmapDays(item.value)}
                        disabled={loading}
                        className="size-3.5 accent-orange-600"
                      />
                      <span>{t(item.label)}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={!isValid}
            isLoading={loading}
            leftIcon={<Sparkles size={18} />}
          >
            {loading
              ? t("AI đang phân tích tài liệu & tạo bộ câu hỏi…")
              : t("Tạo Bộ Đề Trắc Nghiệm")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );

  if (compact || hideAuthorCard) {
    return formCard;
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
      {/* Left Column: Study Set Creation Form */}
      <div>{formCard}</div>

      {/* Right Column: Sticky Student Author Card + AI Creation Tips */}
      <aside className="space-y-5 lg:sticky lg:top-24">
        <StudentAuthorCard profile={profile} />

        <Card className="border-orange-100 dark:border-orange-800 bg-primary-tint/50">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-white">
                <Lightbulb size={16} aria-hidden="true" />
              </span>
              <CardTitle className="text-base">{t("Mẹo tạo đề chuẩn AI")}</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2
                  size={15}
                  className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-300"
                  aria-hidden="true"
                />
                <span>
                  <strong>{t("Độ dài vàng 800 – 5.000 ký tự")}</strong> {t("giúp AI bóc tách các chủ đề thành Cây Tri Thức sắc nét nhất.")}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  size={15}
                  className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-300"
                  aria-hidden="true"
                />
                <span>
                  {t("Giữ nguyên các tiêu đề chương/mục, khái niệm in đậm, số liệu hoặc công thức quan trọng.")}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  size={15}
                  className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-300"
                  aria-hidden="true"
                />
                <span>
                  {t("Có thể xuất ghi chú từ Notion / Obsidian ra file")} <code>.md</code> {t("hoặc")} <code>.txt</code> {t("để nạp thẳng trong 1 giây.")}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  size={15}
                  className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-300"
                  aria-hidden="true"
                />
                <span>
                  {t("Chọn mức")} <strong>{t("Vận dụng")}</strong> {t("hoặc")} <strong>{t("Tổng hợp")}</strong> {t("để rèn phản xạ tư duy sâu cho Đấu trường 60s.")}
                </span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
