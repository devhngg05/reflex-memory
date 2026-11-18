import { Suspense } from "react";
import { requireUser } from "@/lib/session-guard";
import { LearnHub } from "@/components/features/learn/LearnHub";

async function StudySets() {
  await requireUser();
  return <LearnHub />;
}

export default function LearnPage() {
  return (
    <div className="space-y-8">
      <div>
        <span className="eyebrow">KHÔNG GIAN HỌC TẬP</span>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Luyện trắc nghiệm</h1>
        <p className="mt-2 text-slate-500">Chọn bộ đề để luyện tập hoặc tạo bộ đề từ tài liệu của bạn.</p>
      </div>
      <Suspense fallback={<p role="status" className="text-slate-500">Đang tải bộ đề…</p>}>
        <StudySets />
      </Suspense>
    </div>
  );
}
