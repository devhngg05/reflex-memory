"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { BookOpen, CircleAlert, GraduationCap, ListChecks, LoaderCircle, RefreshCw, Search, ShieldCheck, X } from "lucide-react";
import { z } from "zod";
import type { AdminQuestion, AdminReportsResponse, AdminSetDetail, AdminSetsResponse, AdminSummary, AdminUsersResponse } from "@/types/admin";

async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, { ...options, cache: "no-store", headers: { "Content-Type": "application/json", ...options.headers } });
  const body: unknown = await response.json();
  if (!response.ok) {
    const error = z.object({ message: z.string() }).safeParse(body);
    throw new Error(error.success ? error.data.message : "Không thể xử lý yêu cầu.");
  }
  return body as T;
}
const dateLabel = (date: string) => new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "medium" }).format(new Date(date));
const statusLabel = (status: string) => ({ READY: "Sẵn sàng", PENDING: "Đang tạo", FAILED: "Tạo thất bại", OPEN: "Chờ xử lý", RESOLVED: "Đã giải quyết", DISMISSED: "Đã bỏ qua" })[status] ?? status;

type Tab = "users" | "sets" | "reports";

function QuestionEditor({ question, busy, onSave }: { question: AdminQuestion; busy: boolean; onSave: (data: AdminQuestion) => void }) {
  const [draft, setDraft] = useState(question);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave(draft);
  }
  return (
    <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-violet-600">{draft.topicName} · {question.isVerified ? "Đã duyệt" : "Chưa duyệt"}</p>
      <label className="form-label" htmlFor={`q-${draft.id}`}>Nội dung câu hỏi</label>
      <textarea id={`q-${draft.id}`} value={draft.questionText} onChange={(event) => setDraft({ ...draft, questionText: event.target.value })} required maxLength={2000} rows={3} className="form-input resize-y" disabled={busy} />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {draft.options.map((option, index) => <div key={index}><label className="form-label" htmlFor={`${draft.id}-${index}`}>Đáp án {"ABCD"[index]}</label><input id={`${draft.id}-${index}`} value={option} onChange={(event) => setDraft({ ...draft, options: draft.options.map((value, i) => i === index ? event.target.value : value) })} required maxLength={1000} className="form-input" disabled={busy} /></div>)}
      </div>
      <label className="form-label mt-4" htmlFor={`correct-${draft.id}`}>Đáp án đúng</label>
      <select id={`correct-${draft.id}`} value={draft.correctAnswer} onChange={(event) => setDraft({ ...draft, correctAnswer: Number(event.target.value) })} className="form-input" disabled={busy}>{draft.options.map((_, index) => <option key={index} value={index}>Đáp án {"ABCD"[index]}</option>)}</select>
      <label className="form-label mt-4" htmlFor={`explain-${draft.id}`}>Giải thích</label>
      <textarea id={`explain-${draft.id}`} value={draft.explanation ?? ""} onChange={(event) => setDraft({ ...draft, explanation: event.target.value })} maxLength={3000} rows={2} className="form-input resize-y" disabled={busy} />
      <button className="button-primary mt-4" disabled={busy} type="submit">{busy ? "Đang lưu…" : "Lưu và duyệt câu hỏi"}</button>
    </form>
  );
}

