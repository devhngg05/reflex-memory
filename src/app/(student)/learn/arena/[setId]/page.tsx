import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/session-guard";
import { QuizPlayer } from "@/components/features/quiz/QuizPlayer";

async function ArenaQuiz({ params }: { params: Promise<{ setId: string }> }) {
  await requireUser();
  const { setId } = await params;
  return <QuizPlayer setId={setId} mode="arena" />;
}

export default function ArenaPlayPage({ params }: { params: Promise<{ setId: string }> }) {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/learn/arena" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-violet-700">
        <ArrowLeft size={16} aria-hidden="true" /> Thoát Đấu trường
      </Link>
      <Suspense fallback={<p role="status" className="text-slate-500">Đang tải bài đấu trường…</p>}>
        <ArenaQuiz params={params} />
      </Suspense>
    </div>
  );
}
