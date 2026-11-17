import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { studySets } from "@/db/schema";
import { adminStudyPatchSchema, listAdminStudySets, patchAdminStudySet } from "@/lib/admin-service";
import { apiHandler, json, readJson } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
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
    const { setId } = await readJson(request, z.object({ setId: z.string().uuid() }).strict());
    const [removed] = await getDb().delete(studySets).where(and(eq(studySets.id, setId), ne(studySets.status, "PENDING"))).returning({ id: studySets.id });
    if (!removed) throw new ApiError(409, "SET_NOT_DELETABLE", "Bộ đề không tồn tại hoặc đang được AI xử lý.");
    return json({ deleted: removed.id });
  });
}
