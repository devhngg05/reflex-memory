"use client";

import { useLanguage } from "@/lib/i18n";


import Link from "next/link";
import { AlertTriangle, Compass, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function LearnError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="mx-auto max-w-xl py-10">
      <Card className="p-7 sm:p-9">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950 text-danger">
          <AlertTriangle size={24} aria-hidden="true" />
        </div>

        <div className="mt-5">
          <Badge variant="red">{t("GIÁN ĐOẠN TẠM THỜI")}</Badge>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {t("Đã xảy ra sự cố khi tải màn hình học tập.")}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {t("Tiến độ XP và chuỗi Streak của bạn vẫn được bảo toàn an toàn trên hệ thống. Vui lòng thử tải lại trang hoặc quay về Kho học liệu.")}
        </p>

        {error.digest && (
          <p className="mt-3 rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2 font-mono text-xs text-slate-400">
            {t("Mã tham chiếu:")} {error.digest}
          </p>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="primary"
            size="lg"
            leftIcon={<RotateCcw size={16} />}
            onClick={() => reset()}
          >
            {t("Thử lại ngay")}
          </Button>

          <Link
            href="/learn"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300 transition hover:border-orange-300 dark:hover:border-orange-800 hover:text-primary"
          >
            <Compass size={16} aria-hidden="true" />
            {t("Về Kho học liệu")}
          </Link>
        </div>
      </Card>
    </div>
  );
}
