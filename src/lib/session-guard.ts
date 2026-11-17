import "server-only";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import { user } from "@/db/schema";
import { getAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api-error";

/** Deduplicate only within one server render; never cache permissions across requests. */
const currentUser = cache(async () => {
  // Enter request scope before Better Auth initializes its random IDs/context.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
    query: { disableCookieCache: true, disableRefresh: true },
  });
  if (!session) return null;

  const [currentUser] = await getDb().select().from(user)
    .where(eq(user.id, session.user.id)).limit(1);
  return currentUser ?? null;
});

type GuardOptions = { api?: boolean };
export async function requireUser(options: GuardOptions = {}) {
  const user = await currentUser();
  if (!user) {
    if (options.api) throw new ApiError(401, "UNAUTHORIZED", "Vui lòng đăng nhập.");
    redirect("/login");
  }
  if (user.status !== "ACTIVE") {
    if (options.api) throw new ApiError(403, "FORBIDDEN", "Tài khoản đã bị khóa.");
    redirect("/login?error=blocked");
  }
  return user;
}

export async function requireAdmin(options: GuardOptions = {}) {
  const user = await requireUser(options);
  if (user.role !== "ADMIN") {
    if (options.api) throw new ApiError(403, "FORBIDDEN", "Chỉ quản trị viên được phép truy cập.");
    redirect("/learn");
  }
  return user;
}
