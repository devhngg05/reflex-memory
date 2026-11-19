import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api-error";

const MAX_RETRIES = 2;
const RETRY_DELAYS_MS = [200, 500] as const;

function transient(error: unknown, depth = 0): boolean {
  if (depth > 5 || !error || typeof error !== "object") return false;
  const detail = error as { name?: string; message?: string; code?: string; cause?: unknown; sourceError?: unknown };
  return /TimeoutError|fetch failed|ECONNRESET|ETIMEDOUT/i
    .test([detail.name, detail.message, detail.code].join(" ")) ||
    transient(detail.cause, depth + 1) || transient(detail.sourceError, depth + 1);
}

const currentUser = cache(async (shell: boolean) => {
  const requestHeaders = await headers();
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const auth = await getAuth();
      const identity = await auth.api.getSession({ headers: requestHeaders, query: { disableCookieCache: !shell } });
      if (!identity) return null;
      return identity.user;
    } catch (error) {
      if (!transient(error)) return "unavailable" as const;
      if (attempt >= MAX_RETRIES) return "unavailable" as const;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
    }
  }
});

type GuardOptions = { api?: boolean };
export async function requireUser(options: GuardOptions = {}) {
  return checkedUser(false, options);
}

export function requireStudentShell() {
  return checkedUser(true, {});
}

async function checkedUser(shell: boolean, options: GuardOptions) {
  const user = await currentUser(shell);
  if (user === "unavailable") {
    if (options.api) throw new ApiError(503, "SESSION_UNAVAILABLE", "Tạm thời chưa thể xác thực phiên. Vui lòng thử lại.");
    redirect("/session-unavailable");
  }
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
