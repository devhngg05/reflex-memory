import "server-only";

import { and, asc, avg, count, desc, eq, ilike, isNotNull, max, or, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  attemptLogs,
  knowledgeNodes,
  questions,
  quizSessions,
  roadmaps,
  studySets,
  user,
} from "@/db/schema";
import {
  computeContentHash,
  generateStudyQuestions,
  persistGeneratedQuestions,
} from "@/lib/ai-service";
import type { GenerateStudyQuestionsOptions } from "@/lib/ai-service";
import { ApiError } from "@/lib/api-error";
import { dayInVietnam, buildRoadmapSchedule } from "@/lib/memory-engine";
import type {
  StudySetDetail,
  StudySetsResponse,
  StudySetStatus,
  StudySetSummary,
  KnowledgeBranch,
  UpdateUserProfileInput,
  UserProfile,
} from "@/types/student";

export const imageUrlOrUploadPathSchema = z
  .string()
  .trim()
  .max(2048, "Đường dẫn ảnh quá dài.")
  .refine(
    (value) => {
      if (value === "") return true;
      if (value.startsWith("/uploads/")) return !value.includes("..") && !value.includes("\\");
      try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Đường dẫn ảnh không hợp lệ." },
  )
  .transform((value) => (value === "" ? null : value));

const nullableTrimmedText = (maxLength: number, label: string) =>
  z
    .string()
    .trim()
    .max(maxLength, `${label} tối đa ${maxLength} ký tự.`)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional();

export const updateStudentProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Tên cần ít nhất 2 ký tự.")
      .max(80, "Tên tối đa 80 ký tự.")
      .optional(),
    image: imageUrlOrUploadPathSchema.nullable().optional(),
    coverImage: imageUrlOrUploadPathSchema.nullable().optional(),
    bio: nullableTrimmedText(500, "Giới thiệu bản thân"),
    school: nullableTrimmedText(160, "Trường / lớp / đơn vị"),
    major: nullableTrimmedText(160, "Chuyên ngành / môn trọng tâm"),
    studyGoal: nullableTrimmedText(300, "Mục tiêu học tập"),
    targetScore: nullableTrimmedText(60, "Điểm mục tiêu"),
  })
  .strict();

function normalizeSetStatus(status: string): StudySetStatus {
  if (status === "READY" || status === "PENDING" || status === "FAILED") {
    return status;
  }
  return "FAILED";
}

export async function requireStudySet(userId: string, setId: string) {
  const [set] = await getDb()
    .select()
    .from(studySets)
    .where(
      and(
        eq(studySets.id, setId),
        or(eq(studySets.creatorId, userId), eq(studySets.isOfficial, true)),
      ),
    )
    .limit(1);
  if (!set) throw new ApiError(404, "NOT_FOUND", "Không tìm thấy bộ đề.");
  return set;
}

export async function listStudySetsForUser(
  userId: string,
  query: { page: number; limit: number; search: string; officialOnly?: boolean },
): Promise<StudySetsResponse> {
  const db = getDb();
  const where = and(
    query.officialOnly ? eq(studySets.isOfficial, true) : or(eq(studySets.creatorId, userId), eq(studySets.isOfficial, true)),
    query.search ? ilike(studySets.title, `%${query.search}%`) : undefined,
  );

  const [rows, totals] = await Promise.all([
    db
      .select({
        id: studySets.id,
        creatorId: studySets.creatorId,
        title: studySets.title,
        status: studySets.status,
        isOfficial: studySets.isOfficial,
        createdAt: studySets.createdAt,
        questionCount: count(questions.id),
        authorId: user.id,
        authorName: user.name,
        authorImage: user.image,
        authorSchool: user.school,
        authorXp: user.xp,
        authorLevel: user.level,
      })
      .from(studySets)
      .innerJoin(user, eq(studySets.creatorId, user.id))
      .leftJoin(knowledgeNodes, eq(knowledgeNodes.setId, studySets.id))
      .leftJoin(questions, eq(questions.nodeId, knowledgeNodes.id))
      .where(where)
      .groupBy(
        studySets.id,
        user.id,
        user.name,
        user.image,
        user.school,
        user.xp,
        user.level,
      )
      .orderBy(desc(studySets.createdAt), asc(studySets.id))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit),
    db.select({ total: count() }).from(studySets).where(where),
  ]);

  const sets: StudySetSummary[] = rows.map((row) => ({
    id: row.id,
    creatorId: row.creatorId,
    title: row.title,
    status: normalizeSetStatus(row.status),
    isOfficial: row.isOfficial,
    createdAt: row.createdAt.toISOString(),
    questionCount: row.questionCount,
    author: {
      id: row.authorId,
      name: row.authorName,
      image: row.authorImage,
      school: row.authorSchool,
      xp: row.authorXp,
      level: row.authorLevel,
    },
  }));

  return {
    sets,
    total: totals[0]?.total ?? 0,
    page: query.page,
    limit: query.limit,
  };
}

