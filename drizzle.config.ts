import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";
import { z } from "zod";

loadEnvConfig(process.cwd());

const env = z.object({
  DATABASE_URL: z.url().refine((value) => /^postgres(ql)?:/.test(value)),
  DATABASE_URL_UNPOOLED: z.url().optional(),
}).safeParse(process.env);

if (!env.success) {
  throw new Error("A valid PostgreSQL DATABASE_URL is required for Drizzle Kit.");
}

// Prefer a supplied direct URL; Neon direct endpoints omit the -pooler suffix.
const databaseUrl = new URL(env.data.DATABASE_URL_UNPOOLED ?? env.data.DATABASE_URL);
databaseUrl.hostname = databaseUrl.hostname.replace(/-pooler(?=\.)/, "");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dbCredentials: { url: databaseUrl.toString() },
});
