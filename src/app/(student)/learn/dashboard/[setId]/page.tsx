import { T } from "@/lib/i18n";
import { Suspense } from "react";
import { requireUser } from "@/lib/session-guard";
import { Dashboard } from "@/components/features/learn/Dashboard";

interface DashboardPageProps {
  params: Promise<{ setId: string }>;
}

async function DashboardContent({ params }: DashboardPageProps) {
  await requireUser();
  const { setId } = await params;
  return <Dashboard setId={setId} />;
}

export default function DashboardPage({ params }: DashboardPageProps) {
  return (
    <div className="max-w-4xl mx-auto">
      <Suspense fallback={<p role="status" className="text-slate-500 dark:text-slate-400"><T message={"Đang tải thống kê…"} /></p>}>
        <DashboardContent params={params} />
      </Suspense>
    </div>
  );
}
