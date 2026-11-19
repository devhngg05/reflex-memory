import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { attemptLogs, user } from "@/db/schema";
import { academicRank } from "@/lib/rank-system";
import type { HonorStudent } from "@/types/student";

export async function getHonors(limit = 50): Promise<HonorStudent[]> {
  const accuracy = sql<number>`coalesce(avg(case when ${attemptLogs.id} is null then null when ${attemptLogs.isCorrect} then 100.0 else 0 end), 0)`;
  const rankIndex = sql<number>`greatest(0, ${user.xp} + least(30, greatest(0, ${user.streakCount})) * 10)`;
  const rows = await getDb().select({ id: user.id, name: user.name, image: user.image, xp: user.xp,
    level: user.level, streak: user.streakCount, accuracy }).from(user)
    .leftJoin(attemptLogs, eq(attemptLogs.userId, user.id))
    .where(and(eq(user.role, "STUDENT"), eq(user.status, "ACTIVE")))
    .groupBy(user.id).orderBy(desc(rankIndex), desc(user.xp), desc(user.streakCount), desc(accuracy), asc(user.id)).limit(limit);
  return rows.map(row => ({ ...row, accuracy: Math.round(Number(row.accuracy)), rank: academicRank(row.level, row.streak, row.xp) }));
}