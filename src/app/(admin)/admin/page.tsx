import { T } from "@/lib/i18n";
import { Suspense } from "react";
import { AdminDashboard } from "@/components/features/admin/AdminDashboard";
import { requireAdmin } from "@/lib/session-guard";

async function AdminContent() {
  await requireAdmin();
  return <AdminDashboard />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={<p role="status" className="text-slate-500 dark:text-slate-400"><T message={"Đang tải trang quản trị…"} /></p>}>
      <AdminContent />
    </Suspense>
  );
}
