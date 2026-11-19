import { Suspense } from "react";
import { HallOfFame } from "@/components/features/arena/HallOfFame";
import { requireUser } from "@/lib/session-guard";
import { getHonors } from "@/lib/hall-of-fame";
import { T } from "@/lib/i18n";
async function Honors() {
  await requireUser();
  return <HallOfFame students={await getHonors()}/>;
}
export default function Page() {
  return <Suspense fallback={<p role="status"><T message="Đang tải…"/></p>}><Honors/></Suspense>;
}