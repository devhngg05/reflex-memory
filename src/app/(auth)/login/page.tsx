import { T } from "@/lib/i18n";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/features/auth/AuthForm";
import { AuthShell } from "@/components/features/auth/AuthShell";

export const metadata: Metadata = { title: "Đăng nhập | Reflex Memory" };

async function LoginForm({ searchParams }: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  return <AuthForm mode="login" next={typeof params.next === "string" ? params.next : undefined} blocked={params.error === "blocked"} />;
}

export default function LoginPage({ searchParams }: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <AuthShell title="Chào mừng trở lại!" description="Đăng nhập để tiếp tục hành trình học tập của bạn.">
      <Suspense fallback={<p role="status" className="text-sm text-slate-500 dark:text-slate-400"><T message={"Đang tải biểu mẫu…"} /></p>}><LoginForm searchParams={searchParams} /></Suspense>
    </AuthShell>
  );
}