export async function getStudySetDetail(
  userId: string,
  setId: string,
): Promise<StudySetDetail> {
  const db = getDb();
  const [setRow] = await db
    .select({
      id: studySets.id,
      creatorId: studySets.creatorId,
      title: studySets.title,
      status: studySets.status,
      isOfficial: studySets.isOfficial,
      createdAt: studySets.createdAt,
      authorId: user.id,
      authorName: user.name,
      authorImage: user.image,
      authorSchool: user.school,
      authorXp: user.xp,
      authorLevel: user.level,
    })
    .from(studySets)
    .innerJoin(user, eq(studySets.creatorId, user.id))
    .where(
      and(
        eq(studySets.id, setId),
        or(eq(studySets.creatorId, userId), eq(studySets.isOfficial, true)),
      ),
    )
    .limit(1);

  if (!setRow) {
    throw new ApiError(404, "NOT_FOUND", "Không tìm thấy bộ đề.");
  }

  const nodeRows = await db
    .select({
      id: knowledgeNodes.id,
      topicName: knowledgeNodes.topicName,
      coreSummary: knowledgeNodes.coreSummary,
      orderIndex: knowledgeNodes.orderIndex,
      questionCount: count(questions.id),
    })
    .from(knowledgeNodes)
    .leftJoin(questions, eq(questions.nodeId, knowledgeNodes.id))
    .where(eq(knowledgeNodes.setId, setId))
    .groupBy(
      knowledgeNodes.id,
      knowledgeNodes.topicName,
      knowledgeNodes.coreSummary,
      knowledgeNodes.orderIndex,
    )
    .orderBy(asc(knowledgeNodes.orderIndex), asc(knowledgeNodes.id));

  const questionCount = nodeRows.reduce((sum, node) => sum + node.questionCount, 0);

  return {
    id: setRow.id,
    creatorId: setRow.creatorId,
    title: setRow.title,
    status: normalizeSetStatus(setRow.status),
    isOfficial: setRow.isOfficial,
    createdAt: setRow.createdAt.toISOString(),
    questionCount,
    author: {
      id: setRow.authorId,
      name: setRow.authorName,
      image: setRow.authorImage,
      school: setRow.authorSchool,
      xp: setRow.authorXp,
      level: setRow.authorLevel,
    },
    nodes: nodeRows,
  };
}

export async function getActivityDays(userId: string, setId?: string) {
  const day = sql<string>`to_char(${attemptLogs.createdAt} + interval '7 hours', 'YYYY-MM-DD')`;
  return getDb().select({ date: day, attempts: count(),
    correct: sql`count(*) filter (where ${attemptLogs.isCorrect})`.mapWith(Number),
    xp: sql`sum(case when ${attemptLogs.isCorrect} then 10 * ${attemptLogs.comboMultiplier} else 0 end)`.mapWith(Number),
  }).from(attemptLogs).innerJoin(knowledgeNodes, eq(knowledgeNodes.id, attemptLogs.nodeId))
    .where(and(eq(attemptLogs.userId, userId), setId ? eq(knowledgeNodes.setId, setId) : undefined))
    .groupBy(day).orderBy(day);
}

