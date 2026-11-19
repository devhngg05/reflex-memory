import { z } from "zod";
import { adminStudyPatchSchema, deleteStudySetByAdmin, listAdminStudySets, patchAdminStudySet } from "@/lib/admin-service";
import { apiHandler, json, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/session-guard";

export async function GET(request: Request) {
  return apiHandler(request, async () => {
    await requireAdmin({ api: true });
    return json(await listAdminStudySets(request));
  });
}
export async function PATCH(request: Request) {
  return apiHandler(request, async () => {
    await requireAdmin({ api: true });
    return json(await patchAdminStudySet(await readJson(request, adminStudyPatchSchema)));
  });
}
export async function DELETE(request: Request) {
  return apiHandler(request, async () => {
    await requireAdmin({ api: true });
    const schema = z.object({ setId: z.string().uuid() }).strict();
    const queryId = new URL(request.url).searchParams.get("setId");
    const { setId } = queryId !== null
      ? schema.parse({ setId: queryId })
      : await readJson(request, schema);
    await deleteStudySetByAdmin(setId);
    return json({ ok: true });
  });
}
