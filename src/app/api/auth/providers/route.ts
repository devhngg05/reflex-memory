import { connection } from "next/server";
import { hasGoogleOAuth } from "@/lib/auth";

export async function GET() {
  await connection();
  return Response.json({ googleEnabled: hasGoogleOAuth }, { headers: { "Cache-Control": "no-store" } });
}