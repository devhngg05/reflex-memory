"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, LibraryBig, Sparkles } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { StudySetsResponse, UserProfile } from "@/types/student";
import { CreateStudySetForm } from "./CreateStudySetForm";
import { StudySetList } from "./StudySetList";

export function LearnHub({ profile, library }: { profile: UserProfile; library: StudySetsResponse }) {
  const { t, locale } = useLanguage();
  const [space, setSpace] = useState("official");
  const [revision, refresh] = useState(0);
  const reduced = useReducedMotion();
  const choices = [
    { id: "official", title: "Bộ Đề Chuẩn", detail: "Luyện tập với các bộ đề do quản trị viên tuyển chọn.", icon: LibraryBig, badge: library.total.toLocaleString(locale) + " " + t("bộ đề") },
    { id: "create", title: "Tự Tạo Từ Tài Liệu", detail: "Dán tài liệu hoặc tải file để AI sinh câu hỏi trắc nghiệm.", icon: Sparkles, badge: t("Sẵn sàng") },
  ];
  return <div className="min-w-0 w-full space-y-6">
    <div className="grid min-w-0 w-full grid-cols-1 gap-3 sm:grid-cols-2">
      {choices.map(({ id, title, detail, icon: Icon, badge }) =>
        <button key={id} type="button" aria-pressed={id === space} aria-controls="study-space" onClick={() => setSpace(id)}
          className="group min-w-0 rounded-2xl border border-border bg-card p-4 text-left transition hover:border-primary/60 aria-pressed:border-primary aria-pressed:bg-primary-tint sm:p-5">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span className="grid size-11 place-items-center rounded-xl bg-background text-primary group-aria-pressed:bg-primary group-aria-pressed:text-white"><Icon size={22} /></span>
            <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold">{badge}</span>
          </span>
          <span className="mt-4 block text-lg font-bold">{t(title)}</span>
          <span className="mt-1 block text-sm text-muted">{t(detail)}</span>
        </button>)}
    </div>
    <motion.section className="min-w-0 w-full" id="study-space" key={space} initial={reduced ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.16 }}>
      {space === "official" ? <StudySetList refreshKey={0} initial={library} isOfficialFilter /> : <>
        <Link href="/learn/create" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">{t("Mở trang tạo đề (/learn/create)")} <ArrowUpRight size={16} /></Link>
        <CreateStudySetForm hideAuthorCard profile={profile} onCreated={() => refresh(value => value + 1)} />
      </>}
    </motion.section>
    <section className="space-y-4"><h2 className="text-lg font-bold">{t("Bộ đề đang học")}</h2>
      <StudySetList refreshKey={revision} isOfficialFilter={false} />
    </section>
  </div>;
}
