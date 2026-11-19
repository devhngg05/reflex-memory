import { z } from "zod";
import { apiHandler, json, pageQuery, queryParams, readJson } from "@/lib/api";
import { requireUser } from "@/lib/session-guard";
import {
  cloneOfficialStudySet,
  createStudySet,
  listStudySetsForUser,
} from "@/lib/study-service";

export const maxDuration = 120;

export async function GET(request: Request) {
  return apiHandler(request, async () => {
    const me = await requireUser({ api: true });
    const query = pageQuery.extend({ officialOnly: z.stringbool().optional() }).parse(queryParams(request));
    const response = await listStudySetsForUser(me.id, query);
    return json(response);
  });
}

const durationDays = z.union([z.literal(7), z.literal(30), z.literal(60)]).default(30);
const examDuration = z
  .union([z.literal(15), z.literal(30), z.literal(45), z.literal(60)])
  .optional();
const difficulty = z.enum(["basic", "applied", "comprehensive"]).optional();

const createSchema = z.union([
  z
    .object({
      title: z.string().trim().min(1).max(200),
      description: z.string().trim().max(500).optional(),
      sourceText: z.string().trim().min(30).max(15000),
      durationDays,
      duration: examDuration,
      difficulty,
    })
    .strict(),
  z.object({ officialSetId: z.string().uuid(), durationDays }).strict(),
]);

export async function POST(request: Request) {
  return apiHandler(request, async () => {
    const me = await requireUser({ api: true });
    const input = await readJson(request, createSchema);
    const result =
      "officialSetId" in input
        ? await cloneOfficialStudySet(input.officialSetId, me.id, input.durationDays)
        : await createStudySet(me.id, input.title, input.sourceText, input.durationDays, {
            description: input.description,
            difficulty: input.difficulty,
          });
    return json(result, result.reused ? 200 : 201);
  });
}
