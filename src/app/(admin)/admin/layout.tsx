import { T } from "@/lib/i18n";
import { Suspense } from "react";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/session-guard";

async function AdminAccess({ children }: { children: ReactNode }) {
  await requireAdmin();
  return children;
}
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<p role="status"><T message={"Đang kiểm tra quyền quản trị…"} /></p>}><AdminAccess>{children}</AdminAccess></Suspense>;
}
