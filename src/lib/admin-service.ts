import "server-only";

import { and, asc, count, desc, eq, ilike, ne, or } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  knowledgeNodes,
  questionReports,
  questions,
  siteSettings,
  studySets,
  user,
} from "@/db/schema";
import { pageQuery, queryParams } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { imageUrlOrUploadPathSchema } from "@/lib/study-service";
import type { SiteSettings, UpdateSiteSettingsInput } from "@/types/admin";

const DEFAULT_SITE_SETTINGS_ID = "default";

export async function deleteStudentAccount(adminUserId: string, targetUserId: string) {
  if (targetUserId === adminUserId) {
    throw new ApiError(403, "SELF_DELETE_FORBIDDEN", "Không thể xóa chính tài khoản của bạn.");
  }
  // A single DELETE atomically cascades through auth, owned sets and learning data.
  // Keep the role predicate in the DELETE to protect against concurrent role changes.
  const [removed] = await getDb().delete(user)
    .where(and(eq(user.id, targetUserId), eq(user.role, "STUDENT")))
    .returning({ id: user.id });
  if (!removed) {
    throw new ApiError(404, "STUDENT_NOT_DELETABLE", "Học viên không tồn tại hoặc là quản trị viên.");
  }
}

export async function deleteStudySetByAdmin(setId: string) {
  // FK cascades remove nodes, questions, progress, quiz sessions, attempts and reports.
  const [removed] = await getDb().delete(studySets)
    .where(and(eq(studySets.id, setId), ne(studySets.status, "PENDING")))
    .returning({ id: studySets.id });
  if (!removed) {
    throw new ApiError(409, "SET_NOT_DELETABLE", "Bộ đề không tồn tại hoặc đang được AI xử lý.");
  }
}
const DEFAULT_SITE_NAME = "Reflex Academy";
const DEFAULT_SITE_TAGLINE = "Học vững, phản xạ nhanh";

export const updateSiteSettingsSchema = z
  .object({
    siteName: z
      .string()
      .trim()
      .min(1, "Tên trang web không được để trống.")
      .max(100, "Tên trang web tối đa 100 ký tự.")
      .optional(),
    logoUrl: imageUrlOrUploadPathSchema.nullable().optional(),
    faviconUrl: imageUrlOrUploadPathSchema.nullable().optional(),
    tagline: z
      .string()
      .trim()
      .max(200, "Khẩu hiệu tối đa 200 ký tự.")
      .transform((value) => (value === "" ? null : value))
      .nullable()
      .optional(),
  })
  .strict();

export async function getSiteSettings(): Promise<SiteSettings> {
  const [row] = await getDb()
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.id, DEFAULT_SITE_SETTINGS_ID))
    .limit(1);

  if (!row) {
    return {
      id: DEFAULT_SITE_SETTINGS_ID,
      siteName: DEFAULT_SITE_NAME,
      logoUrl: null,
      faviconUrl: null,
      tagline: DEFAULT_SITE_TAGLINE,
      updatedAt: new Date(0).toISOString(),
      updatedBy: null,
    };
  }

  return {
    id: row.id,
    siteName: row.siteName,
    logoUrl: row.logoUrl,
    faviconUrl: row.faviconUrl,
    tagline: row.tagline,
    updatedAt: row.updatedAt.toISOString(),
    updatedBy: row.updatedBy,
  };
}

export async function updateSiteSettings(
  adminId: string,
  data: UpdateSiteSettingsInput,
): Promise<SiteSettings> {
  const existing = await getSiteSettings();
  const nextSiteName = data.siteName ?? existing.siteName;
  const nextLogoUrl = data.logoUrl !== undefined ? data.logoUrl : existing.logoUrl;
  const nextFaviconUrl = data.faviconUrl !== undefined ? data.faviconUrl : existing.faviconUrl;
  const nextTagline = data.tagline !== undefined ? data.tagline : existing.tagline;
  const now = new Date();

  const [saved] = await getDb()
    .insert(siteSettings)
    .values({
      id: DEFAULT_SITE_SETTINGS_ID,
      siteName: nextSiteName,
      logoUrl: nextLogoUrl,
      faviconUrl: nextFaviconUrl,
      tagline: nextTagline,
      updatedAt: now,
      updatedBy: adminId,
    })
    .onConflictDoUpdate({
      target: siteSettings.id,
      set: {
        siteName: nextSiteName,
        logoUrl: nextLogoUrl,
        faviconUrl: nextFaviconUrl,
        tagline: nextTagline,
        updatedAt: now,
        updatedBy: adminId,
      },
    })
    .returning();

  return {
    id: saved.id,
    siteName: saved.siteName,
    logoUrl: saved.logoUrl,
    faviconUrl: saved.faviconUrl,
    tagline: saved.tagline,
    updatedAt: saved.updatedAt.toISOString(),
    updatedBy: saved.updatedBy,
  };
}

