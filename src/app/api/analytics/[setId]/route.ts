import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { knowledgeNodes, userNodeProgress } from "@/db/schema";
import { apiHandler, json } from "@/lib/api";
import { knowledgeGroup } from "@/lib/memory-engine";
import { requireUser } from "@/lib/session-guard";
import { assignKnowledgeBranches, getActivityDays, getBranchTheory, requireStudySet } from "@/lib/study-service";

export async function GET(request: Request, context: { params: Promise<{ setId: string }> }) {
  return apiHandler(request, async () => {
    const me = await requireUser({ api: true });
    const setId = z.string().uuid().parse((await context.params).setId);
    const set = await requireStudySet(me.id, setId);
    const rows = await getDb().select({ node: knowledgeNodes, progress: userNodeProgress }).from(knowledgeNodes)
      .leftJoin(userNodeProgress, and(eq(userNodeProgress.nodeId, knowledgeNodes.id), eq(userNodeProgress.userId, me.id)))
      .where(eq(knowledgeNodes.setId, setId)).orderBy(asc(knowledgeNodes.orderIndex));
    const [theories, activity] = await Promise.all([getBranchTheory(setId), getActivityDays(me.id, setId)]);
    let attempts = 0, correct = 0, xp = 0;
    const growth = activity.map(day => {
      attempts += day.attempts; correct += day.correct; xp += day.xp;
      return { date: day.date, attempts, xp, accuracy: Math.round(100 * correct / attempts) };
    });
    const nodes = rows.map(({ node, progress }) => {
      const masteryScore = progress?.masteryScore ?? 0;
      const attemptsCount = progress?.attemptsCount ?? 0;
      const avgResponseTime = progress?.avgResponseTime ?? 0;
      const theory = theories.get(node.id);
      const masteryPercent = attemptsCount === 0 ? 0 : Math.round(100 / (1 + Math.exp(-Math.max(-20, Math.min(20, masteryScore / 4)))));
      return { ...node, theorySummary: node.coreSummary || theory?.keyPoints[0] || "", questions: theory?.questions ?? [], keyPoints: theory?.keyPoints ?? [], masteryScore: Math.max(0, masteryScore), masteryPercent, attemptsCount, avgResponseTime, group: knowledgeGroup(masteryScore, attemptsCount, avgResponseTime) };
    });
    const branchedNodes = assignKnowledgeBranches(nodes);
    const groups = { MASTERED: 0, DEVELOPING: 0, WEAK: 0 };
    for (const node of branchedNodes) groups[node.group]++;
    return json({ setId, title: set.title, groups, nodes: branchedNodes, growth });
  });
}
