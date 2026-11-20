"use client";

import { useLanguage } from "@/lib/i18n";
import Link from "next/link";
import { ArrowLeft, BookOpen, Flame, Sparkles, Timer } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Brand } from "@/components/ui/Brand";
import { Card } from "@/components/ui/Card";

export function AuthShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-7 sm:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Brand />
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 transition hover:text-primary"
        >
          <ArrowLeft size={16} aria-hidden="true" /> {t("Về trang chủ")}
        </Link>
      </div>

      <div className="grid flex-1 items-center gap-12 py-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <aside className="hidden lg:block">
          <Badge variant="sky" size="lg" icon={<Sparkles size={13} />}>
            {t("MỖI NGÀY MỘT BƯỚC TIẾN")}
          </Badge>

          <h2 className="mt-6 max-w-md text-5xl font-bold leading-tight tracking-tight text-slate-900 dark:text-slate-100">
            {t("Kiến thức vững vàng.")}
            <br />
            <span className="text-primary">{t("Phản xạ sẵn sàng.")}</span>
          </h2>


          <div className="mt-9 grid max-w-md grid-cols-3 gap-3">
            {[
              { Icon: BookOpen, label: t("Ôn tập AI"), sub: t("10–50 câu/đề") },
              { Icon: Timer, label: t("Đấu trường"), sub: "Combo ×5" },
              { Icon: Flame, label: t("Streak lửa"), sub: t("Khiên bảo vệ") },
            ].map(({ Icon, label, sub }) => (
              <Card key={label} className="p-3.5">
                <span className="inline-flex size-8 items-center justify-center rounded-xl bg-primary-tint text-primary">
                  <Icon size={17} aria-hidden="true" />
                </span>
                <p className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">{label}</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{sub}</p>
              </Card>
            ))}
          </div>
        </aside>

        <Card className="mx-auto min-w-0 w-full max-w-md p-4 shadow-sm sm:p-9">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            {t(title)}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{t(description)}</p>
          <div className="mt-7">{children}</div>
        </Card>
      </div>
    </main>
  );
}