export async function getStudentProfileWithStats(userId: string): Promise<UserProfile> {
  const db = getDb();
  const [activity, userRows, setStats, attemptStats, correctStats, sessionStats] = await Promise.all([
    getActivityDays(userId),
    db.select().from(user).where(eq(user.id, userId)).limit(1),
    db.select({ total: count() }).from(studySets).where(eq(studySets.creatorId, userId)),
    db
      .select({
        totalAttempts: count(),
        lastStudy: max(attemptLogs.createdAt),
        avgReflex: avg(attemptLogs.reflexScore),
      })
      .from(attemptLogs)
      .where(eq(attemptLogs.userId, userId)),
    db
      .select({ correctAttempts: count() })
      .from(attemptLogs)
      .where(and(eq(attemptLogs.userId, userId), eq(attemptLogs.isCorrect, true))),
    db
      .select({ completedQuizzes: count() })
      .from(quizSessions)
      .where(and(eq(quizSessions.userId, userId), isNotNull(quizSessions.submittedAt))),
  ]);

  const me = userRows[0];
  if (!me) {
    throw new ApiError(404, "NOT_FOUND", "Không tìm thấy hồ sơ người dùng.");
  }

  const studySetsCount = setStats[0]?.total ?? 0;
  const totalAttempts = attemptStats[0]?.totalAttempts ?? 0;
  const correctAttempts = correctStats[0]?.correctAttempts ?? 0;
  const completedQuizzes = sessionStats[0]?.completedQuizzes ?? 0;

  const accuracyRate =
    totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 1000) / 10 : 0;
  const averageScore =
    totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) / 10 : 0;

  const rawAvgReflex = Number(attemptStats[0]?.avgReflex ?? 0);
  const avgReflexScore = Number.isFinite(rawAvgReflex)
    ? Math.min(10, Math.max(0, Math.round(rawAvgReflex * 100) / 100))
    : 0;

  return {
    id: me.id,
    activity,
    name: me.name,
    email: me.email,
    image: me.image,
    coverImage: me.coverImage,
    bio: me.bio,
    school: me.school,
    major: me.major,
    studyGoal: me.studyGoal,
    targetScore: me.targetScore,
    role: me.role,
    status: me.status,
    xp: me.xp,
    level: me.level,
    streakCount: me.streakCount,
    streakFreezeCount: me.streakFreezeCount,
    lastStudyDate: attemptStats[0]?.lastStudy ? dayInVietnam(attemptStats[0].lastStudy) : null,
    lastActiveDate: me.lastActiveDate,
    createdAt: me.createdAt.toISOString(),
    updatedAt: me.updatedAt.toISOString(),
    stats: {
      xp: me.xp,
      level: me.level,
      streakCount: me.streakCount,
      streakFreezeCount: me.streakFreezeCount,
      studySetsCount,
      totalAttempts,
      completedQuizzes,
      averageScore,
      accuracyRate,
      avgReflexScore,
    },
  };
}

export async function updateStudentProfile(
  userId: string,
  data: UpdateUserProfileInput,
): Promise<UserProfile> {
  const updates: Partial<typeof user.$inferInsert> = {};

  if (data.name !== undefined) updates.name = data.name;
  if (data.image !== undefined) updates.image = data.image;
  if (data.coverImage !== undefined) updates.coverImage = data.coverImage;
  if (data.bio !== undefined) updates.bio = data.bio;
  if (data.school !== undefined) updates.school = data.school;
  if (data.major !== undefined) updates.major = data.major;
  if (data.studyGoal !== undefined) updates.studyGoal = data.studyGoal;
  if (data.targetScore !== undefined) updates.targetScore = data.targetScore;

  if (Object.keys(updates).length > 0) {
    updates.updatedAt = new Date();
    const [updated] = await getDb()
      .update(user)
      .set(updates)
      .where(eq(user.id, userId))
      .returning({ id: user.id });

    if (!updated) {
      throw new ApiError(404, "NOT_FOUND", "Không tìm thấy người dùng.");
    }
  }

  return getStudentProfileWithStats(userId);
}

