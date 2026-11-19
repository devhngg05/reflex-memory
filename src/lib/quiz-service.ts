import "server-only";
import { and, asc, eq, exists, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { attemptLogs, knowledgeNodes, questions, quizSessions, user, userNodeProgress } from "@/db/schema";
import { ApiError } from "@/lib/api-error";
import { comboMultiplier, createQuizSessionToken, levelFromXp, scoreReflex, updateStreak, verifyQuizSessionToken, xpForAnswer } from "@/lib/memory-engine";
import { requireStudySet } from "@/lib/study-service";

export const submissionSchema = z.object({
  quizSessionToken: z.string().min(1).max(4096),
  answers: z.array(z.object({
    questionId: z.string().min(1).max(100), selectedIndex: z.number().int().min(0).max(3),
    responseTimeMs: z.number().finite().min(50).max(1_800_000),
  }).strict()).min(1).max(50),
}).strict();

export async function startQuiz(userId: string, setId: string, mode: "daily" | "arena", nodeId?: string) {
  const set = await requireStudySet(userId, setId);
  if (set.status !== "READY") throw new ApiError(409, "SET_NOT_READY", "Bộ đề chưa sẵn sàng.");
  const db = getDb();
  const [rows, authorRows] = await Promise.all([
    db.select({ question: questions, orderIndex: knowledgeNodes.orderIndex })
      .from(questions).innerJoin(knowledgeNodes, eq(questions.nodeId, knowledgeNodes.id))
      .where(and(eq(knowledgeNodes.setId, setId), nodeId ? eq(knowledgeNodes.id, nodeId) : undefined)).orderBy(asc(knowledgeNodes.orderIndex)).limit(50),
    db.select({
      id: user.id,
      name: user.name,
      image: user.image,
      school: user.school,
      xp: user.xp,
      level: user.level,
    }).from(user).where(eq(user.id, set.creatorId)).limit(1),
  ]);
  if (!rows.length) throw new ApiError(409, "SET_NOT_READY", "Bộ đề chưa có câu hỏi.");
  const authorRow = authorRows[0];
  const snapshot = rows.map(({ question }) => ({ id: question.id, nodeId: question.nodeId, questionText: question.questionText, options: question.options, correctAnswer: question.correctAnswer, explanation: question.explanation }));
  if (mode === "arena") {
    for (let index = snapshot.length - 1; index > 0; index--) {
      const swap = crypto.getRandomValues(new Uint32Array(1))[0] % (index + 1);
      [snapshot[index], snapshot[swap]] = [snapshot[swap], snapshot[index]];
    }
  } else {
    const progress = await db.select().from(userNodeProgress).where(and(eq(userNodeProgress.userId, userId), inArray(userNodeProgress.nodeId, snapshot.map((q) => q.nodeId))));
    const scores = new Map(progress.map((p) => [p.nodeId, p.masteryScore]));
    snapshot.sort((a, b) => (scores.get(a.nodeId) ?? 0) - (scores.get(b.nodeId) ?? 0));
    snapshot.splice(20);
  }
  const startedAt = Date.now();
  const expiresAt = startedAt + (mode === "arena" ? 65_000 : 1_800_000);
  const id = crypto.randomUUID();
  await db.insert(quizSessions).values({ id, userId, setId, mode, questionSnapshot: snapshot, startedAt: new Date(startedAt), expiresAt: new Date(expiresAt) });
  const quizSessionToken = await createQuizSessionToken({ version: 1, sessionId: id, userId, setId, mode, startedAt, expiresAt });
  return {
    setId,
    title: set.title,
    isOfficial: set.isOfficial,
    author: authorRow
      ? {
          id: authorRow.id,
          name: authorRow.name,
          image: authorRow.image,
          school: authorRow.school,
          xp: authorRow.xp,
          level: authorRow.level,
        }
      : {
          id: set.creatorId,
          name: "Học viên Reflex",
          image: null,
          school: null,
          xp: 0,
          level: 1,
        },
    mode,
    startedAt: new Date(startedAt).toISOString(),
    expiresAt: new Date(expiresAt).toISOString(),
    quizSessionToken,
    questions: snapshot.map(({ id, nodeId, questionText, options }) => ({ id, nodeId, questionText, options })),
  };
}

export async function submitQuiz(userId: string, input: z.infer<typeof submissionSchema>) {
  let payload;
  try { payload = await verifyQuizSessionToken(input.quizSessionToken); }
  catch { throw new ApiError(403, "INVALID_QUIZ_SESSION", "Chữ ký không hợp lệ hoặc phiên đã hết hạn."); }
  if (payload.userId !== userId) throw new ApiError(403, "FORBIDDEN", "Phiên làm bài không thuộc tài khoản này.");
  await requireStudySet(userId, payload.setId);
  const readDb = getDb();
  const [session] = await readDb.select().from(quizSessions).where(and(eq(quizSessions.id, payload.sessionId), eq(quizSessions.userId, userId))).limit(1);
  if (!session || session.setId !== payload.setId || session.mode !== payload.mode || session.startedAt.getTime() !== payload.startedAt || session.expiresAt.getTime() !== payload.expiresAt) throw new ApiError(403, "INVALID_QUIZ_SESSION", "Phiên làm bài không hợp lệ.");
  if (session.submittedAt) throw new ApiError(409, "ALREADY_SUBMITTED", "Phiên này đã được nộp.");
  const now = new Date();
  const elapsed = now.getTime() - payload.startedAt;
  const totalMs = input.answers.reduce((sum, answer) => sum + answer.responseTimeMs, 0);
  if (now.getTime() > payload.expiresAt || totalMs > elapsed + 1000 || (payload.mode === "arena" && totalMs > 60_000)) throw new ApiError(403, "INVALID_TIMING", "Thời gian làm bài không hợp lệ.");
  if ((payload.mode === "daily" && input.answers.length !== session.questionSnapshot.length) || input.answers.length > session.questionSnapshot.length) throw new ApiError(400, "INVALID_ANSWERS", "Số câu trả lời không hợp lệ.");
  const unique = new Set(input.answers.map((a) => a.questionId));
  if (unique.size !== input.answers.length || input.answers.some((answer, index) => answer.questionId !== session.questionSnapshot[index]?.id)) throw new ApiError(400, "INVALID_ANSWERS", "Cần trả lời theo thứ tự câu hỏi, không trùng lặp.");

  let streak = 0;
  let maxCombo = 0;
  const results = input.answers.map((answer, index) => {
    const question = session.questionSnapshot[index];
    const isCorrect = answer.selectedIndex === question.correctAnswer;
    streak = isCorrect ? streak + 1 : 0;
    maxCombo = Math.max(maxCombo, streak);
    const multiplier = payload.mode === "arena" ? comboMultiplier(streak) : 1;
    const reflex = scoreReflex(isCorrect, answer.responseTimeMs / 1000);
    return { questionId: question.id, nodeId: question.nodeId, isCorrect, correctIndex: question.correctAnswer, explanation: question.explanation, responseTimeMs: answer.responseTimeMs, comboMultiplier: multiplier, rating: reflex.rating, reflexScore: Math.round(reflex.points * multiplier * 10) / 10, masteryDelta: reflex.points, xpEarned: xpForAnswer(isCorrect, multiplier) };
  });
  const xpEarned = results.reduce((sum, result) => sum + result.xpEarned, 0);
  const score = Math.round(results.reduce((sum, result) => sum + result.reflexScore, 0) * 10) / 10;
  const nodeIds = [...new Set(results.map((r) => r.nodeId))];

  // Compare-and-swap the user first. All following writes are gated by a unique request
  // marker inside the SAME HTTP batch transaction, so losing races do no writes.
  for (let retry = 0; retry < 3; retry++) {
    const db = getDb();
    const [current] = await db.select().from(user).where(eq(user.id, userId)).limit(1);
    if (!current || current.status !== "ACTIVE") throw new ApiError(403, "FORBIDDEN", "Tài khoản không khả dụng.");
    const previous = await db.select().from(userNodeProgress).where(and(eq(userNodeProgress.userId, userId), inArray(userNodeProgress.nodeId, nodeIds)));
    const previousMap = new Map(previous.map((p) => [p.nodeId, p]));
    const requestId = crypto.randomUUID();
    const updatedXp = current.xp + xpEarned;
    const nextStreak = updateStreak(current);
    const batchDb = getDb();
    const gate = eq(user.lastSubmissionId, requestId);
    const accepted = exists(batchDb.select({ id: user.id }).from(user).where(and(eq(user.id, userId), gate)));
    const availableSession = exists(batchDb.select({ id: quizSessions.id }).from(quizSessions).where(and(eq(quizSessions.id, session.id), eq(quizSessions.userId, userId), isNull(quizSessions.submittedAt))));
    const claim = batchDb.update(user).set({ xp: updatedXp, level: levelFromXp(updatedXp), ...nextStreak, dataVersion: current.dataVersion + 1, lastSubmissionId: requestId })
      .where(and(eq(user.id, userId), eq(user.dataVersion, current.dataVersion), eq(user.status, "ACTIVE"), availableSession)).returning({ id: user.id });
    const finish = batchDb.update(quizSessions).set({ submittedAt: now }).where(and(eq(quizSessions.id, session.id), accepted));
    const logs = results.map((result) => batchDb.insert(attemptLogs).select(batchDb.select({
      id: sql<string>`${crypto.randomUUID()}`.as("id"), userId: sql<string>`${userId}`.as("user_id"), nodeId: sql<string>`${result.nodeId}`.as("node_id"),
      isCorrect: sql<boolean>`${result.isCorrect}`.as("is_correct"), timeSpentSeconds: sql<number>`${result.responseTimeMs / 1000}`.as("time_spent_seconds"),
      comboMultiplier: sql<number>`${result.comboMultiplier}`.as("combo_multiplier"), quizSessionId: sql<string>`${session.id}`.as("quiz_session_id"),
      questionId: sql<string>`${result.questionId}`.as("question_id"), mode: sql<"daily" | "arena">`${payload.mode}`.as("mode"),
      reflexScore: sql<number>`${result.reflexScore}`.as("reflex_score"), createdAt: sql<Date>`${now.toISOString()}::timestamp`.as("created_at"),
    }).from(user).where(and(eq(user.id, userId), gate))));
    const progress = nodeIds.map((nodeId) => {
      const old = previousMap.get(nodeId);
      const answers = results.filter((r) => r.nodeId === nodeId);
      const count = (old?.attemptsCount ?? 0) + answers.length;
      const masteryScore = Math.round(((old?.masteryScore ?? 0) + answers.reduce((sum, r) => sum + r.masteryDelta, 0)) * 10) / 10;
      const avgResponseTime = ((old?.avgResponseTime ?? 0) * (old?.attemptsCount ?? 0) + answers.reduce((sum, r) => sum + r.responseTimeMs / 1000, 0)) / count;
      return batchDb.insert(userNodeProgress).select(batchDb.select({
        id: sql<string>`${crypto.randomUUID()}`.as("id"), userId: sql<string>`${userId}`.as("user_id"), nodeId: sql<string>`${nodeId}`.as("node_id"),
        masteryScore: sql<number>`${masteryScore}`.as("mastery_score"), avgResponseTime: sql<number>`${avgResponseTime}`.as("avg_response_time"),
        attemptsCount: sql<number>`${count}`.as("attempts_count"), updatedAt: sql<Date>`${now.toISOString()}::timestamp`.as("updated_at"),
      }).from(user).where(and(eq(user.id, userId), gate)))
        .onConflictDoUpdate({ target: [userNodeProgress.userId, userNodeProgress.nodeId], set: { masteryScore, avgResponseTime, attemptsCount: count, updatedAt: now } });
    });
    const [claimed] = await batchDb.batch([claim, finish, ...logs, ...progress]);
    if (claimed.length) return { valid: true, results, score, maxCombo, xpEarned, xp: updatedXp, level: levelFromXp(updatedXp), ...nextStreak };
    const [latest] = await getDb().select({ submittedAt: quizSessions.submittedAt }).from(quizSessions).where(eq(quizSessions.id, session.id));
    if (!latest || latest.submittedAt) throw new ApiError(409, "ALREADY_SUBMITTED", "Phiên này đã được nộp.");
  }
  throw new ApiError(409, "CONCURRENT_UPDATE", "Có bài làm khác đang được lưu. Vui lòng nộp lại.");
}
