import { Suspense } from "react";
import { AdminDashboard } from "@/components/features/admin/AdminDashboard";
import { requireAdmin } from "@/lib/session-guard";

async function AdminContent() {
  await requireAdmin();
  return <AdminDashboard />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={<p role="status" className="text-slate-500">Đang tải trang quản trị…</p>}>
      <AdminContent />
    </Suspense>
  );
}
