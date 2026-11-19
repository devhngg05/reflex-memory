import { z } from "zod";
import { apiHandler, json, queryParams } from "@/lib/api";
import { startQuiz } from "@/lib/quiz-service";
import { requireUser } from "@/lib/session-guard";

export async function GET(request: Request, context: { params: Promise<{ setId: string }> }) {
  return apiHandler(request, async () => {
    const me = await requireUser({ api: true });
    const setId = z.string().uuid().parse((await context.params).setId);
    const { mode, nodeId } = z.object({ nodeId: z.string().uuid().optional(), mode: z.enum(["daily", "arena"]).default("daily") }).parse(queryParams(request));
    return json({ ...await startQuiz(me.id, setId, mode, mode === "daily" ? nodeId : undefined), learner: { level: me.level, streak: me.streakCount } });
  });
}
