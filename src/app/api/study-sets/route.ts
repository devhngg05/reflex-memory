import { and, asc, count, desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { knowledgeNodes, questions, studySets } from "@/db/schema";
import { apiHandler, json, pageQuery, queryParams, readJson } from "@/lib/api";
import { requireUser } from "@/lib/session-guard";
import { cloneOfficialStudySet, createStudySet } from "@/lib/study-service";

export const maxDuration = 120;
export async function GET(request: Request) {
  return apiHandler(request, async () => {
    const me = await requireUser({ api: true });
    const query = pageQuery.parse(queryParams(request));
    const db = getDb();
    const where = and(or(eq(studySets.creatorId, me.id), eq(studySets.isOfficial, true)), query.search ? ilike(studySets.title, `%${query.search}%`) : undefined);
    const [sets, totals] = await Promise.all([
      db.select({ id: studySets.id, creatorId: studySets.creatorId, title: studySets.title, status: studySets.status, isOfficial: studySets.isOfficial, createdAt: studySets.createdAt, questionCount: count(questions.id) }).from(studySets)
        .leftJoin(knowledgeNodes, eq(knowledgeNodes.setId, studySets.id)).leftJoin(questions, eq(questions.nodeId, knowledgeNodes.id)).where(where).groupBy(studySets.id).orderBy(desc(studySets.createdAt), asc(studySets.id)).limit(query.limit).offset((query.page - 1) * query.limit),
      db.select({ total: count() }).from(studySets).where(where),
    ]);
    return json({ sets, total: totals[0].total, page: query.page, limit: query.limit });
  });
}

const duration = z.union([z.literal(7), z.literal(30), z.literal(60)]).default(30);
const createSchema = z.union([
  z.object({ title: z.string().trim().min(1).max(200), sourceText: z.string().trim().min(30).max(15000), durationDays: duration }).strict(),
  z.object({ officialSetId: z.string().uuid(), durationDays: duration }).strict(),
]);
export async function POST(request: Request) {
  return apiHandler(request, async () => {
    const me = await requireUser({ api: true });
    const input = await readJson(request, createSchema);
    const result = "officialSetId" in input
      ? await cloneOfficialStudySet(input.officialSetId, me.id, input.durationDays)
      : await createStudySet(me.id, input.title, input.sourceText, input.durationDays);
    return json(result, result.reused ? 200 : 201);
  });
}
