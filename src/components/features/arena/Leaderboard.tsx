"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Trophy } from "lucide-react";
import { requestJson, toErrorMessage } from "@/lib/api-client";
import { Alert } from "@/components/ui/Alert";
import type { LeaderboardResponse, LeaderboardRow } from "@/types/student";

export function Leaderboard() {
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const result = await requestJson<LeaderboardResponse>("/api/arena/leaderboard");
        setData(result);
      } catch (err) {
        setError(toErrorMessage(err, "Không thể tải bảng xếp hạng."));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return <div className="flex gap-3 items-center justify-center py-16"><Loader2 size={20} className="animate-spin text-violet-600" aria-hidden="true" /><p>Đang tải xếp hạng...</p></div>;
  }

  if (!data) {
    return <Alert tone="error" message={error || "Không thể tải xếp hạng."} />;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-3 text-3xl font-semibold text-slate-900">
          <Trophy size={32} className="text-amber-500" aria-hidden="true" /> Bảng Xếp Hạng 60 Giây
        </h1>
        <p className="mt-2 text-slate-500">Top 20 học viên tuần này</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Hạng</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Tên</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Cấp độ</th>
              <th className="px-4 py-3 text-right font-semibold text-slate-700">Điểm</th>
              <th className="px-4 py-3 text-right font-semibold text-slate-700">Lần chơi</th>
            </tr>
          </thead>
          <tbody>
            {data.leaderboard.map((row, i) => (
              <tr key={row.userId} className={`border-b border-slate-100 ${i < 3 ? 'bg-yellow-50' : ''}`}>
                <td className="px-4 py-3">
                  <span className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                    i === 0 ? 'bg-yellow-200 text-yellow-900' :
                    i === 1 ? 'bg-gray-200 text-gray-900' :
                    i === 2 ? 'bg-orange-200 text-orange-900' :
                    'text-slate-600'
                  }`}>
                    {row.rank}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium text-slate-900">{row.name}</td>
                <td className="px-4 py-3 text-slate-600">Lv {row.level}</td>
                <td className="px-4 py-3 text-right font-semibold text-violet-600">{row.score}</td>
                <td className="px-4 py-3 text-right text-slate-600">{row.attempts}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Link href="/learn" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:text-violet-700">
        ← Quay lại
      </Link>
    </div>
  );
}
