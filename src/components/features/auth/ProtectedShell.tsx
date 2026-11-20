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
    <div className="min-w-0 w-full">
      <header className="sticky top-0 z-50 min-w-0 w-full max-w-full border-b border-border bg-surface">
        <div className="mx-auto flex min-h-16 min-w-0 w-full max-w-6xl items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <Brand className="min-w-0 shrink [&>span:last-child]:min-w-0 [&>span:last-child>span]:truncate" />
          <SignOutButton className="shrink-0" compact />
        </div>
      </header>
      <main className="mx-auto min-w-0 w-full max-w-6xl px-4 py-8 sm:px-6">
        <Suspense fallback={<p role="status" className="text-slate-500 dark:text-slate-400"><T message="Đang xác thực tài khoản…" /></p>}>
          <AccessGate admin={admin}>{children}</AccessGate>
        </Suspense>
      </main>
    </div>
  );
}
