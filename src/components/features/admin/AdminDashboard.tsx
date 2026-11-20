"use client";

import { useLanguage } from "@/lib/i18n";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CircleAlert,
  Eye,
  Flame,
  GraduationCap,
  ListChecks,
  LoaderCircle,
  Palette,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import { z } from "zod";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Brand, notifyBrandingUpdated } from "@/components/ui/Brand";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { ImageUploadTrigger } from "@/components/features/profile/ImageUploadTrigger";
import type {
  AdminQuestion,
  AdminReportsResponse,
  AdminSetDetail,
  AdminSetsResponse,
  AdminSummary,
  AdminUsersResponse,
  SiteSettings,
} from "@/types/admin";

async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...options,
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const body: unknown = await response.json();
  if (!response.ok) {
    const error = z.object({ message: z.string() }).safeParse(body);
    throw new Error(error.success ? error.data.message : "Không thể xử lý yêu cầu.");
  }
  return body as T;
}

const dateLabel = (date: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "medium",
  }).format(new Date(date));

const statusLabel = (status: string) =>
  ({
    READY: "Sẵn sàng",
    PENDING: "Đang tạo",
    FAILED: "Tạo thất bại",
    OPEN: "Chờ xử lý",
    RESOLVED: "Đã giải quyết",
    DISMISSED: "Đã bỏ qua",
  })[status] ?? status;

type Tab = "users" | "sets" | "reports" | "branding";

function QuestionEditor({
  question,
  busy,
  onSave,
}: {
  question: AdminQuestion;
  busy: boolean;
  onSave: (data: AdminQuestion) => void;
}) {
  const { t } = useLanguage();
  const [draft, setDraft] = useState(question);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave(draft);
  }
  return (
    <form onSubmit={submit} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
      <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-300">
        {draft.topicName} · {question.isVerified ? t("Đã duyệt") : t("Chưa duyệt")}
      </p>
      <label className="form-label" htmlFor={`q-${draft.id}`}>
        {t("Nội dung câu hỏi")}
      </label>
      <textarea
        id={`q-${draft.id}`}
        value={draft.questionText}
        onChange={(event) => setDraft({ ...draft, questionText: event.target.value })}
        required
        maxLength={2000}
        rows={3}
        className="form-input resize-y"
        disabled={busy}
      />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {draft.options.map((option, index) => (
          <div key={index}>
            <label className="form-label" htmlFor={`${draft.id}-${index}`}>
              {t("Đáp án")} {"ABCD"[index]}
            </label>
            <input
              id={`${draft.id}-${index}`}
              value={option}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  options: draft.options.map((value, i) =>
                    i === index ? event.target.value : value,
                  ),
                })
              }
              required
              maxLength={1000}
              className="form-input"
              disabled={busy}
            />
          </div>
        ))}
      </div>
      <label className="form-label mt-4" htmlFor={`correct-${draft.id}`}>
        {t("Đáp án đúng")}
      </label>
      <select
        id={`correct-${draft.id}`}
        value={draft.correctAnswer}
        onChange={(event) =>
          setDraft({ ...draft, correctAnswer: Number(event.target.value) })
        }
        className="form-input"
        disabled={busy}
      >
        {draft.options.map((_, index) => (
          <option key={index} value={index}>
            {t("Đáp án")} {"ABCD"[index]}
          </option>
        ))}
      </select>
      <label className="form-label mt-4" htmlFor={`explain-${draft.id}`}>
        {t("Giải thích")}
      </label>
      <textarea
        id={`explain-${draft.id}`}
        value={draft.explanation ?? ""}
        onChange={(event) => setDraft({ ...draft, explanation: event.target.value })}
        maxLength={3000}
        rows={2}
        className="form-input resize-y"
        disabled={busy}
      />
      <button className="button-primary mt-4" disabled={busy} type="submit">
        {busy ? t("Đang lưu…") : t("Lưu và duyệt câu hỏi")}
      </button>
    </form>
  );
}

