import "server-only";

import { parseEnv } from "@neon/env";
import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import config from "../../neon";
import * as schema from "./schema";

// Start the timeout when Neon sends each HTTP request, including requests in a batch.
neonConfig.fetchFunction = (input: RequestInfo | URL, init?: RequestInit) => {
  const timeout = AbortSignal.timeout(12_000);
  const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  return fetch(input, { ...init, signal });
};

/** Create a stateless HTTP client inside the request that uses it. */
export function getDb() {
  const { postgres } = parseEnv(config, ["DATABASE_URL"]);
  const client = neon(postgres.databaseUrl, {
    fetchOptions: {
      cache: "no-store",
    },
  });

  return drizzle(client, { schema });
}