function roadmap(userId: string, setId: string, durationDays: 7 | 30 | 60) {
  const scheduleDates = buildRoadmapSchedule(durationDays);
  return {
    userId,
    setId,
    durationDays,
    scheduleDates,
    startDate: scheduleDates[0],
    endDate: scheduleDates[scheduleDates.length - 1],
  };
}

async function copyStudySet(
  source: typeof studySets.$inferSelect,
  userId: string,
  durationDays: 7 | 30 | 60,
) {
  if (source.creatorId === userId) return { setId: source.id, reused: true };
  const contentHash = await computeContentHash(`copy:${userId}:${source.id}`);
  const db = getDb();
  const [existing] = await db
    .select({ id: studySets.id })
    .from(studySets)
    .where(eq(studySets.contentHash, contentHash))
    .limit(1);
  if (existing) return { setId: existing.id, reused: true };
  const sourceNodes = await db
    .select()
    .from(knowledgeNodes)
    .where(eq(knowledgeNodes.setId, source.id))
    .orderBy(asc(knowledgeNodes.orderIndex));
  const sourceQuestions = await db
    .select({ question: questions })
    .from(questions)
    .innerJoin(knowledgeNodes, eq(questions.nodeId, knowledgeNodes.id))
    .where(eq(knowledgeNodes.setId, source.id));
  if (!sourceNodes.length || !sourceQuestions.length) {
    throw new ApiError(409, "SET_NOT_READY", "Bộ đề chưa có câu hỏi.");
  }
  const setId = crypto.randomUUID();
  const nodeIds = new Map(sourceNodes.map((node) => [node.id, crypto.randomUUID()]));
  const newNodes = sourceNodes.map((node) => ({ ...node, id: nodeIds.get(node.id)!, setId }));
  const newQuestions = sourceQuestions.map(({ question }) => ({
    ...question,
    id: crypto.randomUUID(),
    nodeId: nodeIds.get(question.nodeId)!,
  }));
  try {
    await db.batch([
      db.insert(studySets).values({
        id: setId,
        creatorId: userId,
        title: source.title,
        rawText: source.rawText,
        contentHash,
        sourceHash: source.sourceHash ?? source.contentHash,
        status: "READY",
        isOfficial: false,
      }),
      db.insert(knowledgeNodes).values(newNodes),
      db.insert(questions).values(newQuestions),
      db.insert(roadmaps).values(roadmap(userId, setId, durationDays)),
    ]);
  } catch (error) {
    const [winner] = await getDb()
      .select({ id: studySets.id })
      .from(studySets)
      .where(eq(studySets.contentHash, contentHash))
      .limit(1);
    if (winner) return { setId: winner.id, reused: true };
    throw error;
  }
  return { setId, reused: true };
}

export async function cloneOfficialStudySet(
  sourceId: string,
  userId: string,
  durationDays: 7 | 30 | 60,
) {
  const source = await requireStudySet(userId, sourceId);
  if (!source.isOfficial || source.status !== "READY") {
    throw new ApiError(404, "NOT_FOUND", "Bộ đề Official không khả dụng.");
  }
  return copyStudySet(source, userId, durationDays);
}

