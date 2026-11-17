import Link from "next/link";
import { ArrowLeft, BookOpen, Flame, Timer } from "lucide-react";
import type { ReactNode } from "react";
import { Brand } from "@/components/ui/Brand";

export function AuthShell({ title, description, children }: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-8 sm:px-10">
      <Brand />
      <div className="grid flex-1 items-center gap-16 py-12 lg:grid-cols-2">
        <aside className="hidden lg:block">
          <span className="eyebrow">MỖI NGÀY MỘT BƯỚC TIẾN</span>
          <h2 className="mt-6 max-w-md text-5xl font-semibold leading-tight tracking-tight">
            Kiến thức vững vàng.<br /><span className="text-violet-600">Phản xạ sẵn sàng.</span>
          </h2>
          <p className="mt-6 max-w-sm leading-7 text-slate-500">Biến thời gian ôn tập thành hành trình chinh phục chính mình. Bắt đầu từ một câu hỏi hôm nay.</p>
          <div className="mt-10 flex gap-3">
            {[{ Icon: BookOpen, label: "Ôn tập" }, { Icon: Timer, label: "Phản xạ" }, { Icon: Flame, label: "Thói quen" }].map(({ Icon, label }) => (
              <div key={label} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium">
                <Icon size={18} className="text-violet-600" aria-hidden="true" />{label}
              </div>
            ))}
          </div>
        </aside>
        <section className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">{description}</p>
          <div className="mt-8">{children}</div>
        </section>
      </div>
      <Link href="/" className="flex w-fit items-center gap-2 text-sm text-slate-500 hover:text-violet-700"><ArrowLeft size={16} aria-hidden="true" /> Về trang chủ</Link>
    </main>
  );
}
