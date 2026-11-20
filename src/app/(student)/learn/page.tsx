import { WelcomeHeroBanner } from "@/components/features/learn/WelcomeHeroBanner";
import { dayInVietnam } from "@/lib/memory-engine";
import { HallOfFame } from "@/components/features/arena/HallOfFame";
import { getHonors } from "@/lib/hall-of-fame";
import { T } from "@/lib/i18n";
import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { LearnHub } from "@/components/features/learn/LearnHub";
import { requireUser } from "@/lib/session-guard";
import { getStudentProfileWithStats, listStudySetsForUser } from "@/lib/study-service";

async function StudySets() {
  const user = await requireUser();
  const [students, profile, library] = await Promise.all([
    getHonors(5),
    getStudentProfileWithStats(user.id),
    listStudySetsForUser(user.id, { page: 1, limit: 50, search: "", officialOnly: true }),
  ]);
  return <div className="grid min-w-0 w-full grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,265px)]"><div className="min-w-0 w-full space-y-5"><WelcomeHeroBanner profile={profile} today={dayInVietnam()}/><LearnHub profile={profile} library={library} /></div><aside className="min-w-0 w-full space-y-4 lg:sticky lg:top-20"><HallOfFame students={students} compact/></aside></div>;
}

export default function LearnPage() {
  return (
    <div className="min-w-0 w-full space-y-8">
      <div className="flex min-w-0 w-full flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 w-full sm:flex-1">
          <span className="eyebrow"><T message={"KHÔNG GIAN HỌC TẬP"} /></span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            <T message={"Luyện trắc nghiệm"} />
          </h1>
          <p className="mt-2 text-slate-500 dark:text-slate-400">
            <T message={"Chọn bộ đề để luyện tập hoặc tạo bộ đề từ tài liệu của bạn."} />
          </p>
        </div>

        <Link
          href="/learn/create"
          className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-primary-hover sm:w-auto"
        >
          <Plus size={17} aria-hidden="true" />
          <T message={"Tạo bộ đề mới"} />
        </Link>
      </div>

      <Suspense
        fallback={<p role="status" className="text-slate-500 dark:text-slate-400"><T message={"Đang tải bộ đề…"} /></p>}
      >
        <StudySets />
      </Suspense>
    </div>
  );
}
