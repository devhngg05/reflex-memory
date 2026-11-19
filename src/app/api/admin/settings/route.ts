import {
  getSiteSettings,
  updateSiteSettings,
  updateSiteSettingsSchema,
} from "@/lib/admin-service";
import { apiHandler, json, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/session-guard";

export async function GET(request: Request) {
  return apiHandler(request, async () => {
    const settings = await getSiteSettings();
    return json(settings);
  });
}

export async function PATCH(request: Request) {
  return apiHandler(request, async () => {
    const admin = await requireAdmin({ api: true });
    const input = await readJson(request, updateSiteSettingsSchema);
    const updated = await updateSiteSettings(admin.id, input);
    return json(updated);
  });
}
