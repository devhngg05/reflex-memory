import { apiHandler, json } from "@/lib/api";
import { requireUser } from "@/lib/session-guard";
import { getHonors } from "@/lib/hall-of-fame";
export async function GET(request: Request) {
  return apiHandler(request, async () => {
    await requireUser({ api: true });
    return json({ students: await getHonors() });
  });
}