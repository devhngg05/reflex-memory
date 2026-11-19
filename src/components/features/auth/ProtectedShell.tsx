import { T } from "@/lib/i18n";
import { Suspense } from "react";
import type { ReactNode } from "react";
import { Brand } from "@/components/ui/Brand";
import { SignOutButton } from "@/components/features/auth/SignOutButton";
import { requireAdmin, requireUser } from "@/lib/session-guard";

async function AccessGate({ children, admin }: { children: ReactNode; admin: boolean }) {
  if (admin) await requireAdmin();
  else await requireUser();
  return children;
}

export function ProtectedShell({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 sm:px-10">
      <header className="flex items-center justify-between gap-4 py-7"><Brand /><SignOutButton /></header>
      <main className="py-12">
        <Suspense fallback={<p role="status" className="text-slate-500 dark:text-slate-400"><T message="Đang xác thực tài khoản…" /></p>}>
          <AccessGate admin={admin}>{children}</AccessGate>
        </Suspense>
      </main>
    </div>
  );
}
