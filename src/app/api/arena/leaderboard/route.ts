import { and, asc, count, desc, eq, gte, sum } from "drizzle-orm";
import { getDb } from "@/db";
import { attemptLogs, user } from "@/db/schema";
import { apiHandler, json } from "@/lib/api";
import { dayInVietnam } from "@/lib/memory-engine";
import { requireUser } from "@/lib/session-guard";

export async function GET(request: Request) {
  return apiHandler(request, async () => {
    await requireUser({ api: true });
    const day = new Date(`${dayInVietnam()}T00:00:00Z`);
    day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
    const weekStart = new Date(day.getTime() - 7 * 3_600_000);
    const rows = await getDb()
      .select({
        userId: user.id,
        name: user.name,
        image: user.image,
        school: user.school,
        level: user.level,
        score: sum(attemptLogs.reflexScore),
        attempts: count(attemptLogs.id),
      })
      .from(attemptLogs)
      .innerJoin(user, eq(attemptLogs.userId, user.id))
      .where(
        and(
          eq(attemptLogs.mode, "arena"),
          gte(attemptLogs.createdAt, weekStart),
          eq(user.role, "STUDENT"),
          eq(user.status, "ACTIVE"),
        ),
      )
      .groupBy(user.id, user.name, user.image, user.school, user.level)
      .orderBy(desc(sum(attemptLogs.reflexScore)), asc(user.id))
      .limit(20);

    return json({
      weekStart: weekStart.toISOString(),
      leaderboard: rows.map((row, index) => ({
        ...row,
        rank: index + 1,
        score: Math.round(Number(row.score ?? 0) * 10) / 10,
      })),
    });
  });
}