export async function getAdminOverview() {
  const db = getDb();
  const [students, sets, questionCount, reports] = await Promise.all([
    db.select({ total: count() }).from(user).where(eq(user.role, "STUDENT")),
    db.select({ total: count() }).from(studySets),
    db.select({ total: count() }).from(questions),
    db.select({ total: count() }).from(questionReports).where(eq(questionReports.status, "OPEN")),
  ]);
  return {
    students: students[0].total,
    studySets: sets[0].total,
    questions: questionCount[0].total,
    openReports: reports[0].total,
  };
}

export async function listAdminUsers(request: Request) {
  const query = pageQuery
    .extend({ status: z.enum(["ACTIVE", "BLOCKED"]).optional() })
    .parse(queryParams(request));
  const where = and(
    eq(user.role, "STUDENT"),
    query.status ? eq(user.status, query.status) : undefined,
    query.search
      ? or(ilike(user.email, `%${query.search}%`), ilike(user.name, `%${query.search}%`))
      : undefined,
  );
  const db = getDb();
  const [users, totals, summary] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        school: user.school,
        status: user.status,
        role: user.role,
        xp: user.xp,
        level: user.level,
        createdAt: user.createdAt,
      })
      .from(user)
      .where(where)
      .orderBy(desc(user.createdAt), asc(user.id))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit),
    db.select({ total: count() }).from(user).where(where),
    getAdminOverview(),
  ]);
  return { users, total: totals[0].total, page: query.page, limit: query.limit, summary };
}

export async function listAdminStudySets(request: Request) {
  const query = pageQuery
    .extend({ setId: z.string().uuid().optional(), official: z.enum(["true", "false"]).optional() })
    .parse(queryParams(request));
  const where = and(
    query.search ? ilike(studySets.title, `%${query.search}%`) : undefined,
    query.official ? eq(studySets.isOfficial, query.official === "true") : undefined,
  );
  const db = getDb();
  const [rows, totals] = await Promise.all([
    db
      .select({
        id: studySets.id,
        title: studySets.title,
        creatorName: user.name,
        isOfficial: studySets.isOfficial,
        status: studySets.status,
        createdAt: studySets.createdAt,
        questionCount: count(questions.id),
        authorId: user.id,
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

  const sets = rows.map((row) => ({
    id: row.id,
    title: row.title,
    creatorName: row.creatorName,
    author: {
      id: row.authorId,
      name: row.creatorName,
      image: row.authorImage,
      school: row.authorSchool,
      xp: row.authorXp,
      level: row.authorLevel,
    },
    isOfficial: row.isOfficial,
    status: row.status,
    createdAt: row.createdAt,
    questionCount: row.questionCount,
  }));

  const detail = query.setId ? await getAdminSetDetail(query.setId) : null;
  return { sets, total: totals[0].total, page: query.page, limit: query.limit, detail };
}

async function getAdminSetDetail(setId: string) {
  const db = getDb();
  const [set] = await db
    .select({
      id: studySets.id,
      title: studySets.title,
      isOfficial: studySets.isOfficial,
      status: studySets.status,
      authorId: user.id,
      authorName: user.name,
      authorImage: user.image,
      authorSchool: user.school,
      authorXp: user.xp,
      authorLevel: user.level,
    })
    .from(studySets)
    .innerJoin(user, eq(studySets.creatorId, user.id))
    .where(eq(studySets.id, setId))
    .limit(1);
  if (!set) throw new ApiError(404, "NOT_FOUND", "Bộ đề không tồn tại.");
  const rows = await db
    .select({
      id: questions.id,
      nodeId: questions.nodeId,
      topicName: knowledgeNodes.topicName,
      questionText: questions.questionText,
      options: questions.options,
      correctAnswer: questions.correctAnswer,
      explanation: questions.explanation,
      isVerified: questions.isVerified,
    })
    .from(questions)
    .innerJoin(knowledgeNodes, eq(questions.nodeId, knowledgeNodes.id))
    .where(eq(knowledgeNodes.setId, setId))
    .orderBy(asc(knowledgeNodes.orderIndex), asc(questions.id));

  return {
    id: set.id,
    title: set.title,
    isOfficial: set.isOfficial,
    status: set.status,
    author: {
      id: set.authorId,
      name: set.authorName,
      image: set.authorImage,
      school: set.authorSchool,
      xp: set.authorXp,
      level: set.authorLevel,
    },
    questions: rows,
  };
}

export const adminStudyPatchSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("official"), setId: z.string().uuid(), isOfficial: z.boolean() }).strict(),
  z
    .object({
      action: z.literal("question"),
      questionId: z.string().uuid(),
      questionText: z.string().trim().min(1).max(2000),
      options: z.array(z.string().trim().min(1).max(1000)).length(4),
      correctAnswer: z.number().int().min(0).max(3),
      explanation: z.string().trim().max(3000).nullable(),
    })
    .strict(),
]);

