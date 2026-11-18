"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Sparkles, TrendingUp } from "lucide-react";
import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from "recharts";
import { requestJson, toErrorMessage } from "@/lib/api-client";
import { Alert } from "@/components/ui/Alert";
import { KnowledgeConstellation } from "@/components/features/learn/KnowledgeConstellation";
import type { AnalyticsResponse, AnalyticsNode, KnowledgeGroup } from "@/types/student";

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
  WEAK: "Cần ôn",
};

export function Dashboard({ setId }: DashboardProps) {
  const router = useRouter();
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const result = await requestJson<AnalyticsResponse>(`/api/analytics/${setId}`);
        setData(result);
      } catch (err) {
        setError(toErrorMessage(err, "Không thể tải thống kê."));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [setId]);

  if (loading) {
    return <div className="flex gap-3 items-center justify-center py-16"><Loader2 size={20} className="animate-spin text-violet-600" aria-hidden="true" /><p>Đang tải thống kê...</p></div>;
  }

  if (!data) {
    return <Alert tone="error" message={error || "Không thể tải thống kê."} onDismiss={() => router.push("/learn")} />;
  }

  const chartData = (["MASTERED", "DEVELOPING", "WEAK"] as const)
    .map((group) => ({ group, label: GROUP_LABELS[group], value: data.groups[group] }))
    .filter((item) => item.value > 0);

  const groupOrder = ["MASTERED", "DEVELOPING", "WEAK"] as const;

  return (
    <div className="space-y-8">
      <Link href="/learn" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-violet-700">
        <ArrowLeft size={16} aria-hidden="true" /> Quay lại
      </Link>

      <div>
        <h1 className="text-3xl font-semibold text-slate-900">{data.title}</h1>
        <p className="mt-2 text-slate-500">Thống kê kiến thức và tiến độ ôn tập</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {groupOrder.map((group) => (
          <div
            key={group}
            className={`rounded-2xl border px-6 py-4 ${
              group === "MASTERED"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : group === "DEVELOPING"
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-red-50 text-red-700 border-red-200"
            }`}
          >
            <p className="text-sm font-medium">{GROUP_LABELS[group]}</p>
            <p className="mt-2 text-3xl font-bold">{data.groups[group]}</p>
          </div>
        ))}
      </div>

      {/* Biểu đồ Recharts – 3 nhóm kiến thức */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-2 text-lg font-semibold text-slate-900">Phân bố 3 nhóm kiến thức</h2>
        <p className="mb-4 text-sm text-slate-500">Số chủ đề theo mức độ thành thạo</p>
        {chartData.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">Chưa có dữ liệu ôn tập.</p>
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
                <Tooltip formatter={(value, name) => [`${String(value)} chủ đề`, String(name)]} />
                <Legend verticalAlign="bottom" height={32} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Bản đồ Chòm sao Tri thức */}
      <div className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <Sparkles size={20} className="text-violet-600" aria-hidden="true" /> Bản đồ Chòm sao Tri thức
        </h2>
        <p className="text-sm text-slate-500">
          Mỗi ngôi sao là một chủ đề — độ sáng tăng theo điểm thành thạo, màu đỏ/vàng/xanh ngọc thể hiện nhóm kiến thức.
        </p>
        <KnowledgeConstellation nodes={data.nodes} />
      </div>

      {/* Nodes List */}
      <div className="rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <TrendingUp size={20} aria-hidden="true" /> Các chủ đề
          </h2>
        </div>
        <div className="divide-y divide-slate-200">
          {data.nodes.map((node) => (
            <div key={node.id} className="flex items-center justify-between gap-4 px-6 py-4">
              <div>
                <p className="font-medium text-slate-900">{node.topicName}</p>
                <p className="mt-1 text-xs text-slate-500">{node.attemptsCount} lần làm • {node.avgResponseTime.toFixed(1)}s trung bình</p>
              </div>
              <div className="flex items-center gap-3">
                <div className={`rounded-lg px-3 py-1 text-sm font-semibold ${
                  node.group === "MASTERED" ? "bg-emerald-100 text-emerald-700" :
                  node.group === "DEVELOPING" ? "bg-amber-100 text-amber-700" :
                  "bg-red-100 text-red-700"
                }`}>
                  {node.masteryScore.toFixed(1)} pts
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
