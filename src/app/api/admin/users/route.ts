import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { user } from "@/db/schema";
import { listAdminUsers } from "@/lib/admin-service";
import { apiHandler, json, readJson } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { requireAdmin } from "@/lib/session-guard";

export async function GET(request: Request) {
  return apiHandler(request, async () => {
    await requireAdmin({ api: true });
    return json(await listAdminUsers(request));
  });
}
export async function PATCH(request: Request) {
  return apiHandler(request, async () => {
    await requireAdmin({ api: true });
    const input = await readJson(request, z.object({ userId: z.string().min(1).max(100), status: z.enum(["ACTIVE", "BLOCKED"]) }).strict());
    const [changed] = await getDb().update(user).set({ status: input.status }).where(and(eq(user.id, input.userId), eq(user.role, "STUDENT"))).returning({ id: user.id, status: user.status });
    if (!changed) throw new ApiError(404, "NOT_FOUND", "Học viên không tồn tại. Không thể khóa quản trị viên.");
    return json({ user: changed });
  });
}
