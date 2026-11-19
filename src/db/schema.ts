import { relations } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const createdAt = () => timestamp("created_at").defaultNow().notNull();
const updatedAt = () => timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date());

export const user = pgTable("user", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  coverImage: text("cover_image"),
  bio: text("bio"),
  school: text("school"),
  major: text("major"),
  studyGoal: text("study_goal"),
  targetScore: text("target_score"),
  role: text("role", { enum: ["STUDENT", "ADMIN"] }).default("STUDENT").notNull(),
  status: text("status", { enum: ["ACTIVE", "BLOCKED"] }).default("ACTIVE").notNull(),
  xp: integer("xp").default(0).notNull(),
  level: integer("level").default(1).notNull(),
  streakCount: integer("streak_count").default(0).notNull(),
  streakFreezeCount: integer("streak_freeze_count").default(1).notNull(),
  lastActiveDate: text("last_active_date"),
  dataVersion: integer("data_version").default(0).notNull(),
  lastSubmissionId: text("last_submission_id"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const siteSettings = pgTable("site_settings", {
  id: text("id").primaryKey().default("default"),
  siteName: text("site_name").default("Reflex Academy").notNull(),
  logoUrl: text("logo_url"),
  faviconUrl: text("favicon_url"),
  tagline: text("tagline").default("Học vững, phản xạ nhanh"),
  updatedAt: updatedAt(),
  updatedBy: text("updated_by").references(() => user.id, { onDelete: "set null" }),
});

export const session = pgTable("session", {
  id: id(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (table) => [index("idx_session_user").on(table.userId)]);

export const account = pgTable("account", {
  id: id(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (table) => [index("idx_account_user").on(table.userId)]);

export const verification = pgTable("verification", {
  id: id(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (table) => [index("idx_verification_identifier").on(table.identifier)]);

export const studySets = pgTable("study_sets", {
  id: id(),
  creatorId: text("creator_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  rawText: text("raw_text"),
  contentHash: text("content_hash").notNull().unique(),
  sourceHash: text("source_hash"),
  isOfficial: boolean("is_official").default(false).notNull(),
  status: text("status").default("PENDING").notNull(),
  createdAt: createdAt(),
}, (table) => [
  index("idx_study_sets_source_hash").on(table.sourceHash),
  index("idx_study_sets_creator").on(table.creatorId),
]);

export const knowledgeNodes = pgTable("knowledge_nodes", {
  id: id(),
  setId: text("set_id").notNull().references(() => studySets.id, { onDelete: "cascade" }),
  topicName: text("topic_name").notNull(),
  coreSummary: text("core_summary"),
  orderIndex: integer("order_index").notNull(),
}, (table) => [index("idx_knowledge_nodes_set").on(table.setId)]);

export const questions = pgTable("questions", {
  id: id(),
  nodeId: text("node_id").notNull().references(() => knowledgeNodes.id, { onDelete: "cascade" }),
  questionText: text("question_text").notNull(),
  options: jsonb("options").$type<string[]>().notNull(),
  correctAnswer: integer("correct_answer").notNull(),
  explanation: text("explanation"),
  isVerified: boolean("is_verified").default(false).notNull(),
  createdAt: createdAt(),
}, (table) => [index("idx_questions_node").on(table.nodeId)]);

export const roadmaps = pgTable("roadmaps", {
  id: id(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  setId: text("set_id").notNull().references(() => studySets.id, { onDelete: "cascade" }),
  durationDays: integer("duration_days").notNull(),
  scheduleDates: jsonb("schedule_dates").$type<string[]>().notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  status: text("status").default("ACTIVE").notNull(),
});

export const userNodeProgress = pgTable("user_node_progress", {
  id: id(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  nodeId: text("node_id").notNull().references(() => knowledgeNodes.id, { onDelete: "cascade" }),
  masteryScore: real("mastery_score").default(0).notNull(),
  avgResponseTime: real("avg_response_time").default(0).notNull(),
  attemptsCount: integer("attempts_count").default(0).notNull(),
  updatedAt: updatedAt(),
}, (table) => [uniqueIndex("idx_user_node_progress_user_node").on(table.userId, table.nodeId)]);

export type QuizQuestionSnapshot = {
  id: string;
  nodeId: string;
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string | null;
};

export const quizSessions = pgTable("quiz_sessions", {
  id: id(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  setId: text("set_id").notNull().references(() => studySets.id, { onDelete: "cascade" }),
  mode: text("mode", { enum: ["daily", "arena"] }).notNull(),
  questionSnapshot: jsonb("question_snapshot").$type<QuizQuestionSnapshot[]>().notNull(),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  submittedAt: timestamp("submitted_at"),
}, (table) => [index("idx_quiz_sessions_user_started").on(table.userId, table.startedAt)]);

export const attemptLogs = pgTable("attempt_logs", {
  id: id(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  nodeId: text("node_id").notNull().references(() => knowledgeNodes.id, { onDelete: "cascade" }),
  isCorrect: boolean("is_correct").notNull(),
  timeSpentSeconds: real("time_spent_seconds").notNull(),
  comboMultiplier: real("combo_multiplier").default(1).notNull(),
  quizSessionId: text("quiz_session_id").references(() => quizSessions.id, { onDelete: "cascade" }),
  questionId: text("question_id").references(() => questions.id, { onDelete: "cascade" }),
  mode: text("mode", { enum: ["daily", "arena"] }).default("daily").notNull(),
  reflexScore: real("reflex_score").default(0).notNull(),
  createdAt: createdAt(),
}, (table) => [index("idx_attempt_logs_user_created").on(table.userId, table.createdAt)]);

export const questionReports = pgTable("question_reports", {
  id: id(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  nodeId: text("node_id").notNull().references(() => knowledgeNodes.id, { onDelete: "cascade" }),
  questionId: text("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  status: text("status", { enum: ["OPEN", "RESOLVED", "DISMISSED"] }).default("OPEN").notNull(),
  createdAt: createdAt(),
}, (table) => [index("idx_question_reports_question").on(table.questionId)]);

export const userRelations = relations(user, ({ many }) => ({
  studySets: many(studySets),
}));

export const studySetsRelations = relations(studySets, ({ one, many }) => ({
  author: one(user, {
    fields: [studySets.creatorId],
    references: [user.id],
  }),
  nodes: many(knowledgeNodes),
}));

export const knowledgeNodesRelations = relations(knowledgeNodes, ({ one, many }) => ({
  studySet: one(studySets, {
    fields: [knowledgeNodes.setId],
    references: [studySets.id],
  }),
  questions: many(questions),
}));

export const questionsRelations = relations(questions, ({ one }) => ({
  node: one(knowledgeNodes, {
    fields: [questions.nodeId],
    references: [knowledgeNodes.id],
  }),
}));

export const siteSettingsRelations = relations(siteSettings, ({ one }) => ({
  editor: one(user, {
    fields: [siteSettings.updatedBy],
    references: [user.id],
  }),
}));
