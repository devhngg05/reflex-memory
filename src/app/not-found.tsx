import { T } from "@/lib/i18n";
import Link from "next/link";
import { ArrowLeft, Compass, SearchX } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Brand } from "@/components/ui/Brand";
import { Card } from "@/components/ui/Card";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col justify-between px-4 py-10 sm:px-8">
      <header>
        <Brand />
      </header>

      <Card className="my-12 p-7 sm:p-10">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-primary-tint text-primary">
          <SearchX size={24} aria-hidden="true" />
        </div>

        <div className="mt-5">
          <Badge variant="sky"><T message={"404 · KHÔNG TÌM THẤY TRANG"} /></Badge>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          <T message={"Đường dẫn này không tồn tại hoặc đã được di chuyển."} />
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400 sm:text-base">
          <T message={"Có thể liên kết bạn truy cập đã cũ hoặc địa chỉ nhập chưa chính xác. Hãy quay lại không gian học tập hoặc trang chủ để tiếp tục hành trình rèn phản xạ."} />
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link href="/learn" className="button-primary">
            <Compass size={17} aria-hidden="true" />
            <T message={"Về trang học tập"} />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300 transition hover:border-orange-300 dark:hover:border-orange-800 hover:text-primary"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <T message={"Về trang chủ"} />
          </Link>
        </div>
      </Card>

      <footer className="text-xs text-slate-400">
        <T message={"Reflex Memory · Học vững, phản xạ nhanh."} />
      </footer>
    </main>
  );
}
