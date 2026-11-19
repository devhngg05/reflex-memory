import { T } from "@/lib/i18n";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/features/auth/AuthForm";
import { AuthShell } from "@/components/features/auth/AuthShell";

export const metadata: Metadata = { title: "Đăng ký | Reflex Memory" };

async function RegisterForm({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const params = await searchParams;
  return <AuthForm mode="register" next={typeof params.next === "string" ? params.next : undefined} />;
}

export default function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return (
    <AuthShell title="Bắt đầu từ hôm nay." description="Tạo tài khoản và xây dựng thói quen học tập mỗi ngày.">
      <Suspense fallback={<p role="status" className="text-sm text-slate-500 dark:text-slate-400"><T message={"Đang tải biểu mẫu…"} /></p>}><RegisterForm searchParams={searchParams} /></Suspense>
    </AuthShell>
  );
}