export function AdminDashboard() {
  const [tab, setTab] = useState<Tab>("users");
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [users, setUsers] = useState<AdminUsersResponse | null>(null);
  const [sets, setSets] = useState<AdminSetsResponse | null>(null);
  const [reports, setReports] = useState<AdminReportsResponse | null>(null);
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

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ page: String(page), limit: "20", search });
      if (filter) params.set(tab === "sets" ? "official" : "status", filter);
      try {
        if (tab === "users") {
          const data = await api<AdminUsersResponse>(`/api/admin/users?${params}`, { signal: controller.signal });
          if (!controller.signal.aborted) { setUsers(data); setSummary(data.summary); }
        } else {
          const [counts, data] = await Promise.all([
            api<AdminUsersResponse>("/api/admin/users?limit=1", { signal: controller.signal }),
            tab === "sets" ? api<AdminSetsResponse>(`/api/admin/study-sets?${params}`, { signal: controller.signal }) : api<AdminReportsResponse>(`/api/admin/reports?${params}`, { signal: controller.signal }),
          ]);
          if (!controller.signal.aborted) {
            setSummary(counts.summary);
            if ("sets" in data) setSets(data); else setReports(data);
          }
        }
      } catch (error) { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Không thể tải dữ liệu."); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    }
    void load();
    return () => controller.abort();
  }, [tab, page, search, filter, refresh]);

  async function loadDetail(setId: string) {
    setDetailLoading(true);
    setError("");
    try {
      const data = await api<AdminSetsResponse>(`/api/admin/study-sets?setId=${encodeURIComponent(setId)}&limit=1`);
      setDetail(data.detail);
    } catch (error) { setError(error instanceof Error ? error.message : "Không thể tải câu hỏi."); }
    finally { setDetailLoading(false); }
  }

  async function mutate(path: string, method: "PATCH" | "DELETE", body: unknown, success: string, editedSetId?: string) {
    setBusy(true); setError(""); setNotice("");
    try {
      await api(path, { method, body: JSON.stringify(body) });
      setNotice(success);
      setRefresh((value) => value + 1);
      if (editedSetId) await loadDetail(editedSetId);
    } catch (error) { setError(error instanceof Error ? error.message : "Thao tác thất bại."); }
    finally { setBusy(false); }
  }

  function changeTab(next: Tab) { setTab(next); setPage(1); setSearch(""); setSearchDraft(""); setFilter(""); setDetail(null); setNotice(""); }
  const data = tab === "users" ? users : tab === "sets" ? sets : reports;
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / 20));
  const cards = [
    { label: "Học viên", value: summary?.students, Icon: GraduationCap, color: "bg-violet-50 text-violet-600" },
    { label: "Bộ học liệu", value: summary?.studySets, Icon: BookOpen, color: "bg-blue-50 text-blue-600" },
    { label: "Câu hỏi", value: summary?.questions, Icon: ListChecks, color: "bg-emerald-50 text-emerald-600" },
    { label: "Báo lỗi cần xử lý", value: summary?.openReports, Icon: CircleAlert, color: "bg-orange-50 text-orange-600" },
  ];

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4"><div><span className="eyebrow"><ShieldCheck size={15} aria-hidden="true" /> TRUNG TÂM QUẢN TRỊ</span><h1 className="mt-3 text-3xl font-semibold tracking-tight">Tổng quan học viện</h1><p className="mt-3 text-sm text-slate-500">Quản lý học viên, chăm chút học liệu và lắng nghe phản hồi.</p></div><button onClick={() => setRefresh((value) => value + 1)} disabled={loading || busy} className="admin-button"><RefreshCw size={16} aria-hidden="true" /> Làm mới</button></div>
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">{cards.map(({ label, value, Icon, color }) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5"><span className={`inline-flex rounded-xl p-2.5 ${color}`}><Icon size={22} aria-hidden="true" /></span><p className="mt-4 text-3xl font-semibold tracking-tight">{value?.toLocaleString("vi-VN") ?? "—"}</p><h2 className="mt-1 text-sm text-slate-500">{label}</h2></article>)}</div>
      <div className="mt-9 flex flex-wrap gap-2 border-b border-slate-200 pb-3" role="tablist" aria-label="Phân hệ quản trị">{([{ id: "users", label: "Tài khoản học viên" }, { id: "sets", label: "Kho học liệu" }, { id: "reports", label: "Báo lỗi học viên" }] as const).map((item) => <button key={item.id} role="tab" aria-selected={tab === item.id} aria-controls={`panel-${item.id}`} id={`tab-${item.id}`} onClick={() => changeTab(item.id)} className={`rounded-xl px-4 py-3 text-sm font-semibold transition ${tab === item.id ? "bg-violet-600 text-white" : "text-slate-500 hover:bg-violet-50"}`}>{item.label}</button>)}</div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        <div className="my-5 flex flex-wrap justify-between gap-3">
          <form onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(searchDraft); }} className="flex flex-1 gap-2"><label className="relative min-w-40 max-w-md flex-1"><span className="sr-only">Tìm kiếm</span><Search size={17} className="absolute left-3 top-3.5 text-slate-400" aria-hidden="true" /><input value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} maxLength={120} placeholder={tab === "users" ? "Tên hoặc email học viên…" : tab === "sets" ? "Tên bộ học liệu…" : "Nội dung hoặc email báo lỗi…"} className="form-input pl-10" /></label><button className="admin-button" type="submit" disabled={loading}>Tìm</button></form>
          <label><span className="sr-only">Lọc trạng thái</span><select className="form-input w-auto" value={filter} onChange={(event) => { setFilter(event.target.value); setPage(1); }}><option value="">Tất cả trạng thái</option>{tab === "users" ? <><option value="ACTIVE">Đang hoạt động</option><option value="BLOCKED">Đã khóa</option></> : tab === "sets" ? <><option value="true">Official</option><option value="false">Cá nhân</option></> : <><option value="OPEN">Chờ xử lý</option><option value="RESOLVED">Đã giải quyết</option><option value="DISMISSED">Đã bỏ qua</option></>}</select></label>
        </div>
        {error && <p role="alert" className="mb-4 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">{error} <button onClick={() => setRefresh((value) => value + 1)} className="ml-2 underline">Thử lại</button></p>}
        {notice && <p role="status" className="mb-4 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-700">{notice}</p>}
        {loading ? <div role="status" className="flex items-center justify-center gap-3 py-20 text-slate-500"><LoaderCircle size={20} className="animate-spin" aria-hidden="true" /> Đang tải dữ liệu…</div> : <>
          {tab === "users" && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Học viên</th><th>Cấp độ / XP</th><th>Ngày đăng ký</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{users?.users.map((student) => <tr key={student.id}><td><p className="font-semibold text-slate-800">{student.name}</p><p className="mt-1 text-xs text-slate-500">{student.email}</p></td><td>Lv {student.level}<span className="mt-1 block text-xs text-slate-400">{student.xp} XP</span></td><td>{dateLabel(student.createdAt)}</td><td><span className={`admin-badge ${student.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{student.status === "ACTIVE" ? "Đang hoạt động" : "Đã khóa"}</span></td><td><button disabled={busy} className="admin-button" onClick={() => void mutate("/api/admin/users", "PATCH", { userId: student.id, status: student.status === "ACTIVE" ? "BLOCKED" : "ACTIVE" }, "Đã cập nhật trạng thái học viên.")}>{student.status === "ACTIVE" ? "Khóa tài khoản" : "Mở khóa"}</button></td></tr>)}</tbody></table></div>}
          {tab === "sets" && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Học liệu</th><th>Câu hỏi</th><th>Trạng thái</th><th>Official</th><th>Thao tác</th></tr></thead><tbody>{sets?.sets.map((set) => <tr key={set.id}><td><p className="max-w-xs whitespace-normal font-semibold text-slate-800">{set.title}</p><p className="mt-1 text-xs text-slate-500">{set.creatorName} · {dateLabel(set.createdAt)}</p></td><td>{set.questionCount}</td><td><span className="admin-badge bg-slate-100 text-slate-600">{statusLabel(set.status)}</span></td><td><button className={`admin-button ${set.isOfficial ? "border-violet-200 bg-violet-50 text-violet-700" : ""}`} disabled={busy || set.status !== "READY"} onClick={() => void mutate("/api/admin/study-sets", "PATCH", { action: "official", setId: set.id, isOfficial: !set.isOfficial }, "Đã cập nhật kho Official.")}>{set.isOfficial ? "★ Official · Tắt" : "Bật Official"}</button></td><td><div className="flex gap-2"><button className="admin-button" disabled={busy || detailLoading} onClick={() => void loadDetail(set.id)}>Sửa câu hỏi</button><button className="admin-button text-red-600" disabled={busy || set.status === "PENDING"} onClick={() => { if (window.confirm(`Xóa bộ đề “${set.title}”? Câu hỏi, tiến độ, phiên quiz và báo lỗi thuộc bộ đề sẽ bị xóa. Các bản sao cá nhân khác được giữ lại.`)) { setDetail(null); void mutate("/api/admin/study-sets", "DELETE", { setId: set.id }, "Đã xóa bộ đề."); } }}>Xóa</button></div></td></tr>)}</tbody></table></div>}
          {tab === "reports" && <div className="space-y-4">{reports?.reports.map((report) => <article key={report.id} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap justify-between gap-3"><div><p className="font-semibold">{report.setTitle}</p><p className="mt-1 text-xs text-slate-500">{report.userName} · {report.userEmail} · {dateLabel(report.createdAt)}</p></div><span className={`admin-badge h-fit ${report.status === "OPEN" ? "bg-orange-50 text-orange-700" : "bg-emerald-50 text-emerald-700"}`}>{statusLabel(report.status)}</span></div><p className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">{report.questionText}</p><p className="mt-4 whitespace-pre-wrap text-sm leading-6"><span className="font-semibold">Báo lỗi: </span>{report.reason}</p><div className="mt-5 flex flex-wrap gap-2"><button disabled={detailLoading || busy} className="admin-button" onClick={() => void loadDetail(report.setId)}>Xem và sửa câu hỏi</button>{report.status !== "RESOLVED" && <button disabled={busy} className="button-primary" onClick={() => void mutate("/api/admin/reports", "PATCH", { reportId: report.id, status: "RESOLVED" }, "Đã đánh dấu báo lỗi được giải quyết.")}>Đánh dấu đã giải quyết</button>}</div></article>)}</div>}
          {data?.total === 0 && <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center"><Search size={28} className="mx-auto text-slate-300" aria-hidden="true" /><p className="mt-4 font-medium">Chưa có dữ liệu phù hợp</p><p className="mt-2 text-sm text-slate-500">Thử tìm kiếm khác hoặc thay đổi bộ lọc.</p></div>}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500"><p>{data?.total ?? 0} kết quả · Trang {page}/{totalPages}</p><div className="flex gap-2"><button disabled={page <= 1 || busy} onClick={() => setPage(page - 1)} className="admin-button">Trước</button><button disabled={page >= totalPages || busy} onClick={() => setPage(page + 1)} className="admin-button">Tiếp</button></div></div>
        </>}
        {detailLoading && <p role="status" className="mt-8 text-sm text-slate-500">Đang tải nội dung câu hỏi…</p>}
        {detail && !detailLoading && <section className="mt-10 border-t border-slate-200 pt-8"><div className="mb-6 flex items-center justify-between gap-4"><div><p className="eyebrow">BIÊN TẬP HỌC LIỆU</p><h2 className="mt-2 text-xl font-semibold">{detail.title}</h2><p className="mt-2 text-sm text-slate-500">Thay đổi áp dụng cho phiên quiz mới. Phiên đang làm giữ nguyên đáp án lúc bắt đầu.</p></div><button className="admin-button" onClick={() => setDetail(null)} aria-label="Đóng trình sửa câu hỏi"><X size={17} /></button></div><div className="space-y-4">{detail.questions.length ? detail.questions.map((question) => <QuestionEditor key={`${question.id}-${refresh}`} question={question} busy={busy} onSave={(draft) => void mutate("/api/admin/study-sets", "PATCH", { action: "question", questionId: draft.id, questionText: draft.questionText, options: draft.options, correctAnswer: draft.correctAnswer, explanation: draft.explanation }, "Đã lưu câu hỏi.", detail.id)} />) : <p className="text-sm text-slate-500">Bộ đề chưa có câu hỏi.</p>}</div></section>}
      </div>
    </section>
  );
}
