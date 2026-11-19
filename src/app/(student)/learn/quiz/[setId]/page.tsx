import { T } from "@/lib/i18n";
import { Suspense } from "react";
import { requireUser } from "@/lib/session-guard";
import { QuizPlayer } from "@/components/features/quiz/QuizPlayer";

interface QuizPageProps {
  params: Promise<{ setId: string }>;
  searchParams: Promise<{ mode?: string; nodeId?: string }>;
}

async function QuizContent({ params, searchParams }: QuizPageProps) {
  await requireUser();
  const { setId } = await params;
  const { mode = "daily", nodeId } = await searchParams;

  const quizMode = mode === "arena" ? "arena" : "daily";

  return <QuizPlayer key={setId + (nodeId ?? "") + quizMode} nodeId={nodeId} setId={setId} mode={quizMode} />;
}

export default function QuizPage({ params, searchParams }: QuizPageProps) {
  return (
    <div className="max-w-4xl mx-auto">
      <Suspense fallback={<p role="status" className="text-slate-500 dark:text-slate-400"><T message={"Đang tải bài luyện…"} /></p>}>
        <QuizContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
