import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { knowledgeNodes, userNodeProgress } from "@/db/schema";
import { apiHandler, json } from "@/lib/api";
import { knowledgeGroup } from "@/lib/memory-engine";
import { requireUser } from "@/lib/session-guard";
import { requireStudySet } from "@/lib/study-service";

export async function GET(request: Request, context: { params: Promise<{ setId: string }> }) {
  return apiHandler(request, async () => {
    const me = await requireUser({ api: true });
    const setId = z.string().uuid().parse((await context.params).setId);
    const set = await requireStudySet(me.id, setId);
    const rows = await getDb().select({ node: knowledgeNodes, progress: userNodeProgress }).from(knowledgeNodes)
      .leftJoin(userNodeProgress, and(eq(userNodeProgress.nodeId, knowledgeNodes.id), eq(userNodeProgress.userId, me.id)))
      .where(eq(knowledgeNodes.setId, setId)).orderBy(asc(knowledgeNodes.orderIndex));
    const nodes = rows.map(({ node, progress }) => {
      const masteryScore = progress?.masteryScore ?? 0;
      const attemptsCount = progress?.attemptsCount ?? 0;
      const avgResponseTime = progress?.avgResponseTime ?? 0;
      return { ...node, masteryScore, attemptsCount, avgResponseTime, group: knowledgeGroup(masteryScore, attemptsCount, avgResponseTime) };
    });
    const groups = { MASTERED: 0, DEVELOPING: 0, WEAK: 0 };
    for (const node of nodes) groups[node.group]++;
    return json({ setId, title: set.title, groups, nodes });
  });
}
