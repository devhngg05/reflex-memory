import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, readFile, rmdir, unlink, writeFile } from "node:fs/promises";
import { createServer as httpServer } from "node:http";
import { createServer } from "node:net";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
nextEnv.loadEnvConfig(root);
assert.ok(process.env.DATABASE_URL, "DATABASE_URL is required.");
const runId = randomUUID();
const emails = ["student", "admin", "other"].map((role) => `business-${role}-${runId}@example.com`);
const secret = randomBytes(48).toString("base64url");
const scratch = join(root, ".next", "business-verification", runId);
await mkdir(scratch, { recursive: true });
const files = [];
async function source(relativePath, name) {
  const output = ts.transpileModule(await readFile(join(root, relativePath), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
  const file = join(scratch, name);
  await writeFile(file, output.outputText);
  files.push(file);
  return import(pathToFileURL(file).href);
}
let child, closed, aiServer, db, schema;
const calls = [];
try {
  process.env.BETTER_AUTH_SECRET = secret;
  schema = await source("src/db/schema.ts", "schema.mjs");
  db = drizzle(neon(process.env.DATABASE_URL));
  const memory = await source("src/lib/memory-engine.ts", "memory.mjs");
  assert.deepEqual([memory.scoreReflex(true, 8), memory.scoreReflex(true, 8.001), memory.scoreReflex(true, 12), memory.scoreReflex(true, 12.001), memory.scoreReflex(false, 2.499), memory.scoreReflex(false, 2.5)].map((x) => [x.rating, x.points]), [["MASTERED", 2], ["GOOD", 1], ["GOOD", 1], ["SLOW_REFLEX", 0.2], ["GUESSED", -1.5], ["WEAK", -1]]);
  assert.deepEqual([1, 2, 3, 4, 5, 9, 10].map(memory.comboMultiplier), [1, 1, 2, 2, 3, 3, 5]);
  assert.deepEqual([0, 99, 100, 300, 600, 1000, 1500, 2000].map(memory.levelFromXp), [1, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(memory.updateStreak({ streakCount: 5, streakFreezeCount: 1, lastActiveDate: "2026-11-15" }, "2026-11-17"), { streakCount: 6, streakFreezeCount: 0, lastActiveDate: "2026-11-17" });
  assert.equal(memory.updateStreak({ streakCount: 5, streakFreezeCount: 0, lastActiveDate: "2026-11-15" }, "2026-11-17").streakCount, 1);
  assert.deepEqual(memory.updateStreak({ streakCount: 5, streakFreezeCount: 1, lastActiveDate: "2026-11-17", xp: 999 }, "2026-11-17"), { streakCount: 5, streakFreezeCount: 1, lastActiveDate: "2026-11-17" });
  assert.equal(memory.dayInVietnam(new Date("2026-11-16T18:00:00Z")), "2026-11-17");
  for (const days of [7, 30, 60]) {
    const schedule = memory.buildRoadmapSchedule(days, "2026-12-29");
    assert.equal(schedule[0], "2026-12-29");
    assert.equal(schedule.at(-1), new Date(Date.parse("2026-12-29") + (days - 1) * 86400000).toISOString().slice(0, 10));
    assert.equal(new Set(schedule).size, schedule.length);
  }
  const now = Date.now();
  const token = await memory.createQuizSessionToken({ version: 1, sessionId: runId, userId: "student", setId: runId, mode: "arena", startedAt: now, expiresAt: now + 65000 });
  assert.equal((await memory.verifyQuizSessionToken(token, now)).userId, "student");
  await assert.rejects(() => memory.verifyQuizSessionToken(token, now + 65001));
  await assert.rejects(() => memory.verifyQuizSessionToken(token.slice(0, -10) + "AAAAAAAAAA", now));
  console.log("PASS algorithm boundaries, combo, XP/level, streak/shields, Vietnam dates, roadmaps and HMAC");

  const generated = { nodes: [0, 1].map((node) => ({ topicName: `Chủ đề ${node + 1}`, coreSummary: "Tóm tắt tài liệu kiểm thử.", questions: Array.from({ length: 5 }, (_, index) => ({ questionText: `Câu hỏi ${node}-${index}?`, options: ["A", "B", "C", "D"], correctAnswer: index % 4, explanation: "Giải thích đáp án kiểm thử." })) })) };
  aiServer = httpServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const input = JSON.parse(Buffer.concat(chunks).toString());
    calls.push(input.model);
    response.setHeader("content-type", "application/json");
    if (input.model === "openai/gpt-oss-120b") {
      response.writeHead(503).end(JSON.stringify({ error: { message: "Intentional primary model failure", type: "server_error" } }));
    } else {
      response.end(JSON.stringify({ id: `mock-${runId}`, object: "chat.completion", created: Math.floor(Date.now() / 1000), model: input.model, choices: [{ index: 0, message: { role: "assistant", content: JSON.stringify(generated) }, finish_reason: "stop" }], usage: { prompt_tokens: 10, completion_tokens: 50, total_tokens: 60 } }));
    }
  });
  aiServer.listen(0, "127.0.0.1");
  await once(aiServer, "listening");
  const aiPort = aiServer.address().port;
  const listener = createServer();
  listener.listen(0, "127.0.0.1");
  await once(listener, "listening");
  const port = listener.address().port;
  await new Promise((resolve) => listener.close(resolve));
  const base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, [join(root, "node_modules", "next", "dist", "bin", "next"), "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: root, windowsHide: true, stdio: "ignore",
    env: { ...process.env, NODE_ENV: "production", BETTER_AUTH_URL: base, BETTER_AUTH_SECRET: secret, ADMIN_EMAIL: emails[1], GROQ_API_KEYS: "local-test-key-a,local-test-key-b", AI_GATEWAY_BASE_URL: `http://127.0.0.1:${aiPort}/v1` },
  });
  closed = once(child, "exit");
  let ready = false;
  for (let attempt = 0; attempt < 120; attempt++) {
    assert.equal(child.exitCode, null, "Build the app before running integration checks.");
    try { if ((await fetch(base, { signal: AbortSignal.timeout(1000) })).ok) { ready = true; break; } } catch { /* Wait for start. */ }
    await delay(250);
  }
  assert.ok(ready, "Production server not ready.");
  async function request(path, { method = "GET", body, cookie } = {}) {
    const response = await fetch(base + path, { method, body: body === undefined ? undefined : JSON.stringify(body), headers: { "content-type": "application/json", origin: base, ...(cookie ? { cookie } : {}) }, redirect: "manual", signal: AbortSignal.timeout(30000) });
    const data = await response.json();
    return { response, data };
  }
  const identities = [];
  for (let index = 0; index < emails.length; index++) {
    const password = randomBytes(24).toString("base64url");
    const { response, data } = await request("/api/auth/sign-up/email", { method: "POST", body: { name: `Business Test ${index}`, email: emails[index], password } });
    assert.equal(response.status, 200, "Signup failed.");
    identities.push({ email: emails[index], password, id: data.user.id, cookie: response.headers.getSetCookie().find((value) => value.startsWith("better-auth.session_token=")).split(";")[0] });
  }
  const [student, admin, other] = identities;
  for (const [path, method] of [["/api/admin/users", "GET"], ["/api/admin/users", "PATCH"], ["/api/admin/study-sets", "GET"], ["/api/admin/study-sets", "PATCH"], ["/api/admin/study-sets", "DELETE"], ["/api/admin/reports", "GET"], ["/api/admin/reports", "PATCH"]]) {
    const result = await request(path, { method, cookie: student.cookie, ...(method !== "GET" ? { body: {} } : {}) });
    assert.equal(result.response.status, 403, `${method} ${path} must reject students before validating input`);
  }
  assert.equal((await request("/api/study-sets")).response.status, 401);
  console.log("PASS all admin handlers return JSON 403 for students; anonymous business access returns 401");

  const text = `Tài liệu kiểm thử ${runId}. Nước gồm hydro và oxy. Quang hợp chuyển hóa năng lượng ánh sáng thành năng lượng hóa học.`;
  const created = await request("/api/study-sets", { method: "POST", cookie: student.cookie, body: { title: `Business ${runId}`, sourceText: text, durationDays: 7 } });
  assert.equal(created.response.status, 201, `AI generation failed: ${created.data.error ?? "unknown"}`);
  const setId = created.data.setId;
  assert.deepEqual(calls, ["openai/gpt-oss-120b", "qwen/qwen3.8-27b"]);
  const [storedSet] = await db.select().from(schema.studySets).where(eq(schema.studySets.id, setId));
  assert.equal(storedSet.status, "READY");
  assert.equal(storedSet.contentHash, createHash("sha256").update(text).digest("hex"));
  const plans = await db.select().from(schema.roadmaps).where(eq(schema.roadmaps.setId, setId));
  assert.equal(plans.length, 1);
  assert.equal(plans[0].durationDays, 7);
  const reused = await request("/api/study-sets", { method: "POST", cookie: student.cookie, body: { title: "Same source", sourceText: text } });
  assert.equal(reused.data.setId, setId);
  assert.equal(reused.data.reused, true);
  assert.equal(calls.length, 2);
  assert.equal((await request(`/api/quiz/${setId}`, { cookie: other.cookie })).response.status, 404);
  assert.equal((await request(`/api/analytics/${setId}`, { cookie: other.cookie })).response.status, 404);
  console.log("PASS primary-to-fallback AI, atomic nodes/questions/roadmap, SHA-256 cache reuse and private-set isolation");

  const before = await request(`/api/analytics/${setId}`, { cookie: student.cookie });
  assert.equal(before.data.groups.WEAK, 2);
  const quiz = (await request(`/api/quiz/${setId}?mode=daily`, { cookie: student.cookie })).data;
  assert.equal(quiz.questions.length, 10);
  assert.ok(quiz.questions.every((question) => !("correctAnswer" in question) && !("explanation" in question)));
  const [quizRow] = await db.select().from(schema.quizSessions).where(eq(schema.quizSessions.userId, student.id));
  const answerMap = new Map(quizRow.questionSnapshot.map((q) => [q.id, q.correctAnswer]));
  const answersFor = (data) => data.questions.map((q) => ({ questionId: q.id, selectedIndex: answerMap.get(q.id), responseTimeMs: 50 }));
  const answers = answersFor(quiz);
  const submit = (data, answerList = answersFor(data), cookie = student.cookie) => request("/api/attempts/submit", { method: "POST", cookie, body: { quizSessionToken: data.quizSessionToken, answers: answerList } });
  assert.equal((await submit(quiz, answers, other.cookie)).response.status, 403);
  assert.equal((await submit({ ...quiz, quizSessionToken: quiz.quizSessionToken.slice(0, -10) + "AAAAAAAAAA" }, answers)).response.status, 403);
  assert.equal((await submit(quiz, answers.map((a) => ({ ...a, responseTimeMs: 60000 })))).response.status, 403);
  assert.equal((await submit(quiz, answers.map((a) => ({ ...a, questionId: answers[0].questionId })))).response.status, 400);
  const race = await Promise.all([submit(quiz), submit(quiz)]);
  assert.deepEqual(race.map((result) => result.response.status).sort(), [200, 409]);
  const success = race.find((result) => result.response.status === 200).data;
  assert.equal(success.xpEarned, 100);
  assert.equal(success.level, 2);
  assert.equal(success.streakCount, 1);
  const [afterFirst] = await db.select().from(schema.user).where(eq(schema.user.id, student.id));
  assert.equal(afterFirst.xp, 100);
  assert.equal((await db.select().from(schema.attemptLogs).where(eq(schema.attemptLogs.userId, student.id))).length, 10);
  console.log("PASS hidden answers, ownership, tampered tokens, timing, duplicate questions and concurrent replay (exactly once)");

  const q2 = (await request(`/api/quiz/${setId}`, { cookie: student.cookie })).data;
  const q3 = (await request(`/api/quiz/${setId}`, { cookie: student.cookie })).data;
  const distinct = await Promise.all([submit(q2), submit(q3)]);
  assert.ok(distinct.every((result) => result.response.status === 200), "Concurrent distinct sessions should both commit without lost XP.");
  const [afterConcurrent] = await db.select().from(schema.user).where(eq(schema.user.id, student.id));
  assert.equal(afterConcurrent.xp, 300);
  assert.equal(afterConcurrent.level, 3);
  assert.equal(afterConcurrent.streakCount, 1);
  const progress = await db.select().from(schema.userNodeProgress).where(eq(schema.userNodeProgress.userId, student.id));
  assert.equal(progress.reduce((sum, p) => sum + p.attemptsCount, 0), 30);
  const analytics = await request(`/api/analytics/${setId}`, { cookie: student.cookie });
  assert.equal(analytics.data.groups.MASTERED, 2);
  console.log("PASS distinct-session concurrency, cumulative XP/progress, one streak increment per day and analytics groups");

  const arena = (await request(`/api/quiz/${setId}?mode=arena`, { cookie: student.cookie })).data;
  const arenaResult = await submit(arena, answersFor(arena).slice(0, 3));
  assert.equal(arenaResult.response.status, 200);
  assert.equal(arenaResult.data.score, 8);
  assert.equal(arenaResult.data.xpEarned, 40);
  const board = await request("/api/arena/leaderboard", { cookie: student.cookie });
  assert.equal(board.response.status, 200);
  assert.ok(board.data.leaderboard.length <= 20);
  const studentRank = board.data.leaderboard.find((row) => row.userId === student.id);
  if (studentRank) assert.equal(studentRank.score, 8);
  console.log("PASS arena prefix, combo multiplier and weekly Top 20 (arena only)");

  const adminUsers = await request(`/api/admin/users?search=${encodeURIComponent(emails[0])}`, { cookie: admin.cookie });
  assert.equal(adminUsers.data.total, 1);
  assert.ok(adminUsers.data.summary.students >= 2);
  assert.equal((await request("/api/admin/users", { method: "PATCH", cookie: admin.cookie, body: { userId: student.id, status: "BLOCKED" } })).response.status, 200);
  assert.equal((await request("/api/study-sets", { cookie: student.cookie })).response.status, 403);
  assert.equal((await request("/api/admin/users", { method: "PATCH", cookie: admin.cookie, body: { userId: student.id, status: "ACTIVE" } })).response.status, 200);
  assert.equal((await request("/api/admin/users", { method: "PATCH", cookie: admin.cookie, body: { userId: admin.id, status: "BLOCKED" } })).response.status, 404);

  const official = await request("/api/admin/study-sets", { method: "PATCH", cookie: admin.cookie, body: { action: "official", setId, isOfficial: true } });
  assert.equal(official.response.status, 200);
  const clone = await request("/api/study-sets", { method: "POST", cookie: other.cookie, body: { officialSetId: setId, durationDays: 30 } });
  assert.equal(clone.response.status, 200);
  assert.notEqual(clone.data.setId, setId);
  assert.equal(calls.length, 2);
  assert.equal((await request("/api/study-sets", { method: "POST", cookie: other.cookie, body: { title: "Cache after clone", sourceText: text } })).data.setId, clone.data.setId);
  console.log("PASS admin search/summary, block/unblock, admin self-lock prevention and zero-AI official cloning");

  if (process.argv.includes("--browser")) {
    const { verifyBrowser } = await import("../e2e-test.mjs");
    await verifyBrowser({ base, student, admin, setId });
  }

  const frozen = (await request(`/api/quiz/${setId}`, { cookie: student.cookie })).data;
  const firstQuestion = quizRow.questionSnapshot[0];
  const edit = await request("/api/admin/study-sets", { method: "PATCH", cookie: admin.cookie, body: { action: "question", questionId: firstQuestion.id, questionText: "Nội dung đã chỉnh sửa?", options: ["A", "B", "C", "D"], correctAnswer: (firstQuestion.correctAnswer + 1) % 4, explanation: "Giải thích đã sửa." } });
  assert.equal(edit.response.status, 200);
  assert.equal(edit.data.question.isVerified, true);
  const frozenResult = await submit(frozen);
  assert.equal(frozenResult.response.status, 200);
  assert.ok(frozenResult.data.results.every((r) => r.isCorrect), "In-flight quiz must use its original answer snapshot.");
  const detail = await request(`/api/admin/study-sets?setId=${setId}`, { cookie: admin.cookie });
  assert.ok(detail.data.detail.questions.some((q) => q.questionText === "Nội dung đã chỉnh sửa?"));
  const report = await request("/api/reports", { method: "POST", cookie: student.cookie, body: { questionId: firstQuestion.id, reason: "Đề nghị kiểm tra lại đáp án." } });
  assert.equal(report.response.status, 201);
  const reports = await request(`/api/admin/reports?search=${encodeURIComponent(emails[0])}&status=OPEN`, { cookie: admin.cookie });
  assert.ok(reports.data.reports.some((r) => r.id === report.data.reportId));
  assert.equal((await request("/api/admin/reports", { method: "PATCH", cookie: admin.cookie, body: { reportId: report.data.reportId, status: "RESOLVED" } })).response.status, 200);
  assert.equal((await request("/api/admin/study-sets", { method: "DELETE", cookie: admin.cookie, body: { setId } })).response.status, 200);
  assert.equal((await db.select().from(schema.quizSessions).where(eq(schema.quizSessions.setId, setId))).length, 0);
  assert.equal((await request(`/api/quiz/${clone.data.setId}`, { cookie: other.cookie })).response.status, 200);
  console.log("PASS question edits, immutable quiz snapshots, reports/resolution and cascading deletion preserving personal copies");
} finally {
  if (child && child.exitCode === null) child.kill();
  if (closed) await closed;
  if (aiServer) await new Promise((resolve) => aiServer.close(resolve));
  if (db && schema) {
    await db.delete(schema.user).where(inArray(schema.user.email, emails));
    assert.equal((await db.select({ id: schema.user.id }).from(schema.user).where(inArray(schema.user.email, emails))).length, 0);
  }
  for (const file of files) await unlink(file);
  await rmdir(scratch);
}
console.log("PASS business integration checks; only local AI stub used; temporary users and data removed");
