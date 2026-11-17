import "server-only";
import { and, asc, count, desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { knowledgeNodes, questionReports, questions, studySets, user } from "@/db/schema";
import { pageQuery, queryParams } from "@/lib/api";
import { ApiError } from "@/lib/api-error";

export async function getAdminOverview() {
  const db = getDb();
  const [students, sets, questionCount, reports] = await Promise.all([
    db.select({ total: count() }).from(user).where(eq(user.role, "STUDENT")),
    db.select({ total: count() }).from(studySets),
    db.select({ total: count() }).from(questions),
    db.select({ total: count() }).from(questionReports).where(eq(questionReports.status, "OPEN")),
  ]);
  return { students: students[0].total, studySets: sets[0].total, questions: questionCount[0].total, openReports: reports[0].total };
}

export async function listAdminUsers(request: Request) {
  const query = pageQuery.extend({ status: z.enum(["ACTIVE", "BLOCKED"]).optional() }).parse(queryParams(request));
  const where = and(eq(user.role, "STUDENT"), query.status ? eq(user.status, query.status) : undefined, query.search ? or(ilike(user.email, `%${query.search}%`), ilike(user.name, `%${query.search}%`)) : undefined);
  const db = getDb();
  const [users, totals, summary] = await Promise.all([
    db.select({ id: user.id, name: user.name, email: user.email, status: user.status, role: user.role, xp: user.xp, level: user.level, createdAt: user.createdAt }).from(user).where(where).orderBy(desc(user.createdAt), asc(user.id)).limit(query.limit).offset((query.page - 1) * query.limit),
    db.select({ total: count() }).from(user).where(where), getAdminOverview(),
  ]);
  return { users, total: totals[0].total, page: query.page, limit: query.limit, summary };
}

export async function listAdminStudySets(request: Request) {
  const query = pageQuery.extend({ setId: z.string().uuid().optional(), official: z.enum(["true", "false"]).optional() }).parse(queryParams(request));
  const where = and(query.search ? ilike(studySets.title, `%${query.search}%`) : undefined, query.official ? eq(studySets.isOfficial, query.official === "true") : undefined);
  const db = getDb();
  const [sets, totals] = await Promise.all([
    db.select({ id: studySets.id, title: studySets.title, creatorName: user.name, isOfficial: studySets.isOfficial, status: studySets.status, createdAt: studySets.createdAt, questionCount: count(questions.id) })
      .from(studySets).innerJoin(user, eq(studySets.creatorId, user.id)).leftJoin(knowledgeNodes, eq(knowledgeNodes.setId, studySets.id)).leftJoin(questions, eq(questions.nodeId, knowledgeNodes.id))
      .where(where).groupBy(studySets.id, user.name).orderBy(desc(studySets.createdAt), asc(studySets.id)).limit(query.limit).offset((query.page - 1) * query.limit),
    db.select({ total: count() }).from(studySets).where(where),
  ]);
  const detail = query.setId ? await getAdminSetDetail(query.setId) : null;
  return { sets, total: totals[0].total, page: query.page, limit: query.limit, detail };
}

async function getAdminSetDetail(setId: string) {
  const db = getDb();
  const [set] = await db.select({ id: studySets.id, title: studySets.title, isOfficial: studySets.isOfficial, status: studySets.status }).from(studySets).where(eq(studySets.id, setId)).limit(1);
  if (!set) throw new ApiError(404, "NOT_FOUND", "Bộ đề không tồn tại.");
  const rows = await db.select({ id: questions.id, nodeId: questions.nodeId, topicName: knowledgeNodes.topicName, questionText: questions.questionText, options: questions.options, correctAnswer: questions.correctAnswer, explanation: questions.explanation, isVerified: questions.isVerified })
    .from(questions).innerJoin(knowledgeNodes, eq(questions.nodeId, knowledgeNodes.id)).where(eq(knowledgeNodes.setId, setId)).orderBy(asc(knowledgeNodes.orderIndex), asc(questions.id));
  return { ...set, questions: rows };
}

export const adminStudyPatchSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("official"), setId: z.string().uuid(), isOfficial: z.boolean() }).strict(),
  z.object({ action: z.literal("question"), questionId: z.string().uuid(), questionText: z.string().trim().min(1).max(2000), options: z.array(z.string().trim().min(1).max(1000)).length(4), correctAnswer: z.number().int().min(0).max(3), explanation: z.string().trim().max(3000).nullable() }).strict(),
]);

export async function patchAdminStudySet(input: z.infer<typeof adminStudyPatchSchema>) {
  const db = getDb();
  if (input.action === "official") {
    const [set] = await db.update(studySets).set({ isOfficial: input.isOfficial }).where(and(eq(studySets.id, input.setId), eq(studySets.status, "READY"))).returning({ id: studySets.id, isOfficial: studySets.isOfficial });
    if (!set) throw new ApiError(409, "SET_NOT_READY", "Bộ đề không tồn tại hoặc chưa sẵn sàng.");
    return { set };
  }
  const { questionId, questionText, options, correctAnswer, explanation } = input;
  const [question] = await db.update(questions).set({ questionText, options, correctAnswer, explanation, isVerified: true }).where(eq(questions.id, questionId)).returning();
  if (!question) throw new ApiError(404, "NOT_FOUND", "Câu hỏi không tồn tại.");
  return { question };
}

export async function listAdminReports(request: Request) {
  const query = pageQuery.extend({ status: z.enum(["OPEN", "RESOLVED", "DISMISSED"]).optional() }).parse(queryParams(request));
  const where = and(query.status ? eq(questionReports.status, query.status) : undefined, query.search ? or(ilike(questionReports.reason, `%${query.search}%`), ilike(user.email, `%${query.search}%`)) : undefined);
  const db = getDb();
  const [reports, totals] = await Promise.all([
    db.select({ id: questionReports.id, reason: questionReports.reason, status: questionReports.status, createdAt: questionReports.createdAt, userName: user.name, userEmail: user.email, questionId: questions.id, questionText: questions.questionText, setId: studySets.id, setTitle: studySets.title, topicName: knowledgeNodes.topicName })
      .from(questionReports).innerJoin(user, eq(questionReports.userId, user.id)).innerJoin(questions, eq(questionReports.questionId, questions.id)).innerJoin(knowledgeNodes, eq(questionReports.nodeId, knowledgeNodes.id)).innerJoin(studySets, eq(knowledgeNodes.setId, studySets.id))
      .where(where).orderBy(desc(questionReports.createdAt), asc(questionReports.id)).limit(query.limit).offset((query.page - 1) * query.limit),
    db.select({ total: count() }).from(questionReports).innerJoin(user, eq(questionReports.userId, user.id)).where(where),
  ]);
  return { reports, total: totals[0].total, page: query.page, limit: query.limit };
}
