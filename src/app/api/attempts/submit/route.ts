import { apiHandler, json, readJson } from "@/lib/api";
import { submissionSchema, submitQuiz } from "@/lib/quiz-service";
import { requireUser } from "@/lib/session-guard";

export async function POST(request: Request) {
  return apiHandler(request, async () => {
    const me = await requireUser({ api: true });
    return json(await submitQuiz(me.id, await readJson(request, submissionSchema)));
  });
}
