"use client";

import { useState } from "react";
import { Check, FileText, Moon, Sparkles, Sun, Timer, TreePine } from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useLanguage } from "@/lib/i18n";

export function HomePreferences() {
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const label = t(theme === "dark" ? "Giao diện sáng" : "Giao diện tối");
  return <div className="flex shrink-0 items-center gap-1 sm:gap-2">
    <button type="button" onClick={toggleTheme} title={label} aria-label={label} className="flex size-8 sm:size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground hover:bg-primary-tint">
      {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
    </button>
    <div role="group" aria-label={t("Ngôn ngữ")} className="flex items-center rounded-xl border border-border bg-card p-1 text-xs font-bold">
      {(["vi", "en"] as const).map((value, index) => <span key={value} className="flex items-center">
        {index > 0 && <span aria-hidden="true" className="text-muted">|</span>}
        <button type="button" aria-pressed={value === language} onClick={() => setLanguage(value)} className="min-h-8 rounded-lg px-1 sm:px-2 uppercase hover:bg-primary-tint aria-pressed:bg-primary aria-pressed:text-white">{value}</button>
      </span>)}
    </div>
  </div>;
}

const demos = [
  { title: "AI Biên Soạn Đề Tức Thì", icon: Sparkles, description: "Từ ghi chú của bạn đến bộ câu hỏi có giải thích, chỉ trong một luồng học." },
  { title: "Đấu Trường Phản Xạ 60s", icon: Timer, description: "Chọn đáp án, rèn tốc độ và giữ chuỗi trả lời chính xác." },
  { title: "Cây Tri Thức Phân Tầng", icon: TreePine, description: "Đi từ nền tảng đến vận dụng, nhìn rõ từng bước tiến của bạn." },
] as const;

export function ProductShowcase() {
  const { t } = useLanguage();
  const [active, setActive] = useState(0);
  const [generated, setGenerated] = useState(false);
  const [answer, setAnswer] = useState<number | null>(null);
  const [node, setNode] = useState(0);
  return <div className="min-w-0 rounded-3xl border border-orange-200 bg-gradient-to-br from-orange-50 via-card to-card p-4 shadow-xl shadow-orange-500/5 dark:border-orange-900 dark:from-orange-950/30 sm:p-5">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-muted"><span>Reflex Memory</span><span className="rounded-full bg-primary-tint px-3 py-1 text-primary">{t("Bản xem thử tương tác")}</span></div>
    <div role="tablist" aria-label={t("Khám phá sản phẩm")} className="grid grid-cols-3 gap-1 rounded-2xl bg-background p-1">
      {demos.map(({ title, icon: Icon }, index) => <button key={title} id={`demo-tab-${index}`} type="button" role="tab" aria-selected={active === index} aria-controls="demo-panel" tabIndex={active === index ? 0 : -1} onClick={() => setActive(index)} onKeyDown={(event) => {
        const next = event.key === "ArrowRight" ? (index + 1) % 3 : event.key === "ArrowLeft" ? (index + 2) % 3 : event.key === "Home" ? 0 : event.key === "End" ? 2 : null;
        if (next === null) return;
        event.preventDefault(); setActive(next); document.getElementById(`demo-tab-${next}`)?.focus();
      }} className="flex min-w-0 flex-col items-center gap-2 [overflow-wrap:anywhere] rounded-xl px-1 sm:px-2 py-3 text-center text-xs font-semibold text-muted transition hover:text-primary aria-selected:bg-card aria-selected:text-primary aria-selected:shadow-sm"><Icon size={19} aria-hidden="true" />{t(title)}</button>)}
    </div>
    <div id="demo-panel" role="tabpanel" aria-labelledby={`demo-tab-${active}`} tabIndex={0} className="mt-5 min-h-80 rounded-2xl border border-border bg-card p-3 sm:p-5">
      <h2 className="text-lg font-bold">{t(demos[active].title)}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">{t(demos[active].description)}</p>
      {active === 0 && <div className="mt-5 space-y-4">
        <div className="rounded-xl border border-dashed border-orange-300 bg-primary-tint p-4 text-sm dark:border-orange-800"><FileText size={20} className="mb-2 text-primary" />{t("Ghi chú mẫu: Quang hợp chuyển năng lượng ánh sáng thành năng lượng hóa học.")}</div>
        <button type="button" onClick={() => setGenerated(!generated)} className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover">{t(generated ? "Xem lại ghi chú mẫu" : "Thử biên soạn câu hỏi")}</button>
        {generated && <p role="status" className="rounded-xl bg-primary-tint p-3 text-sm">{t("Câu hỏi mẫu: Quang hợp chuyển đổi dạng năng lượng nào?")}<br /><strong>{t("Ánh sáng → Hóa học")}</strong></p>}
      </div>}
      {active === 1 && <div className="mt-5 space-y-3">
        <div className="flex items-center justify-between font-mono text-sm text-primary"><span className="flex shrink-0 items-center gap-1 sm:gap-2"><Timer size={18} />60s</span><span>{answer === 0 ? "COMBO ×1" : "COMBO ×0"}</span></div>
        <p className="text-sm font-semibold">{t("Pha sáng của quá trình quang hợp ở thực vật diễn ra tại vị trí nào của lục lạp?")}</p>
        {["Màng thylakoid", "Chất nền stroma"].map((option, index) => <button type="button" key={option} aria-pressed={answer === index} onClick={() => setAnswer(index)} className="flex w-full items-center gap-3 rounded-xl border border-border p-3 text-left text-sm hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary-tint"><span className="font-mono text-primary">{index === 0 ? "A" : "B"}</span>{t(option)}{answer === index && <Check size={16} className="ml-auto" />}</button>)}
        {answer !== null && <p role="status" className="text-sm font-semibold text-primary">{t(answer === 0 ? "Chính xác! Sẵn sàng cho câu tiếp theo." : "Thử lại nhé! Pha sáng diễn ra ở màng thylakoid.")}</p>}
      </div>}
      {active === 2 && <div className="mt-5">
        <div className="space-y-3 border-l-2 border-orange-200 pl-4 dark:border-orange-900">{["Nền tảng", "Kết nối kiến thức", "Vận dụng"].map((label, index) => <button type="button" key={label} aria-pressed={node === index} onClick={() => setNode(index)} className="flex w-full items-center gap-3 rounded-xl border border-border px-4 py-3 text-left text-sm font-semibold hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary-tint"><span className="flex size-7 items-center justify-center rounded-full bg-primary-tint text-primary">{index + 1}</span>{t(label)}</button>)}</div>
        <p role="status" className="mt-4 text-sm text-muted">{t(["Nắm chắc khái niệm qua những câu hỏi cơ bản.", "Liên kết các chủ đề để hiểu sâu bản chất.", "Áp dụng kiến thức vào tình huống mới."][node])}</p>
      </div>}
    </div>
  </div>;
}