export async function createStudySet(
  userId: string,
  title: string,
  rawText: string,
  durationDays: 7 | 30 | 60,
  options?: GenerateStudyQuestionsOptions,
) {
  const hash = await computeContentHash(rawText);
  const db = getDb();
  const matchingSource = and(
    or(eq(studySets.sourceHash, hash), eq(studySets.contentHash, hash)),
    eq(studySets.status, "READY"),
  );
  const [owned] = await db
    .select()
    .from(studySets)
    .where(and(matchingSource, eq(studySets.creatorId, userId)))
    .limit(1);
  if (owned) return { setId: owned.id, reused: true };
  const [cached] = await db
    .select()
    .from(studySets)
    .where(matchingSource)
    .orderBy(asc(studySets.createdAt), asc(studySets.id))
    .limit(1);
  if (cached) return copyStudySet(cached, userId, durationDays);

  const setId = crypto.randomUUID();
  const [reserved] = await db
    .insert(studySets)
    .values({ id: setId, creatorId: userId, title, rawText, contentHash: hash, sourceHash: hash })
    .onConflictDoNothing({ target: studySets.contentHash })
    .returning();
  if (!reserved) {
    const [existing] = await db
      .select()
      .from(studySets)
      .where(eq(studySets.contentHash, hash))
      .limit(1);
    if (existing?.status === "READY") return copyStudySet(existing, userId, durationDays);
    // Failed jobs are retryable by their creator; competing requests never both call AI.
    if (
      existing?.creatorId === userId &&
      (existing.status === "FAILED" ||
        (existing.status === "PENDING" && Date.now() - existing.createdAt.getTime() > 300_000))
    ) {
      const [claimed] = await db
        .update(studySets)
        .set({ status: "PENDING", createdAt: new Date() })
        .where(
          and(
            eq(studySets.id, existing.id),
            eq(studySets.status, existing.status),
            eq(studySets.createdAt, existing.createdAt),
          ),
        )
        .returning();
      if (claimed) return finishGeneration(claimed.id, userId, rawText, durationDays, options);
    }
    throw new ApiError(
      409,
      "GENERATION_IN_PROGRESS",
      "Tài liệu này đang được xử lý hoặc chưa sẵn sàng. Vui lòng thử lại sau.",
    );
  }
  return finishGeneration(reserved.id, userId, rawText, durationDays, options);
}

async function finishGeneration(
  setId: string,
  userId: string,
  rawText: string,
  durationDays: 7 | 30 | 60,
  options?: GenerateStudyQuestionsOptions,
) {
  try {
    const data = await generateStudyQuestions(rawText, options);
    await persistGeneratedQuestions(setId, data, roadmap(userId, setId, durationDays));
  } catch (error) {
    await getDb().update(studySets).set({ status: "FAILED" }).where(eq(studySets.id, setId));
    throw error;
  }
  return { setId, reused: false };
}

export async function getBranchTheory(setId: string) {
  const rows = await getDb().select({ node: questions.nodeId, prompt: questions.questionText,
    explanation: questions.explanation }).from(questions)
    .innerJoin(knowledgeNodes, eq(questions.nodeId, knowledgeNodes.id))
    .where(eq(knowledgeNodes.setId, setId)).orderBy(asc(questions.id));
  const topics = new Map<string, { questions: string[]; keyPoints: string[] }>();
  for (const row of rows) {
    const topic = topics.get(row.node) ?? { questions: [], keyPoints: [] };
    topic.questions.push(row.prompt);
    if (row.explanation && !topic.keyPoints.includes(row.explanation)) topic.keyPoints.push(row.explanation);
    topics.set(row.node, topic);
  }
  return topics;
}

export function assignKnowledgeBranches<T extends { id: string; topicName: string; orderIndex: number; masteryPercent?: number; attemptsCount?: number; masteryScore?: number }>(nodes: T[]) {
  const ordered = [...nodes].sort((left, right) => {
    const category = (name: string, node: T) => {
      const normalized = name.toLocaleLowerCase("vi");
      if (/cơ bản|nền tảng|nhận biết|khái niệm|basic|foundation|recognition/.test(normalized)) return 0;
      if (/nâng cao|vận dụng|tổng hợp|phân tích|advanced|application|synthesis|analysis/.test(normalized)) return 2;
      if ((node.attemptsCount ?? 0) > 0 && (node.masteryPercent ?? 50) < 40) return 2;
      return 1;
    };
    return category(left.topicName, left) - category(right.topicName, right) || left.orderIndex - right.orderIndex;
  });
  const branchById = new Map<string, KnowledgeBranch>();
  ordered.forEach((node, index) => {
    const branchIndex = Math.min(2, Math.floor((index * 3) / ordered.length));
    branchById.set(node.id, (["FOUNDATION", "CORE", "ADVANCED"] as const)[branchIndex]);
  });
  return nodes.map((node) => ({ ...node, branch: branchById.get(node.id) ?? "FOUNDATION" }));
}