export async function patchAdminStudySet(input: z.infer<typeof adminStudyPatchSchema>) {
  const db = getDb();
  if (input.action === "official") {
    const [set] = await db
      .update(studySets)
      .set({ isOfficial: input.isOfficial })
      .where(and(eq(studySets.id, input.setId), eq(studySets.status, "READY")))
      .returning({ id: studySets.id, isOfficial: studySets.isOfficial });
    if (!set) throw new ApiError(409, "SET_NOT_READY", "Bộ đề không tồn tại hoặc chưa sẵn sàng.");
    return { set };
  }
  const { questionId, questionText, options, correctAnswer, explanation } = input;
  const [question] = await db
    .update(questions)
    .set({ questionText, options, correctAnswer, explanation, isVerified: true })
    .where(eq(questions.id, questionId))
    .returning();
  if (!question) throw new ApiError(404, "NOT_FOUND", "Câu hỏi không tồn tại.");
  return { question };
}

export async function listAdminReports(request: Request) {
  const query = pageQuery
    .extend({ status: z.enum(["OPEN", "RESOLVED", "DISMISSED"]).optional() })
    .parse(queryParams(request));
  const where = and(
    query.status ? eq(questionReports.status, query.status) : undefined,
    query.search
      ? or(ilike(questionReports.reason, `%${query.search}%`), ilike(user.email, `%${query.search}%`))
      : undefined,
  );
  const db = getDb();
  const [reports, totals] = await Promise.all([
    db
      .select({
        id: questionReports.id,
        reason: questionReports.reason,
        status: questionReports.status,
        createdAt: questionReports.createdAt,
        userName: user.name,
        userEmail: user.email,
        questionId: questions.id,
        questionText: questions.questionText,
        setId: studySets.id,
        setTitle: studySets.title,
        topicName: knowledgeNodes.topicName,
      })
      .from(questionReports)
      .innerJoin(user, eq(questionReports.userId, user.id))
      .innerJoin(questions, eq(questionReports.questionId, questions.id))
      .innerJoin(knowledgeNodes, eq(questionReports.nodeId, knowledgeNodes.id))
      .innerJoin(studySets, eq(knowledgeNodes.setId, studySets.id))
      .where(where)
      .orderBy(desc(questionReports.createdAt), asc(questionReports.id))
      .limit(query.limit)
      .offset((query.page - 1) * query.limit),
    db
      .select({ total: count() })
      .from(questionReports)
      .innerJoin(user, eq(questionReports.userId, user.id))
      .where(where),
  ]);
  return { reports, total: totals[0].total, page: query.page, limit: query.limit };
}
