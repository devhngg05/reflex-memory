import { T } from "@/lib/i18n";
import { Suspense } from "react";
import type { ReactNode } from "react";
import { requireStudentShell } from "@/lib/session-guard";

async function StudentAccessGate({ children }: { children: ReactNode }) {
  await requireStudentShell();
  return children;
}

export default function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background px-4">
          <p role="status" className="text-sm text-slate-500 dark:text-slate-400">
            <T message={"Đang xác thực không gian học tập…"} />
          </p>
        </div>
      }
    >
      <StudentAccessGate>{children}</StudentAccessGate>
    </Suspense>
  );
}
