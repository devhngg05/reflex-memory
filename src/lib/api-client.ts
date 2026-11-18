/**
 * Thin client-side fetch helper for student APIs.
 * Server API routes always respond `{ error, message }` on failure (API-CONTRACTS §4).
 */
export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

type ErrorBody = { error?: unknown; message?: unknown };

function isErrorBody(value: unknown): value is ErrorBody {
  return typeof value === "object" && value !== null;
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export async function requestJson<T>(
  path: string,
  init: { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown; signal?: AbortSignal } = {}
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: init.method ?? "GET",
      cache: "no-store",
      signal: init.signal,
      headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    if (init.signal?.aborted) throw new ApiClientError(0, "ABORTED", "Yêu cầu đã bị hủy.");
    throw new ApiClientError(0, "NETWORK_ERROR", "Không thể kết nối máy chủ. Vui lòng kiểm tra mạng.");
  }

  const body = await readBody(response);
  if (!response.ok) {
    const code = isErrorBody(body) && typeof body.error === "string" ? body.error : "INTERNAL_ERROR";
    const message = isErrorBody(body) && typeof body.message === "string" ? body.message : "Không thể xử lý yêu cầu.";
    throw new ApiClientError(response.status, code, message);
  }
  return body as T;
}

export function toErrorMessage(error: unknown, fallback = "Đã xảy ra lỗi. Vui lòng thử lại.") {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
