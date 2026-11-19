"use client";

import { useLanguage } from "@/lib/i18n";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, GraduationCap, Loader2, Medal, Trophy, Zap } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { requestJson, toErrorMessage } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { LeaderboardResponse } from "@/types/student";

export function Leaderboard() {
  const { t, locale } = useLanguage();
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    requestJson<LeaderboardResponse>("/api/arena/leaderboard", {
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setError(toErrorMessage(err, "Không thể tải bảng xếp hạng."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <Card role="status" className="flex items-center justify-center gap-3 py-14 text-slate-500 dark:text-slate-400">
        <Loader2 size={20} className="animate-spin text-primary" aria-hidden="true" />
        <span>{t("Đang tải bảng xếp hạng tuần…")}</span>
      </Card>
    );
  }

  if (!data) {
    return <Alert tone="error" message={error || t("Không thể tải xếp hạng.")} />;
  }

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/60">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-300">
                <Trophy size={22} aria-hidden="true" />
              </span>
              <div>
                <CardTitle className="text-xl">{t("Bảng Xếp Hạng Đấu Trường 60 Giây")}</CardTitle>
                <CardDescription className="mt-0.5">
                  {t("Top 20 học viên tích lũy điểm phản xạ cao nhất tuần này (tính từ Thứ Hai theo giờ Việt Nam)")}
                </CardDescription>
              </div>
            </div>
            <Badge variant="amber" icon={<Medal size={13} />}>
              {t("Đua Top Tuần")}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {data.leaderboard.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <Trophy size={32} className="mx-auto text-slate-300" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t("Tuần mới vừa bắt đầu — ngôi đầu bảng đang chờ bạn!")}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t("Hãy chọn một bộ đề Official phía trên và hoàn thành lượt Đấu trường 60 giây đầu tiên.")}
              </p>
            </div>
          ) : (
            <>
              {/* ── Desktop table (md+) ── */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200/80 dark:border-stone-800/80 bg-slate-50/80 dark:bg-stone-900/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="px-5 py-3.5">{t("Hạng")}</th>
                      <th className="px-5 py-3.5">{t("Học viên")}</th>
                      <th className="px-5 py-3.5">{t("Cấp độ")}</th>
                      <th className="px-5 py-3.5 text-right">{t("Điểm phản xạ")}</th>
                      <th className="px-5 py-3.5 text-right pr-6">{t("Câu đã đấu")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                    {data.leaderboard.map((row, index) => {
                      const isTop3 = index < 3;
                      return (
                        <tr
                          key={row.userId}
                          className={cn(
                            "transition-colors hover:bg-slate-50/70 dark:hover:bg-stone-800/40",
                            index === 0 && "bg-amber-50/50 dark:bg-amber-950/30",
                            index === 1 && "bg-slate-50/60 dark:bg-stone-800/30",
                            index === 2 && "bg-orange-50/40 dark:bg-orange-950/30",
                          )}
                        >
                          <td className="px-5 py-3.5">
                            <span
                              className={cn(
                                "inline-flex size-8 items-center justify-center rounded-full text-xs font-extrabold",
                                index === 0 && "bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-300 shadow-2xs",
                                index === 1 && "bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100",
                                index === 2 && "bg-orange-200 dark:bg-orange-800 text-orange-900 dark:text-orange-300",
                                !isTop3 && "bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-slate-300",
                              )}
                            >
                              #{row.rank}
                            </span>
                          </td>

                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <Avatar image={row.image} name={row.name} size="md" />
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                                  {row.name}
                                </p>
                                {row.school ? (
                                  <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500 dark:text-slate-400">
                                    <GraduationCap size={12} className="shrink-0 text-slate-400" aria-hidden="true" />
                                    <span className="max-w-[200px] truncate">{row.school}</span>
                                  </p>
                                ) : (
                                  <p className="mt-0.5 text-xs text-slate-400">{t("Chiến binh phản xạ")}</p>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-3.5">
                            <Badge variant="sky" size="sm" icon={<Zap size={11} fill="currentColor" />}>
                              Lv.{row.level}
                            </Badge>
                          </td>

                          <td className="px-5 py-3.5 text-right font-bold text-primary">
                            {row.score.toLocaleString(locale)}
                          </td>

                          <td className="px-5 py-3.5 text-right text-slate-600 dark:text-slate-300 pr-6">
                            {row.attempts.toLocaleString(locale)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* ── Mobile list (< md) ── */}
              <ul className="md:hidden divide-y divide-slate-100 dark:divide-stone-800">
                {data.leaderboard.map((row, index) => {
                  const isTop3 = index < 3;
                  return (
                    <li
                      key={row.userId}
                      className={cn(
                        "flex items-center gap-3 px-4 py-3 transition-colors",
                        index === 0 && "bg-amber-50/50 dark:bg-amber-950/30",
                        index === 1 && "bg-slate-50/60 dark:bg-stone-800/30",
                        index === 2 && "bg-orange-50/40 dark:bg-orange-950/30",
                      )}
                    >
                      {/* Rank badge */}
                      <span
                        className={cn(
                          "inline-flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                          index === 0 && "bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-300",
                          index === 1 && "bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100",
                          index === 2 && "bg-orange-200 dark:bg-orange-800 text-orange-900 dark:text-orange-300",
                          !isTop3 && "bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-slate-300",
                        )}
                      >
                        #{row.rank}
                      </span>

                      {/* Avatar */}
                      <Avatar image={row.image} name={row.name} size="sm" />

                      {/* Name + level */}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {row.name}
                        </p>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <Badge variant="sky" size="sm" icon={<Zap size={10} fill="currentColor" />}>
                            Lv.{row.level}
                          </Badge>
                          {row.school && (
                            <span className="truncate text-xs text-slate-400 dark:text-slate-500">
                              {row.school}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Score + attempts */}
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold text-primary">{row.score.toLocaleString(locale)}</p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {row.attempts.toLocaleString(locale)} {t("câu")}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </CardContent>
      </Card>

      <div>
        <Link
          href="/learn"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 transition hover:border-orange-300 dark:hover:border-orange-800 hover:text-primary"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {t("Quay lại Kho học liệu")}
        </Link>
      </div>
    </div>
  );
}
