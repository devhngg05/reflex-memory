import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { questionReports } from "@/db/schema";
import { listAdminReports } from "@/lib/admin-service";
import { apiHandler, json, readJson } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { requireAdmin } from "@/lib/session-guard";

export async function GET(request: Request) {
  return apiHandler(request, async () => {
    await requireAdmin({ api: true });
    return json(await listAdminReports(request));
  });
}
export async function PATCH(request: Request) {
  return apiHandler(request, async () => {
    await requireAdmin({ api: true });
    const input = await readJson(request, z.object({ reportId: z.string().uuid(), status: z.literal("RESOLVED") }).strict());
    const [report] = await getDb().update(questionReports).set({ status: input.status }).where(eq(questionReports.id, input.reportId)).returning({ id: questionReports.id, status: questionReports.status });
    if (!report) throw new ApiError(404, "NOT_FOUND", "Báo lỗi không tồn tại.");
    return json({ report });
  });
}
