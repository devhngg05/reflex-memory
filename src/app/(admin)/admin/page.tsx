import { AdminDashboard } from "@/components/features/admin/AdminDashboard";
import { requireAdmin } from "@/lib/session-guard";

export default async function AdminPage() {
  await requireAdmin();
  return <AdminDashboard />;
}
