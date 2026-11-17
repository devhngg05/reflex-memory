import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };

  try {
    const result = await getDb().execute<{ checked_at: string }>(sql`
      select clock_timestamp()::text as checked_at
    `);
    const checkedAt = new Date(result.rows[0].checked_at).toISOString();

    return Response.json(
      { status: "ok", services: { postgres: "up" }, checkedAt },
      { headers },
    );
  } catch {
    // Connection errors can contain credentials or private database details.
    return Response.json(
      { status: "error", services: { postgres: "down" } },
      { status: 503, headers },
    );
  }
}
