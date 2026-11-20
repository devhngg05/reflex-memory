"use client";

import { useState } from "react";
import Link from "next/link";
import { GitBranch, Sprout } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { AnalyticsResponse, KnowledgeBranch } from "@/types/student";

const branches: { id: KnowledgeBranch; label: string }[] = [
  { id: "FOUNDATION", label: "Nền tảng" },
  { id: "CORE", label: "Trọng tâm" },
  { id: "ADVANCED", label: "Nâng cao" },
];

export function KnowledgeConstellation({ data }: { data: AnalyticsResponse }) {
  const { t } = useLanguage();
  const [selected, select] = useState<string | undefined>(data.nodes[0]?.id);
  const node = data.nodes.find((item) => item.id === selected);
  return <div className="min-w-0 space-y-4 [overflow-wrap:anywhere] rounded-2xl border border-border bg-card p-4 sm:p-6">
    <div className="mx-auto w-fit max-w-full rounded-xl bg-primary-tint px-5 py-3 text-center font-bold"><Sprout className="mx-auto text-primary" />{data.title}</div>
    <svg viewBox="0 0 300 24" preserveAspectRatio="none" className="hidden h-6 w-full text-orange-500 sm:block" aria-hidden="true"><path d="M150 0V24M150 0Q150 12 100 12H65Q50 12 50 24M150 0Q150 12 200 12H235Q250 12 250 24" fill="none" stroke="currentColor" /></svg>
    <div className="grid items-start gap-4 sm:grid-cols-3">{branches.map((branch) => <section key={branch.id} className="min-w-0">
      <h3 className="rounded-lg bg-primary-tint p-2 text-center text-sm font-bold">{t(branch.label)}</h3>
      <div className="ml-2 space-y-2 border-l border-orange-400 pl-3 pt-3">{data.nodes.filter((item) => item.branch === branch.id).map((item) => <button type="button" key={item.id} aria-pressed={selected === item.id} onClick={() => select(item.id)} className="block w-full break-words rounded-lg border border-border p-2 text-left text-sm aria-pressed:border-primary aria-pressed:bg-primary-tint">{item.topicName}</button>)}</div>
    </section>)}</div>
    {node && <section aria-live="polite" className="space-y-3 rounded-xl bg-background p-4"><h3 className="font-bold"><GitBranch className="mr-2 inline size-4 text-primary" />{node.topicName}</h3>
      <p className="text-sm">{node.theorySummary || t("Chưa có tóm tắt cho nhánh này.")}</p>
      <ul className="list-disc space-y-1 pl-5 text-sm">{node.keyPoints.filter((point) => point !== node.theorySummary).map((point) => <li key={point}>{point}</li>)}</ul>
      <details><summary className="cursor-pointer text-sm font-semibold">{t("Câu hỏi trong nhánh")} ({node.questions.length})</summary><ol className="list-decimal space-y-1 pl-5 text-sm">{node.questions.map((question, index) => <li key={`${node.id}-${index}`}>{question}</li>)}</ol></details>
      {node.questions.length > 0 && <Link href={`/learn/quiz/${data.setId}?nodeId=${node.id}`} className="inline-block rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700">{t("Luyện nhánh này")}</Link>}
    </section>}
  </div>;
}