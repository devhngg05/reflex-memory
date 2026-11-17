import Link from "next/link";
import { requireUser } from "@/lib/session-guard";

export default async function LearnPage() {
  // Keep the check next to the data even when the shared layout has already checked access.
  const currentUser = await requireUser();
  return (
    <section>
      <span className="eyebrow">KHÔNG GIAN HỌC TẬP</span>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Chào {currentUser.name}!</h1>
      <p className="mt-4 text-slate-500">Bạn đã sẵn sàng cho hành trình học tập tại Reflex Academy.</p>
      <dl className="mt-8 grid max-w-xl grid-cols-3 gap-4 rounded-2xl border border-slate-200 bg-white p-6">
        {[{ label: "Cấp độ", value: currentUser.level }, { label: "Điểm XP", value: currentUser.xp }, { label: "Chuỗi ngày học", value: currentUser.streakCount }].map(({ label, value }) => <div key={label}><dt className="text-sm text-slate-500">{label}</dt><dd className="mt-2 text-2xl font-semibold text-violet-600">{value}</dd></div>)}
      </dl>
      {currentUser.role === "ADMIN" && <Link href="/admin" className="button-primary mt-8">Mở trang quản trị</Link>}
    </section>
  );
}
