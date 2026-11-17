import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const next = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));

async function withServer(env, check) {
  const listener = createServer();
  listener.listen(0, "127.0.0.1");
  await once(listener, "listening");
  const { port } = listener.address();
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));

  const server = spawn(process.execPath, [next, "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: root,
    env: { ...process.env, NODE_ENV: "production", ...env },
    stdio: "ignore",
    windowsHide: true,
  });
  const closed = once(server, "exit");
  const base = `http://127.0.0.1:${port}`;

  try {
    let ready = false;
    for (let attempt = 0; attempt < 120; attempt++) {
      assert.equal(server.exitCode, null, "Production server exited before becoming ready. Run npm run build first.");
      try {
        const response = await fetch(base, { signal: AbortSignal.timeout(1_000) });
        if (response.ok) {
          ready = true;
          break;
        }
      } catch {
        // Wait briefly for next start to bind its port.
      }
      await delay(250);
    }
    assert.ok(ready, "Production server did not become ready. Run npm run start to inspect its output.");
    await check(base);
  } finally {
    server.kill();
    await closed;
  }
}

async function health(base) {
  const response = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(15_000) });
  assert.equal(response.headers.get("cache-control"), "no-store");
  return { response, body: await response.json() };
}

await withServer({}, async (base) => {
  const page = await fetch(base);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /<html/);
  console.log("PASS production app: GET / -> 200");

  const first = await health(base);
  assert.equal(first.response.status, 200, "Postgres health failed. Check DATABASE_URL and network access.");
  assert.equal(first.body.status, "ok");
  assert.deepEqual(first.body.services, { postgres: "up" });
  assert.ok(Number.isFinite(Date.parse(first.body.checkedAt)), "Expected a database timestamp.");
  console.log(`PASS live Postgres: GET /api/health -> 200 ${JSON.stringify(first.body)}`);

  const second = await health(base);
  assert.equal(second.response.status, 200);
  assert.ok(Date.parse(second.body.checkedAt) > Date.parse(first.body.checkedAt), "Expected a fresh database query on each request.");
  console.log("PASS freshness: second request returned a newer Postgres timestamp");
});

for (const [label, databaseUrl] of [["missing", ""], ["invalid", "invalid-database-url"]]) {
  await withServer({ DATABASE_URL: databaseUrl }, async (base) => {
    const { response, body } = await health(base);
    assert.equal(response.status, 503);
    assert.deepEqual(body, { status: "error", services: { postgres: "down" } });
    console.log(`PASS ${label} DATABASE_URL: GET /api/health -> 503 with no credentials or error details`);
  });
}

console.log("PASS Neon end-to-end verification (production build, real database, failure handling)");
