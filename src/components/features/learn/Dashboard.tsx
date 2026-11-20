"use client";

import { useLanguage } from "@/lib/i18n";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  PieChart as PieChartIcon,
  Play,
  Sparkles,
} from "lucide-react";
import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from "recharts";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import type { BadgeVariant } from "@/components/ui/Badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { KnowledgeConstellation } from "@/components/features/learn/KnowledgeConstellation";
import { requestJson, toErrorMessage } from "@/lib/api-client";
import type { AnalyticsResponse, KnowledgeGroup } from "@/types/student";

interface DashboardProps {
  setId: string;
}

const GROUP_COLORS: Record<KnowledgeGroup, string> = {
  MASTERED: "#10b981",
  DEVELOPING: "#f59e0b",
  WEAK: "#ef4444",
};

const GROUP_LABELS: Record<KnowledgeGroup, string> = {
  MASTERED: "Thành thạo",
  DEVELOPING: "Đang phát triển",
  WEAK: "Cần ôn tập",
};

const GROUP_HINTS: Record<KnowledgeGroup, string> = {
  MASTERED: "Điểm ≥ 6.0 & phản xạ ≤ 12s",
  DEVELOPING: "Đã có điểm dương, cần tăng tốc",
  WEAK: "Chưa luyện hoặc điểm còn thấp",
};

const GROUP_BADGE_VARIANTS: Record<KnowledgeGroup, BadgeVariant> = {
  MASTERED: "emerald",
  DEVELOPING: "amber",
  WEAK: "red",
};

export function Dashboard({ setId }: DashboardProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    requestJson<AnalyticsResponse>(`/api/analytics/${setId}`, {
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setError(toErrorMessage(err, "Không thể tải thống kê."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [setId]);

  if (loading) {
    return (
      <Card role="status" className="flex items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
        <Loader2 size={20} className="animate-spin text-primary" aria-hidden="true" />
        <span>{t("Đang tải thống kê kiến thức…")}</span>
      </Card>
    );
  }

  if (!data) {
    return (
      <Alert
        tone="error"
        message={error || t("Không thể tải thống kê.")}
        onDismiss={() => router.push("/learn")}
      />
    );
  }

  const chartData = (["MASTERED", "DEVELOPING", "WEAK"] as const)
    .map((group) => ({
      group,
      label: t(GROUP_LABELS[group]),
      value: data.groups[group],
    }))
    .filter((item) => item.value > 0);

  const groupOrder = ["MASTERED", "DEVELOPING", "WEAK"] as const;

  return (
    <div className="min-w-0 space-y-8 [overflow-wrap:anywhere]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/learn"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 transition hover:text-primary"
          >
            <ArrowLeft size={16} aria-hidden="true" /> {t("Quay lại Kho học liệu")}
          </Link>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            {data.title}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {t("Phân tích độ thành thạo và tốc độ phản xạ theo từng chủ đề kiến thức")}
          </p>
        </div>

        <Link
          href={`/learn/quiz/${setId}`}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-primary-hover"
        >
          <Play size={15} fill="currentColor" aria-hidden="true" />
          {t("Luyện tập bộ đề này")}
        </Link>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {groupOrder.map((group) => (
          <Card key={group} className="p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{t(GROUP_LABELS[group])}</p>
              <Badge variant={GROUP_BADGE_VARIANTS[group]} dot>
                {group}
              </Badge>
            </div>
            <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              {data.groups[group]}
              <span className="ml-1.5 text-sm font-normal text-slate-400">{t("chủ đề")}</span>
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{t(GROUP_HINTS[group])}</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PieChartIcon size={19} className="text-primary" aria-hidden="true" />
            {t("Phân bố 3 nhóm kiến thức")}
          </CardTitle>
          <CardDescription>
            {t("Tỉ trọng số lượng chủ đề theo mức độ thành thạo hiện tại của bạn")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {t("Chưa có dữ liệu ôn tập.")}
            </p>
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={95}
                    paddingAngle={3}
                    label={(entry) => `${entry.name}: ${entry.value}`}
                  >
                    {chartData.map((item) => (
                      <Cell key={item.group} fill={GROUP_COLORS[item.group]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [t("{0} chủ đề", String(value)), String(name)]}
                  />
                  <Legend verticalAlign="bottom" height={32} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Knowledge Tree SVG */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
              <Sparkles size={20} className="text-primary" aria-hidden="true" />
              {t("Cây Tri Thức")}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              {t("Chọn một chủ đề để xem lý thuyết và luyện tập theo nhánh.")}
            </p>
          </div>
        </div>
        <KnowledgeConstellation data={data} />
      </div>

      {/* Topic Nodes Breakdown Card */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/60">
          <CardTitle className="flex items-center gap-2">
            <Sparkles size={19} className="text-primary" aria-hidden="true" />
            {t("Cần ôn tập")} ({data.groups.WEAK})
          </CardTitle>
          <CardDescription>
            {t("Các chủ đề thuộc nhóm Cần ôn tập sẽ được ưu tiên xuất hiện trước trong chế độ Luyện tập hằng ngày.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            {data.nodes.filter((node) => node.group === "WEAK").map((node) => (
              <article key={node.id} className="space-y-3 rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3"><h3 className="font-semibold">{node.topicName}</h3><Badge variant={GROUP_BADGE_VARIANTS[node.group]} size="md" dot>{t("Ưu tiên ôn tập")}</Badge></div>
                <p className="text-xs text-muted">{node.attemptsCount} {t("lượt trả lời · Phản xạ trung bình")} {node.avgResponseTime.toFixed(1)}s</p>
                <div><div className="mb-1 flex justify-between text-xs"><span>{t("Độ thành thạo")}</span><span>{node.masteryPercent}%</span></div><div className="h-2 overflow-hidden rounded-full bg-background"><div className="h-full rounded-full bg-orange-500" style={{ width: `${node.masteryPercent}%` }}/></div></div>
                <Link href={`/learn/quiz/${data.setId}?nodeId=${node.id}`} className="inline-flex rounded-lg bg-orange-600 px-3 py-2 text-sm font-semibold text-white hover:bg-orange-700">{t("Ôn tập ngay")}</Link>
              </article>
            ))}
            {data.nodes.every((node) => node.group !== "WEAK") && <p className="col-span-full py-4 text-center text-sm text-muted">{t("Chưa có chủ đề cần ôn tập.")}</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
