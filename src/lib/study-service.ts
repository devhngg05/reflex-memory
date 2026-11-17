import "server-only";
import { and, asc, eq, or } from "drizzle-orm";
import { getDb } from "@/db";
import { knowledgeNodes, questions, roadmaps, studySets } from "@/db/schema";
import { ApiError } from "@/lib/api-error";
import { computeContentHash, generateStudyQuestions, persistGeneratedQuestions } from "@/lib/ai-service";
import { buildRoadmapSchedule } from "@/lib/memory-engine";

export async function requireStudySet(userId: string, setId: string) {
  const [set] = await getDb().select().from(studySets).where(and(eq(studySets.id, setId), or(eq(studySets.creatorId, userId), eq(studySets.isOfficial, true)))).limit(1);
  if (!set) throw new ApiError(404, "NOT_FOUND", "Không tìm thấy bộ đề.");
  return set;
}

function roadmap(userId: string, setId: string, durationDays: 7 | 30 | 60) {
  const scheduleDates = buildRoadmapSchedule(durationDays);
  return { userId, setId, durationDays, scheduleDates, startDate: scheduleDates[0], endDate: scheduleDates[scheduleDates.length - 1] };
}

async function copyStudySet(source: typeof studySets.$inferSelect, userId: string, durationDays: 7 | 30 | 60) {
  if (source.creatorId === userId) return { setId: source.id, reused: true };
  const contentHash = await computeContentHash(`copy:${userId}:${source.id}`);
  const db = getDb();
  const [existing] = await db.select({ id: studySets.id }).from(studySets).where(eq(studySets.contentHash, contentHash)).limit(1);
  if (existing) return { setId: existing.id, reused: true };
  const sourceNodes = await db.select().from(knowledgeNodes).where(eq(knowledgeNodes.setId, source.id)).orderBy(asc(knowledgeNodes.orderIndex));
  const sourceQuestions = await db.select({ question: questions }).from(questions).innerJoin(knowledgeNodes, eq(questions.nodeId, knowledgeNodes.id)).where(eq(knowledgeNodes.setId, source.id));
  if (!sourceNodes.length || !sourceQuestions.length) throw new ApiError(409, "SET_NOT_READY", "Bộ đề chưa có câu hỏi.");
  const setId = crypto.randomUUID();
  const nodeIds = new Map(sourceNodes.map((node) => [node.id, crypto.randomUUID()]));
  const newNodes = sourceNodes.map((node) => ({ ...node, id: nodeIds.get(node.id)!, setId }));
  const newQuestions = sourceQuestions.map(({ question }) => ({ ...question, id: crypto.randomUUID(), nodeId: nodeIds.get(question.nodeId)! }));
  try {
    await db.batch([
      db.insert(studySets).values({ id: setId, creatorId: userId, title: source.title, rawText: source.rawText, contentHash, sourceHash: source.sourceHash ?? source.contentHash, status: "READY", isOfficial: false }),
      db.insert(knowledgeNodes).values(newNodes),
      db.insert(questions).values(newQuestions),
      db.insert(roadmaps).values(roadmap(userId, setId, durationDays)),
    ]);
  } catch (error) {
    const [winner] = await getDb().select({ id: studySets.id }).from(studySets).where(eq(studySets.contentHash, contentHash)).limit(1);
    if (winner) return { setId: winner.id, reused: true };
    throw error;
  }
  return { setId, reused: true };
}

export async function cloneOfficialStudySet(sourceId: string, userId: string, durationDays: 7 | 30 | 60) {
  const source = await requireStudySet(userId, sourceId);
  if (!source.isOfficial || source.status !== "READY") throw new ApiError(404, "NOT_FOUND", "Bộ đề Official không khả dụng.");
  return copyStudySet(source, userId, durationDays);
}

export async function createStudySet(userId: string, title: string, rawText: string, durationDays: 7 | 30 | 60) {
  const hash = await computeContentHash(rawText);
  const db = getDb();
  const matchingSource = and(or(eq(studySets.sourceHash, hash), eq(studySets.contentHash, hash)), eq(studySets.status, "READY"));
  const [owned] = await db.select().from(studySets).where(and(matchingSource, eq(studySets.creatorId, userId))).limit(1);
  if (owned) return { setId: owned.id, reused: true };
  const [cached] = await db.select().from(studySets).where(matchingSource).orderBy(asc(studySets.createdAt), asc(studySets.id)).limit(1);
  if (cached) return copyStudySet(cached, userId, durationDays);

  const setId = crypto.randomUUID();
  const [reserved] = await db.insert(studySets).values({ id: setId, creatorId: userId, title, rawText, contentHash: hash, sourceHash: hash })
    .onConflictDoNothing({ target: studySets.contentHash }).returning();
  if (!reserved) {
    const [existing] = await db.select().from(studySets).where(eq(studySets.contentHash, hash)).limit(1);
    if (existing?.status === "READY") return copyStudySet(existing, userId, durationDays);
    // Failed jobs are retryable by their creator; competing requests never both call AI.
    if (existing?.creatorId === userId && (existing.status === "FAILED" || (existing.status === "PENDING" && Date.now() - existing.createdAt.getTime() > 300_000))) {
      const [claimed] = await db.update(studySets).set({ status: "PENDING", createdAt: new Date() }).where(and(eq(studySets.id, existing.id), eq(studySets.status, existing.status), eq(studySets.createdAt, existing.createdAt))).returning();
      if (claimed) return finishGeneration(claimed.id, userId, rawText, durationDays);
    }
    throw new ApiError(409, "GENERATION_IN_PROGRESS", "Tài liệu này đang được xử lý hoặc chưa sẵn sàng. Vui lòng thử lại sau.");
  }
  return finishGeneration(reserved.id, userId, rawText, durationDays);
}

async function finishGeneration(setId: string, userId: string, rawText: string, durationDays: 7 | 30 | 60) {
  try {
    const data = await generateStudyQuestions(rawText);
    await persistGeneratedQuestions(setId, data, roadmap(userId, setId, durationDays));
  } catch (error) {
    await getDb().update(studySets).set({ status: "FAILED" }).where(eq(studySets.id, setId));
    throw error;
  }
  return { setId, reused: false };
}