function BrandingSettingsPanel({
  settings,
  onSaved,
}: {
  settings: SiteSettings;
  onSaved: (updated: SiteSettings) => void;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const [siteName, setSiteName] = useState(settings.siteName);
  const [tagline, setTagline] = useState(settings.tagline ?? "");
  const [logoUrl, setLogoUrl] = useState<string | null>(settings.logoUrl);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [panelError, setPanelError] = useState("");
  const [panelSuccess, setPanelSuccess] = useState("");

  const effectiveLogo = logoPreview ?? logoUrl;
  const effectiveSiteName = siteName.trim() || "Reflex Memory";
  const effectiveTagline = tagline.trim() || t("Học vững, phản xạ nhanh");

  const handleReset = () => {
    setSiteName(settings.siteName);
    setTagline(settings.tagline ?? "");
    setLogoUrl(settings.logoUrl);
    setLogoPreview(null);
    setPanelError("");
    setPanelSuccess("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const trimmedName = siteName.trim();
    if (!trimmedName) {
      setPanelError(t("Tên trang web không được để trống."));
      return;
    }

    setSaving(true);
    setPanelError("");
    setPanelSuccess("");

    try {
      const updated = await api<SiteSettings>("/api/admin/settings", {
        method: "PATCH",
        body: JSON.stringify({
          siteName: trimmedName,
          logoUrl: logoUrl?.trim() ? logoUrl.trim() : null,
          tagline: tagline.trim() ? tagline.trim() : null,
        }),
      });
      notifyBrandingUpdated(updated);
      onSaved(updated);
      setPanelSuccess(t("Đã lưu cấu hình thương hiệu và đồng bộ Logo trên toàn hệ thống!"));
      router.refresh();
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : t("Không thể cập nhật cấu hình thương hiệu."),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-6 grid min-w-0 w-full grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Form Card */}
      <Card className="min-w-0 wrap-anywhere lg:col-span-6 [&>div]:px-4 sm:[&>div]:px-6">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Palette size={18} className="text-primary" aria-hidden="true" />
            <CardTitle>{t("Nhận diện thương hiệu & Logo")}</CardTitle>
          </div>
          <CardDescription>
            {t("Tùy chỉnh Logo, Tên học viện và Khẩu hiệu hiển thị đồng bộ tại Trang chủ, Đăng nhập, Không gian học tập và Quản trị.")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5">
            {panelError && (
              <Alert
                tone="error"
                message={panelError}
                onDismiss={() => setPanelError("")}
              />
            )}
            {panelSuccess && (
              <Alert
                tone="success"
                message={panelSuccess}
                onDismiss={() => setPanelSuccess("")}
              />
            )}

            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/70 p-4">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Logo trang web</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t("Hỗ trợ PNG nền trong suốt, WebP hoặc JPEG (tối đa 5MB, tự động tối ưu kích thước chuẩn).")}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <ImageUploadTrigger
                  uploadType="logo"
                  variant="outline"
                  label={t("Tải logo mới lên")}
                  disabled={saving}
                  onPreviewChange={setLogoPreview}
                  onUploaded={(uploadedUrl) => {
                    setLogoUrl(uploadedUrl);
                    setPanelSuccess(t("Đã tải tệp logo lên. Nhấn “Lưu thương hiệu” để áp dụng toàn trang."));
                  }}
                  onError={setPanelError}
                />

                {(logoUrl || logoPreview) && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={saving}
                    leftIcon={<RotateCcw size={14} />}
                    onClick={() => {
                      setLogoUrl(null);
                      setLogoPreview(null);
                    }}
                  >
                    {t("Dùng biểu tượng mặc định")}
                  </Button>
                )}
              </div>

              <div className="mt-4">
                <Input
                  label={t("Hoặc nhập đường dẫn URL Logo")}
                  value={logoUrl ?? ""}
                  onChange={(e) => setLogoUrl(e.target.value || null)}
                  disabled={saving}
                  placeholder={t("https://example.com/logo.png hoặc /uploads/logo/...")}
                />
              </div>
            </div>

            <Input
              label={t("Tên trang web (Site Name)")}
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              maxLength={100}
              required
              disabled={saving}
              placeholder="Reflex Memory"
              helperText={t("{0} / 100 ký tự", siteName.length)}
            />

            <Input
              label={t("Khẩu hiệu (Tagline)")}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              maxLength={200}
              disabled={saving}
              placeholder={t("Học vững, phản xạ nhanh")}
              helperText={t("{0} / 200 ký tự", tagline.length)}
            />

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 dark:border-slate-800 pt-4">
              <Button
                type="button"
                variant="ghost"
                disabled={saving}
                onClick={handleReset}
              >
                {t("Đặt lại bản nháp")}
              </Button>
              <Button type="submit" variant="primary" isLoading={saving}>
                {t("Lưu thương hiệu")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Right Live Preview Card */}
      <Card className="min-w-0 wrap-anywhere lg:col-span-6 [&>div]:px-4 sm:[&>div]:px-6">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Eye size={18} className="text-primary" aria-hidden="true" />
              <CardTitle>{t("Xem trước trực tiếp (Live Preview)")}</CardTitle>
            </div>
            <Badge variant="sky" dot>
              {t("Thời gian thực")}
            </Badge>
          </div>
          <CardDescription>
            {t("Mô phỏng giao diện thanh điều hướng Học viên và Trang chủ trước khi xuất bản.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Student Header Preview */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-background">
            <div className="border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-100/80 dark:bg-slate-800/80 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t("Header Không gian học tập (/learn)")}
            </div>
            <div className="border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 px-4 py-3.5 backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="pointer-events-none min-w-0 max-w-full">
                  <Brand
                    className="min-w-0 max-w-full whitespace-normal [&>span:last-child]:min-w-0"
                    siteName={effectiveSiteName}
                    logoUrl={effectiveLogo}
                    tagline={effectiveTagline}
                    disableAutoFetch
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <Flame size={14} className="text-orange-500 dark:text-orange-300" aria-hidden="true" /> 12
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white">
                    <Timer size={13} aria-hidden="true" /> {t("Đấu Trường 60s")}
                  </span>
                  <Avatar name="Minh Anh" size="sm" />
                </div>
              </div>
            </div>
            <div className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-300">
                {effectiveTagline}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t("Giao diện đồng bộ tức thì cho mọi học viên ngay sau khi bấm lưu.")}
              </p>
            </div>
          </div>

          {/* Landing & Auth Brand Preview */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/80 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t("Trang chủ & Kèm khẩu hiệu")}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="pointer-events-none min-w-0 max-w-full">
                <Brand
                  className="min-w-0 max-w-full whitespace-normal [&>span:last-child]:min-w-0"
                  siteName={effectiveSiteName}
                  logoUrl={effectiveLogo}
                  tagline={effectiveTagline}
                  showTagline
                  disableAutoFetch
                />
              </div>
              <span className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t("Đăng nhập")}
              </span>
            </div>
            <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 px-4 py-2.5 text-xs text-slate-400">
              {effectiveSiteName} · {effectiveTagline}.
            </div>
          </div>

          {settings.updatedBy && (
            <p className="text-xs text-slate-400">
              {t("Lần lưu gần nhất:")} {dateLabel(settings.updatedAt)}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function AdminDashboard() {
  const { t, locale } = useLanguage();
  const [tab, setTab] = useState<Tab>("users");
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [users, setUsers] = useState<AdminUsersResponse | null>(null);
  const [sets, setSets] = useState<AdminSetsResponse | null>(null);
  const [reports, setReports] = useState<AdminReportsResponse | null>(null);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchDraft, setSearchDraft] = useState("");
  const [filter, setFilter] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [detail, setDetail] = useState<AdminSetDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: "user" | "set"; id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  async function confirmDelete() {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    setBusy(true);
    setDeleteError("");
    setNotice("");
    try {
      const isUser = deleteTarget.kind === "user";
      await api(isUser ? "/api/admin/users" : "/api/admin/study-sets", {
        method: "DELETE",
        body: JSON.stringify(isUser ? { userId: deleteTarget.id } : { setId: deleteTarget.id }),
      });
      setDeleteTarget(null);
      setDetail(null);
      setNotice(isUser ? "Đã xóa tài khoản và dữ liệu liên quan." : "Đã xóa học liệu và dữ liệu liên quan.");
      // Reload all counts: deleting an account can also remove sets, questions and reports.
      setPage(1);
      setRefresh((value) => value + 1);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Không thể xóa dữ liệu. Vui lòng thử lại.");
    } finally {
      setIsDeleting(false);
      setBusy(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ page: String(page), limit: "20", search });
      if (filter && (tab === "sets" || tab === "users" || tab === "reports")) {
        params.set(tab === "sets" ? "official" : "status", filter);
      }
      try {
        if (tab === "users") {
          const data = await api<AdminUsersResponse>(`/api/admin/users?${params}`, {
            signal: controller.signal,
          });
          if (!controller.signal.aborted) {
            setUsers(data);
            setSummary(data.summary);
          }
        } else if (tab === "branding") {
          const [counts, branding] = await Promise.all([
            api<AdminUsersResponse>("/api/admin/users?limit=1", {
              signal: controller.signal,
            }),
            api<SiteSettings>("/api/admin/settings", {
              signal: controller.signal,
            }),
          ]);
          if (!controller.signal.aborted) {
            setSummary(counts.summary);
            setSiteSettings(branding);
          }
        } else {
          const [counts, data] = await Promise.all([
            api<AdminUsersResponse>("/api/admin/users?limit=1", {
              signal: controller.signal,
            }),
            tab === "sets"
              ? api<AdminSetsResponse>(`/api/admin/study-sets?${params}`, {
                  signal: controller.signal,
                })
              : api<AdminReportsResponse>(`/api/admin/reports?${params}`, {
                  signal: controller.signal,
                }),
          ]);
          if (!controller.signal.aborted) {
            setSummary(counts.summary);
            if ("sets" in data) setSets(data);
            else setReports(data);
          }
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Không thể tải dữ liệu.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [tab, page, search, filter, refresh]);

  async function loadDetail(setId: string) {
    setDetailLoading(true);
    setError("");
    try {
      const data = await api<AdminSetsResponse>(
        `/api/admin/study-sets?setId=${encodeURIComponent(setId)}&limit=1`,
      );
      setDetail(data.detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Không thể tải câu hỏi."));
    } finally {
      setDetailLoading(false);
    }
  }

  async function mutate(
    path: string,
    method: "PATCH" | "DELETE",
    body: unknown,
    success: string,
    editedSetId?: string,
  ) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api(path, { method, body: JSON.stringify(body) });
      setNotice(success);
      setRefresh((value) => value + 1);
      if (editedSetId) await loadDetail(editedSetId);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Thao tác thất bại."));
    } finally {
      setBusy(false);
    }
  }

  function changeTab(next: Tab) {
    setTab(next);
    setPage(1);
    setSearch("");
    setSearchDraft("");
    setFilter("");
    setDetail(null);
    setNotice("");
    setError("");
  }

  const data =
    tab === "users" ? users : tab === "sets" ? sets : tab === "reports" ? reports : null;
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / 20));
  const cards = [
    {
      label: t("Học viên"),
      value: summary?.students,
      Icon: GraduationCap,
      color: "bg-orange-50 dark:bg-orange-950 text-orange-600 dark:text-orange-300",
    },
    {
      label: t("Bộ học liệu"),
      value: summary?.studySets,
      Icon: BookOpen,
      color: "bg-orange-50 dark:bg-orange-950 text-orange-600 dark:text-orange-300",
    },
    {
      label: t("Câu hỏi"),
      value: summary?.questions,
      Icon: ListChecks,
      color: "bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-300",
    },
    {
      label: t("Báo lỗi cần xử lý"),
      value: summary?.openReports,
      Icon: CircleAlert,
      color: "bg-orange-50 dark:bg-orange-950 text-orange-600 dark:text-orange-300",
    },
  ];

  return (
    <section className="min-w-0 w-full">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">
            <ShieldCheck size={15} aria-hidden="true" /> {t("TRUNG TÂM QUẢN TRỊ")}
          </span>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">{t("Tổng quan học viện")}</h1>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            {t("Quản lý học viên, chăm chút học liệu, lắng nghe phản hồi và tùy chỉnh thương hiệu.")}
          </p>
        </div>
        <button
          onClick={() => setRefresh((value) => value + 1)}
          disabled={loading || busy}
          className="admin-button"
        >
          <RefreshCw size={16} aria-hidden="true" /> {t("Làm mới")}
        </button>
      </div>

      <div className="mt-8 grid min-w-0 w-full grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {cards.map(({ label, value, Icon, color }) => (
          <article key={label} className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-5">
            <span className={`inline-flex rounded-xl p-2.5 ${color}`}>
              <Icon size={22} aria-hidden="true" />
            </span>
            <p className="mt-4 min-w-0 wrap-anywhere text-2xl font-semibold tracking-tight sm:text-3xl">
              {value?.toLocaleString(locale) ?? "—"}
            </p>
            <h2 className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">{label}</h2>
          </article>
        ))}
      </div>

      <div
        className="mt-9 flex min-w-0 w-full gap-2 overflow-x-auto overscroll-x-contain whitespace-nowrap border-b border-slate-200 dark:border-slate-800 pb-3 motion-safe:scroll-smooth"
        role="tablist"
        aria-label={t("Phân hệ quản trị")}
      >
        {(
          [
            { id: "users", label: t("Tài khoản học viên") },
            { id: "sets", label: t("Kho học liệu") },
            { id: "reports", label: t("Báo lỗi học viên") },
            { id: "branding", label: t("Thương hiệu & Logo") },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            role="tab"
            aria-selected={tab === item.id}
            aria-controls={`panel-${item.id}`}
            id={`tab-${item.id}`}
            onClick={() => changeTab(item.id)}
            className={`shrink-0 rounded-xl px-4 py-3 text-sm font-semibold transition ${
              tab === item.id
                ? "bg-orange-600 text-white"
                : "text-slate-500 dark:text-slate-400 hover:bg-orange-50 dark:hover:bg-orange-950"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="min-w-0 w-full" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab !== "branding" && (
          <div className="my-5 flex min-w-0 w-full flex-col justify-between gap-3 sm:flex-row">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setPage(1);
                setSearch(searchDraft);
              }}
              className="flex min-w-0 w-full flex-1 gap-2"
            >
              <label className="relative min-w-0 flex-1">
                <span className="sr-only">{t("Tìm kiếm")}</span>
                <Search
                  size={17}
                  className="absolute left-3 top-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  value={searchDraft}
                  onChange={(event) => setSearchDraft(event.target.value)}
                  maxLength={120}
                  placeholder={
                    tab === "users"
                      ? t("Tên hoặc email học viên…")
                      : tab === "sets"
                        ? t("Tên bộ học liệu…")
                        : t("Nội dung hoặc email báo lỗi…")
                  }
                  className="form-input pl-10"
                />
              </label>
              <button className="admin-button" type="submit" disabled={loading}>
                {t("Tìm")}
              </button>
            </form>
            <label className="min-w-0 w-full sm:w-auto">
              <span className="sr-only">{t("Lọc trạng thái")}</span>
              <select
                className="form-input min-w-0 w-full"
                value={filter}
                onChange={(event) => {
                  setFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">{t("Tất cả trạng thái")}</option>
                {tab === "users" ? (
                  <>
                    <option value="ACTIVE">{t("Đang hoạt động")}</option>
                    <option value="BLOCKED">{t("Đã khóa")}</option>
                  </>
                ) : tab === "sets" ? (
                  <>
                    <option value="true">{t("Official")}</option>
                    <option value="false">{t("Cá nhân")}</option>
                  </>
                ) : (
                  <>
                    <option value="OPEN">{t("Chờ xử lý")}</option>
                    <option value="RESOLVED">{t("Đã giải quyết")}</option>
                    <option value="DISMISSED">{t("Đã bỏ qua")}</option>
                  </>
                )}
              </select>
            </label>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="my-4 rounded-xl border border-red-100 dark:border-red-800 bg-red-50 dark:bg-red-950 p-4 text-sm text-red-700 dark:text-red-300"
          >
            {error}{" "}
            <button
              onClick={() => setRefresh((value) => value + 1)}
              className="ml-2 underline"
            >
              {t("Thử lại")}
            </button>
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="my-4 rounded-xl border border-emerald-100 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950 p-4 text-sm text-emerald-700 dark:text-emerald-300"
          >
            {t(notice)}
          </p>
        )}

        {loading ? (
          <div
            role="status"
            className="flex items-center justify-center gap-3 py-20 text-slate-500 dark:text-slate-400"
          >
            <LoaderCircle size={20} className="animate-spin" aria-hidden="true" /> {t("Đang tải dữ liệu…")}
          </div>
        ) : tab === "branding" ? (
          siteSettings && (
            <BrandingSettingsPanel
              key={siteSettings.updatedAt}
              settings={siteSettings}
              onSaved={setSiteSettings}
            />
          )
        ) : (
          <>
            {tab === "users" && (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>{t("Học viên")}</th>
                      <th>{t("Cấp độ / XP")}</th>
                      <th>{t("Ngày đăng ký")}</th>
                      <th>{t("Trạng thái")}</th>
                      <th>{t("Thao tác")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users?.users.map((student) => (
                      <tr key={student.id}>
                        <td data-label={t("Học viên")}>
                          <p className="wrap-anywhere font-semibold text-slate-800 dark:text-slate-100">{student.name}</p>
                          <p className="mt-1 break-all text-xs text-slate-500 dark:text-slate-400">{student.email}</p>
                        </td>
                        <td data-label={t("Cấp độ / XP")}>
                          Lv {student.level}
                          <span className="mt-1 block text-xs text-slate-400">
                            {student.xp} XP
                          </span>
                        </td>
                        <td data-label={t("Ngày đăng ký")}>{dateLabel(student.createdAt)}</td>
                        <td data-label={t("Trạng thái")}>
                          <span
                            className={`admin-badge ${
                              student.status === "ACTIVE"
                                ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                                : "bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300"
                            }`}
                          >
                            {student.status === "ACTIVE" ? t("Đang hoạt động") : t("Đã khóa")}
                          </span>
                        </td>
                        <td data-label={t("Thao tác")}>
                          <div className="flex items-center gap-2">
                          <button
                            disabled={busy}
                            className="admin-button min-w-0 flex-1 px-2 md:flex-none md:whitespace-nowrap md:px-3"
                            onClick={() =>
                              void mutate(
                                "/api/admin/users",
                                "PATCH",
                                {
                                  userId: student.id,
                                  status: student.status === "ACTIVE" ? "BLOCKED" : "ACTIVE",
                                },
                                t("Đã cập nhật trạng thái học viên."),
                              )
                            }
                          >
                            {student.status === "ACTIVE" ? t("Khóa tài khoản") : t("Mở khóa")}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            className="inline-flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1 rounded-xl border border-red-300 px-2 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950 md:flex-none md:gap-2 md:whitespace-nowrap md:px-3"
                            onClick={() => {
                              setDeleteError("");
                              setDeleteTarget({ kind: "user", id: student.id, name: student.name });
                            }}
                          >
                            <Trash2 size={16} className="shrink-0" aria-hidden="true" />
                            {t("Xóa tài khoản")}
                          </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === "sets" && (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>{t("Học liệu")}</th>
                      <th>{t("Câu hỏi")}</th>
                      <th>{t("Trạng thái")}</th>
                      <th>{t("Official")}</th>
                      <th>{t("Thao tác")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sets?.sets.map((set) => (
                      <tr key={set.id}>
                        <td data-label={t("Học liệu")}>
                          <p className="whitespace-normal wrap-anywhere font-semibold text-slate-800 dark:text-slate-100 md:max-w-xs">
                            {set.title}
                          </p>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {set.creatorName} · {dateLabel(set.createdAt)}
                          </p>
                        </td>
                        <td data-label={t("Câu hỏi")}>{set.questionCount}</td>
                        <td data-label={t("Trạng thái")}>
                          <span className="admin-badge bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {t(statusLabel(set.status))}
                          </span>
                        </td>
                        <td data-label={t("Official")}>
                          <button
                            className={`admin-button ${
                              set.isOfficial
                                ? "border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950 text-orange-700 dark:text-orange-300"
                                : ""
                            }`}
                            disabled={busy || set.status !== "READY"}
                            onClick={() =>
                              void mutate(
                                "/api/admin/study-sets",
                                "PATCH",
                                {
                                  action: "official",
                                  setId: set.id,
                                  isOfficial: !set.isOfficial,
                                },
                                t("Đã cập nhật kho Official."),
                              )
                            }
                          >
                            {set.isOfficial ? t("★ Official · Tắt") : t("Bật Official")}
                          </button>
                        </td>
                        <td data-label={t("Thao tác")}>
                          <div className="flex flex-wrap gap-2 md:flex-nowrap">
                            <button
                              className="admin-button md:whitespace-nowrap"
                              disabled={busy || detailLoading}
                              onClick={() => void loadDetail(set.id)}
                            >
                              {t("Sửa câu hỏi")}
                            </button>
                            <button
                              type="button"
                              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-red-300 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950 md:whitespace-nowrap"
                              disabled={busy || set.status === "PENDING"}
                              onClick={() => {
                                setDeleteError("");
                                setDeleteTarget({ kind: "set", id: set.id, name: set.title });
                              }}
                            >
                              <Trash2 size={16} aria-hidden="true" />
                              {t("Xóa học liệu")}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === "reports" && (
              <div className="space-y-4">
                {reports?.reports.map((report) => (
                  <article
                    key={report.id}
                    className="min-w-0 wrap-anywhere rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{report.setTitle}</p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {report.userName} · {report.userEmail} ·{" "}
                          {dateLabel(report.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`admin-badge h-fit ${
                          report.status === "OPEN"
                            ? "bg-orange-50 dark:bg-orange-950 text-orange-700 dark:text-orange-300"
                            : "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                        }`}
                      >
                        {t(statusLabel(report.status))}
                      </span>
                    </div>
                    <p className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 dark:bg-slate-800 p-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
                      {report.questionText}
                    </p>
                    <p className="mt-4 whitespace-pre-wrap text-sm leading-6">
                      <span className="font-semibold">{t("Báo lỗi:")} </span>
                      {report.reason}
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <button
                        disabled={detailLoading || busy}
                        className="admin-button"
                        onClick={() => void loadDetail(report.setId)}
                      >
                        {t("Xem và sửa câu hỏi")}
                      </button>
                      {report.status !== "RESOLVED" && (
                        <button
                          disabled={busy}
                          className="button-primary"
                          onClick={() =>
                            void mutate(
                              "/api/admin/reports",
                              "PATCH",
                              { reportId: report.id, status: "RESOLVED" },
                              t("Đã đánh dấu báo lỗi được giải quyết."),
                            )
                          }
                        >
                          {t("Đánh dấu đã giải quyết")}
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}

            {data?.total === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-16 text-center">
                <Search
                  size={28}
                  className="mx-auto text-slate-300"
                  aria-hidden="true"
                />
                <p className="mt-4 font-medium">{t("Chưa có dữ liệu phù hợp")}</p>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  {t("Thử tìm kiếm khác hoặc thay đổi bộ lọc.")}
                </p>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500 dark:text-slate-400">
              <p>
                {data?.total ?? 0} {t("kết quả · Trang")} {page}/{totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  disabled={page <= 1 || busy}
                  onClick={() => setPage(page - 1)}
                  className="admin-button"
                >
                  {t("Trước")}
                </button>
                <button
                  disabled={page >= totalPages || busy}
                  onClick={() => setPage(page + 1)}
                  className="admin-button"
                >
                  {t("Tiếp")}
                </button>
              </div>
            </div>
          </>
        )}

        {detailLoading && (
          <p role="status" className="mt-8 text-sm text-slate-500 dark:text-slate-400">
            {t("Đang tải nội dung câu hỏi…")}
          </p>
        )}
        {detail && !detailLoading && tab !== "branding" && (
          <section className="mt-10 border-t border-slate-200 dark:border-slate-800 pt-8">
            <div className="mb-6 flex min-w-0 items-center justify-between gap-4">
              <div className="min-w-0 wrap-anywhere">
                <p className="eyebrow">{t("BIÊN TẬP HỌC LIỆU")}</p>
                <h2 className="mt-2 text-xl font-semibold">{detail.title}</h2>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  {t("Thay đổi áp dụng cho phiên quiz mới. Phiên đang làm giữ nguyên đáp án lúc bắt đầu.")}
                </p>
              </div>
              <button
                className="admin-button"
                onClick={() => setDetail(null)}
                aria-label={t("Đóng trình sửa câu hỏi")}
              >
                <X size={17} />
              </button>
            </div>
            <div className="space-y-4">
              {detail.questions.length ? (
                detail.questions.map((question) => (
                  <QuestionEditor
                    key={`${question.id}-${refresh}`}
                    question={question}
                    busy={busy}
                    onSave={(draft) =>
                      void mutate(
                        "/api/admin/study-sets",
                        "PATCH",
                        {
                          action: "question",
                          questionId: draft.id,
                          questionText: draft.questionText,
                          options: draft.options,
                          correctAnswer: draft.correctAnswer,
                          explanation: draft.explanation,
                        },
                        t("Đã lưu câu hỏi."),
                        detail.id,
                      )
                    }
                  />
                ))
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">{t("Bộ đề chưa có câu hỏi.")}</p>
              )}
            </div>
          </section>
        )}
      </div>
      <Modal
        className="min-w-0 wrap-anywhere"
        open={deleteTarget !== null}
        onClose={() => { if (!isDeleting) setDeleteTarget(null); }}
        title={t(deleteTarget?.kind === "user" ? "Xóa tài khoản" : "Xóa học liệu")}
        description={t("Xác nhận xóa vĩnh viễn “{0}”?", deleteTarget?.name ?? "")}
        closeOnBackdrop={!isDeleting}
        closeOnEscape={!isDeleting}
        showCloseButton={!isDeleting}
        footer={
          <>
            <button type="button" className="admin-button" disabled={isDeleting} onClick={() => setDeleteTarget(null)}>
              {t("Hủy thao tác xóa")}
            </button>
            <button type="button" disabled={isDeleting} onClick={() => void confirmDelete()}
              className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 disabled:opacity-50 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
              {isDeleting ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Trash2 size={16} aria-hidden="true" />}
              {t(isDeleting ? "Đang xóa dữ liệu…" : "Xác nhận xóa vĩnh viễn")}
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {t(deleteTarget?.kind === "user"
            ? "Tài khoản, phiên đăng nhập, lịch sử học và toàn bộ học liệu do học viên tạo cùng dữ liệu liên quan sẽ bị xóa vĩnh viễn. Không thể hoàn tác."
            : "Học liệu, câu hỏi, nút kiến thức, tiến độ, lịch sử trả lời, phiên quiz và báo lỗi liên quan của mọi học viên sẽ bị xóa vĩnh viễn. Không thể hoàn tác.")}
        </p>
        {deleteError && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">{t(deleteError)}</p>}
      </Modal>
    </section>
  );
}
