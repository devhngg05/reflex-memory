import Link from "next/link";
import { ArrowRight, BookOpen, Check, Flame, Sparkles, Timer, TrendingUp } from "lucide-react";
import { Brand } from "@/components/ui/Brand";

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 sm:px-10">
      <header className="flex items-center justify-between gap-4 py-7">
        <Brand />
        <Link href="/login" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold transition hover:border-violet-300 hover:text-violet-700">Đăng nhập</Link>
      </header>
      <main>
        <section className="grid items-center gap-14 py-16 lg:grid-cols-[1.15fr_1fr] lg:py-24">
          <div>
            <span className="eyebrow"><Sparkles size={14} aria-hidden="true" /> HỌC CHỦ ĐỘNG, NHỚ LÂU HƠN</span>
            <h1 className="mt-7 text-5xl font-semibold leading-[1.12] tracking-tight sm:text-6xl">Hiểu sâu kiến thức.<br /><span className="text-violet-600">Bứt phá phản xạ.</span></h1>
            <p className="mt-7 max-w-lg text-lg leading-8 text-slate-500">Ôn tập trắc nghiệm, thử sức trong đấu trường 60 giây và biến từng ngày học thành một bước tiến.</p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link href="/register" className="button-primary">Bắt đầu học ngay <ArrowRight size={19} aria-hidden="true" /></Link>
              <Link href="/login" className="px-2 py-3 text-sm font-semibold text-slate-600 hover:text-violet-700">Tôi đã có tài khoản</Link>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm text-slate-500"><Check size={16} className="text-emerald-600" aria-hidden="true" /> Bắt đầu nhỏ. Tiến bộ mỗi ngày.</p>
          </div>
          <div className="relative rounded-[2rem] border border-violet-100 bg-violet-50 p-7 sm:p-10">
            <div className="mb-6 flex items-center justify-between text-xs font-semibold uppercase tracking-widest text-violet-500"><span>Hành trình của bạn</span><span className="rounded-full bg-white px-3 py-1.5">Học · Luyện · Tiến bộ</span></div>
            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3"><span className="rounded-xl bg-violet-100 p-3 text-violet-600"><BookOpen size={23} aria-hidden="true" /></span><div><p className="text-xs font-medium text-slate-400">BƯỚC 01</p><h2 className="mt-1 font-semibold">Nắm vững kiến thức</h2></div></div>
              <p className="mt-5 text-sm leading-6 text-slate-500">Chia nhỏ nội dung. Luyện tập từng chủ đề. Hiểu rõ sau mỗi câu trả lời.</p>
            </div>
            <div className="mx-5 h-6 border-l-2 border-dashed border-violet-200" />
            <div className="flex items-center gap-4 rounded-2xl bg-slate-900 p-6 text-white shadow-sm"><Timer size={32} className="shrink-0 text-lime-300" aria-hidden="true" /><div><p className="text-xs font-medium text-slate-400">BƯỚC 02</p><h2 className="mt-1 font-semibold">60 giây để vượt lên chính mình</h2><p className="mt-2 text-sm text-slate-400">Nhanh hơn. Chính xác hơn.</p></div></div>
            <div className="mx-5 h-6 border-l-2 border-dashed border-violet-200" />
            <div className="flex items-center gap-3 rounded-2xl border border-orange-100 bg-orange-50 p-5"><Flame size={25} className="text-orange-500" aria-hidden="true" /><p className="text-sm font-medium text-orange-900">BƯỚC 03 · Giữ lửa học tập mỗi ngày</p></div>
          </div>
        </section>
        <section className="border-t border-slate-200 py-14">
          <p className="eyebrow">MỘT NHỊP HỌC, NHIỀU BƯỚC TIẾN</p>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {[{ Icon: BookOpen, title: "Ôn tập có trọng tâm", description: "Luyện trắc nghiệm theo từng chủ đề để hiểu chắc những điều bạn đang học." }, { Icon: Timer, title: "Rèn phản xạ 60 giây", description: "Thử thách tốc độ trả lời và độ chính xác trong mỗi lượt đấu trường." }, { Icon: TrendingUp, title: "Nhìn thấy tiến bộ", description: "Tích lũy XP, nâng cấp độ và duy trì chuỗi ngày học tập của riêng bạn." }].map(({ Icon, title, description }) => (
              <article key={title}><Icon size={24} className="mb-5 text-violet-600" aria-hidden="true" /><h2 className="font-semibold">{title}</h2><p className="mt-3 text-sm leading-7 text-slate-500">{description}</p></article>
            ))}
          </div>
        </section>
      </main>
      <footer className="border-t border-slate-200 py-7 text-sm text-slate-400">Reflex Academy · Học vững, phản xạ nhanh.</footer>
    </div>
  );
}
