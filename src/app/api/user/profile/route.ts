import { apiHandler, json, readJson } from "@/lib/api";
import { requireUser } from "@/lib/session-guard";
import {
  getStudentProfileWithStats,
  updateStudentProfile,
  updateStudentProfileSchema,
} from "@/lib/study-service";

export async function GET(request: Request) {
  return apiHandler(request, async () => {
    const me = await requireUser({ api: true });
    const profile = await getStudentProfileWithStats(me.id);
    return json(profile);
  });
}

export async function PATCH(request: Request) {
  return apiHandler(request, async () => {
    const me = await requireUser({ api: true });
    const input = await readJson(request, updateStudentProfileSchema);
    const updated = await updateStudentProfile(me.id, input);
    return json(updated);
  });
}
