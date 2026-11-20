"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import type { ActivityDay } from "@/types/student";

const colors = [
  "bg-slate-100 dark:bg-stone-800",
  "bg-orange-200",
  "bg-orange-400",
  "bg-orange-500",
  "bg-orange-600",
];

export function ActivityHeatmap({ activity }: { activity: ActivityDay[] }) {
  const { locale, t } = useLanguage();

  // ── Today in Vietnam time ──────────────────────────────────────────────
  const todayParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    todayParts.find((item) => item.type === type)?.value ?? "00";
  const today = `${part("year")}-${part("month")}-${part("day")}`;
  const currentYear = Number(part("year"));

  // ── Year picker ────────────────────────────────────────────────────────
  const years = Array.from(
    new Set([currentYear, ...activity.map((day) => Number(day.date.slice(0, 4)))])
  ).sort((a, b) => b - a);
  const [year, setYear] = useState(currentYear);

  // ── Grid bounds ────────────────────────────────────────────────────────
  const end = Date.parse(year === currentYear ? today : `${year}-12-31`);
  const jan = Date.UTC(year, 0, 1);
  const start = jan - ((new Date(jan).getUTCDay() + 6) % 7) * 86_400_000;
  const weeks = Math.ceil((Date.UTC(year + 1, 0, 1) - start) / 604_800_000);
  const byDate = new Map(activity.map((day) => [day.date, day]));

  // ── Stats ──────────────────────────────────────────────────────────────
  const visibleActivity = activity.filter((day) => {
    const time = Date.parse(day.date);
    return time >= jan && time <= end;
  });
  const total = visibleActivity.reduce((sum, day) => sum + day.attempts, 0);
  const activeDates = new Set(
    visibleActivity.filter((day) => day.attempts > 0).map((day) => day.date)
  );
  let longestStreak = 0;
  for (const activeDate of activeDates) {
    let length = 1;
    let cursor = Date.parse(activeDate) - 86_400_000;
    while (activeDates.has(new Date(cursor).toISOString().slice(0, 10))) {
      length += 1;
      cursor -= 86_400_000;
    }
    longestStreak = Math.max(longestStreak, length);
  }
  const peak = visibleActivity.reduce<ActivityDay | null>(
    (best, day) => (!best || day.attempts > best.attempts ? day : best),
    null
  );

  // ── Formatters ─────────────────────────────────────────────────────────
  const monthFormatter = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const weekdayFormatter = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });

  // ── Month labels ───────────────────────────────────────────────────────
  const monthLabels = Array.from({ length: weeks }, () => "");
  for (let month = 0; month < 12; month++) {
    const monthStart = Date.UTC(year, month, 1);
    const week = Math.floor((monthStart - start) / 604_800_000);
    if (monthStart <= end && week >= 0 && week < weeks - 1)
      monthLabels[week] = monthFormatter.format(new Date(monthStart));
  }
  let lastMonthLabelWeek = -4;
  const visibleMonthLabels = monthLabels.map((label, week) => {
    if (!label || week >= weeks - 1 || week - lastMonthLabelWeek < 3) return "";
    lastMonthLabelWeek = week;
    return label;
  });
  if (
    visibleMonthLabels[0] &&
    visibleMonthLabels[weeks - 1] &&
    visibleMonthLabels[0] === visibleMonthLabels[weeks - 1]
  )
    visibleMonthLabels[0] = "";

  // ── Peak label ─────────────────────────────────────────────────────────
  const peakLabel = peak
    ? `${new Date(`${peak.date}T00:00:00Z`).toLocaleDateString(locale, {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      })} (${peak.attempts})`
    : t("Chưa có");

  return (
    <section className="min-w-0 rounded-xl border border-border bg-card p-4 lg:col-span-12">
      {/* ── Two-column layout ── */}
      <div className="flex flex-col gap-4 md:flex-row md:gap-5">

        {/* ── Left: chart + header ── */}
        <div className="min-w-0 flex-1">
          {/* Header row */}
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            {/* Total activity — prominent */}
            <p className="text-base font-bold text-slate-900 dark:text-slate-100">
              <span className="text-primary">{total.toLocaleString(locale)}</span>{" "}
              {t("hoạt động trong năm")}
            </p>
            {/* Meta — compact inline */}
            <p className="shrink-0 text-xs text-slate-500 dark:text-stone-400">
              {t("Chuỗi dài nhất:")} {longestStreak} {t("ngày")}
              {" · "}
              {t("Cao nhất:")} {peakLabel}
            </p>
          </div>

          {/* Heatmap grid */}
          <div className="mt-4 w-full max-w-full overflow-x-auto pb-2">
            <div className="mx-auto flex w-max min-w-[520px] gap-1">
              {/* Weekday labels column */}
              <div className="grid w-9 shrink-0 grid-rows-8 gap-1 text-[9px] text-muted">
                <span />
                {Array.from({ length: 7 }, (_, index) => (
                  <span key={index}>
                    {[0, 2, 4].includes(index)
                      ? weekdayFormatter.format(start + index * 86_400_000)
                      : ""}
                  </span>
                ))}
              </div>

              {/* Week columns */}
              {Array.from({ length: weeks }, (_, week) => {
                const first = start + week * 7 * 86_400_000;
                return (
                  <div key={first} className="grid shrink-0 grid-rows-8 gap-1">
                    {/* Month label */}
                    <span className="h-3 w-3 whitespace-nowrap text-[9px] text-muted">
                      {visibleMonthLabels[week]}
                    </span>
                    {/* Day cells */}
                    {Array.from({ length: 7 }, (_, index) => {
                      const time = first + index * 86_400_000;
                      const dateKey = new Date(time).toISOString().slice(0, 10);
                      const day = byDate.get(dateKey);
                      const attempts = day?.attempts ?? 0;
                      const colorIdx =
                        attempts === 0 ? 0 : attempts < 4 ? 1 : attempts < 10 ? 2 : attempts < 20 ? 3 : 4;
                      return (
                        <span
                          key={dateKey}
                          title={`${dateKey}: ${attempts}`}
                          className={`size-3 rounded-[3px] ${
                            time < jan || time > end ? "invisible" : colors[colorIdx]
                          }`}
                        />
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Legend — bottom-right of grid */}
          <div className="mt-2 flex items-center justify-end gap-1 text-xs text-muted">
            {t("Ít hơn")}
            {colors.map((color) => (
              <i key={color} className={`size-3 rounded-[3px] ${color}`} />
            ))}
            {t("Nhiều hơn")}
          </div>
        </div>

        {/* ── Right: year picker ── */}
        <div className="shrink-0 md:w-16">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-stone-500 hidden md:block">
            {t("Năm")}
          </p>
          <div className="flex flex-row md:flex-col gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {years.map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => setYear(y)}
                className={
                  y === year
                    ? "shrink-0 rounded-lg px-2.5 py-1 text-sm font-bold text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/50"
                    : "shrink-0 rounded-lg px-2.5 py-1 text-sm font-medium text-slate-500 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-200 hover:bg-slate-100 dark:hover:bg-stone-800 transition-colors"
                }
              >
                {y}
              </button>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
