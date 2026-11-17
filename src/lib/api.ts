import "server-only";
import { z } from "zod";
import { ApiError } from "@/lib/api-error";

export const json = (body: unknown, status = 200) => Response.json(body, {
  status, headers: { "Cache-Control": "no-store" },
});

export async function apiHandler(request: Request, action: () => Promise<Response>) {
  try {
    if (!["GET", "HEAD"].includes(request.method)) {
      const origin = request.headers.get("origin");
      const expected = new URL(process.env.BETTER_AUTH_URL ?? request.url).origin;
      if ((origin && origin !== expected) || request.headers.get("sec-fetch-site") === "cross-site") {
        throw new ApiError(403, "FORBIDDEN", "Nguồn yêu cầu không hợp lệ.");
      }
    }
    return await action();
  } catch (error) {
    if (error instanceof ApiError) return json({ error: error.code, message: error.message }, error.status);
    if (error instanceof z.ZodError) return json({ error: "VALIDATION_ERROR", message: error.issues[0]?.message ?? "Dữ liệu không hợp lệ." }, 400);
    // Never send driver/provider errors (which may contain credentials or source text) to clients.
    return json({ error: "INTERNAL_ERROR", message: "Không thể xử lý yêu cầu. Vui lòng thử lại." }, 500);
  }
}

export async function readJson<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > 128_000) throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Nội dung quá dài.");
  try { return schema.parse(JSON.parse(text) as unknown); }
  catch (error) {
    if (error instanceof z.ZodError) throw error;
    throw new ApiError(400, "VALIDATION_ERROR", "Body phải là JSON hợp lệ.");
  }
}

export const pageQuery = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).default(""),
});

export function queryParams(request: Request) { return Object.fromEntries(new URL(request.url).searchParams); }
