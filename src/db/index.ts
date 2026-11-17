import "server-only";

import { parseEnv } from "@neon/env";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import config from "../../neon";
import * as schema from "./schema";

/** Create a stateless HTTP client inside the request that uses it. */
export function getDb() {
  const { postgres } = parseEnv(config, ["DATABASE_URL"]);
  const client = neon(postgres.databaseUrl, {
    fetchOptions: {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    },
  });

  return drizzle(client, { schema });
}
