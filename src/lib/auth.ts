import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { account, session, user, verification } from "@/db/schema";
import { loginSchema, registerSchema } from "@/lib/auth-validation";

export const hasGoogleOAuth = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

const authEnvSchema = z.object({
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url().refine((value) => ["http:", "https:"].includes(new URL(value).protocol)),
  ADMIN_EMAIL: z.string().trim().toLowerCase().pipe(z.email()),
});

/** Create inside a request: the Neon client's timeout must never be shared across requests. */
export async function getAuth() {
  await connection();

  const env = authEnvSchema.safeParse({
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000"),
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
  });
  if (!env.success) {
    throw new Error("Cần cấu hình BETTER_AUTH_SECRET (ít nhất 32 ký tự), BETTER_AUTH_URL và ADMIN_EMAIL hợp lệ.");
  }

  const db = getDb();

  return betterAuth({
    appName: "Reflex Memory",
    baseURL: env.data.BETTER_AUTH_URL,
    trustedOrigins: [
      "https://*.vercel.app",
      "http://localhost:3000",
      process.env.BETTER_AUTH_URL,
      process.env.NEXT_PUBLIC_APP_URL,
      process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    ].filter((origin): origin is string => Boolean(origin)),
    ...(hasGoogleOAuth ? { socialProviders: { google: { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET! } } } : {}),
    secret: env.data.BETTER_AUTH_SECRET,
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ["google"],
      },
    },
    onAPIError: { errorURL: "/login" },
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user, session, account, verification },
      transaction: false,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    session: { cookieCache: { enabled: true, maxAge: 5 * 60 } },
    user: {
      additionalFields: {
        role: { type: ["STUDENT", "ADMIN"], defaultValue: "STUDENT", input: false },
        status: { type: ["ACTIVE", "BLOCKED"], defaultValue: "ACTIVE", input: false },
        coverImage: { type: "string", required: false, input: false },
        bio: { type: "string", required: false, input: false },
        school: { type: "string", required: false, input: false },
        major: { type: "string", required: false, input: false },
        studyGoal: { type: "string", required: false, input: false },
        targetScore: { type: "string", required: false, input: false },
        xp: { type: "number", defaultValue: 0, input: false },
        level: { type: "number", defaultValue: 1, input: false },
        streakCount: { type: "number", defaultValue: 0, input: false },
        streakFreezeCount: { type: "number", defaultValue: 1, input: false },
        lastActiveDate: { type: "string", required: false, input: false },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email" && ctx.path !== "/sign-in/email") return;
        const validator = ctx.path === "/sign-up/email" ? registerSchema : loginSchema;
        const parsed = validator.safeParse(ctx.body);
        if (!parsed.success) {
          throw new APIError("BAD_REQUEST", {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.",
          });
        }
        return { context: { body: parsed.data } };
      }),
    },
    databaseHooks: {
      user: {
        create: {
          before: async (newUser) => ({
            data: {
              ...newUser,
              role: newUser.email.trim().toLowerCase() === env.data.ADMIN_EMAIL ? "ADMIN" : "STUDENT",
              status: "ACTIVE",
            },
          }),
        },
      },
      session: {
        create: {
          before: async (newSession) => {
            const [currentUser] = await db.select({ status: user.status }).from(user)
              .where(eq(user.id, newSession.userId)).limit(1);
            if (!currentUser || currentUser.status !== "ACTIVE") {
              throw new APIError("FORBIDDEN", {
                code: "USER_BLOCKED",
                message: "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.",
              });
            }
          },
        },
      },
    },
    plugins: [nextCookies()],
  });
}
