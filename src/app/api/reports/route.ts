import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { knowledgeNodes, questionReports, questions } from "@/db/schema";
import { apiHandler, json, readJson } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { requireUser } from "@/lib/session-guard";
import { requireStudySet } from "@/lib/study-service";

export async function POST(request: Request) {
  return apiHandler(request, async () => {
    const me = await requireUser({ api: true });
    const input = await readJson(request, z.object({ questionId: z.string().uuid(), reason: z.string().trim().min(5).max(2000) }).strict());
    const db = getDb();
    const [question] = await db.select({ nodeId: questions.nodeId, setId: knowledgeNodes.setId }).from(questions).innerJoin(knowledgeNodes, eq(questions.nodeId, knowledgeNodes.id)).where(eq(questions.id, input.questionId)).limit(1);
    if (!question) throw new ApiError(404, "NOT_FOUND", "Câu hỏi không tồn tại.");
    await requireStudySet(me.id, question.setId);
    const [report] = await db.insert(questionReports).values({ userId: me.id, nodeId: question.nodeId, questionId: input.questionId, reason: input.reason }).returning({ id: questionReports.id });
    return json({ reportId: report.id }, 201);
  });
}
