import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, readFile, rmdir, unlink, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
nextEnv.loadEnvConfig(root);
assert.ok(process.env.DATABASE_URL, "DATABASE_URL is required for auth integration checks.");

const runId = randomUUID();
const scratch = join(root, ".next", "auth-verification", runId);
await mkdir(scratch, { recursive: true });
const compiledFiles = [];
async function loadSource(relativePath, filename) {
  const source = await readFile(join(root, relativePath), "utf8");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
  const path = join(scratch, filename);
  await writeFile(path, output.outputText);
  compiledFiles.push(path);
  return import(pathToFileURL(path).href);
}

let server;
let closed;
const studentEmail = `auth-student-${runId}@example.com`;
const adminEmail = `auth-admin-${runId}@example.com`;
const password = randomBytes(24).toString("base64url");
let db;
let schema;

try {
  schema = await loadSource("src/db/schema.ts", "schema.mjs");
  db = drizzle(neon(process.env.DATABASE_URL));
  const { getPostAuthPath } = await loadSource("src/lib/auth-redirect.ts", "redirect.mjs");
  for (const target of ["https://evil.example/learn", "//evil.example/admin", "javascript:alert(1)", "/\\evil.example/learn", "/login", "/learn/../../login"]) {
    assert.equal(getPostAuthPath(target, "STUDENT"), "/learn");
  }
  assert.equal(getPostAuthPath("/learn?set=1", "STUDENT"), "/learn?set=1");
  assert.equal(getPostAuthPath(undefined, "ADMIN"), "/admin");
  console.log("PASS redirect destinations: local protected paths only");

  const listener = createServer();
  listener.listen(0, "127.0.0.1");
  await once(listener, "listening");
  const { port } = listener.address();
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));
  const base = `http://127.0.0.1:${port}`;
  const next = join(root, "node_modules", "next", "dist", "bin", "next");
  server = spawn(process.execPath, [next, "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: "production",
      BETTER_AUTH_URL: base,
      BETTER_AUTH_SECRET: randomBytes(48).toString("base64url"),
      ADMIN_EMAIL: adminEmail.toUpperCase(),
    },
    stdio: "ignore",
    windowsHide: true,
  });
  closed = once(server, "exit");
  let ready = false;
  for (let attempt = 0; attempt < 120; attempt++) {
    assert.equal(server.exitCode, null, "Production server exited. Run npm run build first.");
    try {
      const response = await fetch(base, { signal: AbortSignal.timeout(1_000) });
      if (response.ok) { ready = true; break; }
    } catch { /* Wait for next start to bind. */ }
    await delay(250);
  }
  assert.ok(ready, "Production server did not become ready.");

  async function request(path, { body, cookie, origin = base } = {}) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await fetch(`${base}${path}`, {
        method: body ? "POST" : "GET",
        headers: { origin, ...(body ? { "content-type": "application/json" } : {}), ...(cookie ? { cookie } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        redirect: "manual",
        signal: AbortSignal.timeout(25_000),
      });
      if (response.status !== 429) return response;
      const retryAfter = Number(response.headers.get("x-retry-after") ?? response.headers.get("retry-after") ?? 10);
      assert.ok(Number.isFinite(retryAfter) && retryAfter >= 0 && retryAfter <= 30, "Unexpected rate-limit retry interval.");
      await response.arrayBuffer();
      console.log("PASS auth rate limit: respecting the server's retry interval");
      await delay((retryAfter + 1) * 1_000);
    }
    assert.fail(`Rate limit did not clear for ${path}`);
  }
  function sessionCookie(response) {
    const cookies = response.headers.getSetCookie();
    const token = cookies.find((value) => /^(?:__Secure-)?better-auth\.session_token=/.test(value));
    assert.ok(token, "Expected a Better Auth session cookie.");
    assert.match(token, /httponly/i);
    assert.match(token, /samesite=lax/i);
    return token.split(";")[0];
  }
  async function expectRedirect(path, destination, cookie) {
    const response = await request(path, { cookie });
    if (response.headers.has("location")) {
      const target = new URL(response.headers.get("location"), base);
      assert.equal(target.pathname + target.search, destination, `${path} redirect`);
    } else {
      // PPR may already have streamed the public shell before the guard redirects.
      const html = await response.text();
      assert.ok(html.includes(`NEXT_REDIRECT;replace;${destination};307;`) || html.includes(`url=${destination}`), `Expected a streamed redirect from ${path} to ${destination}`);
    }
  }
  async function expectPage(path, text, cookie) {
    const response = await request(path, { cookie });
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.ok(html.includes(text), `Expected content on ${path}`);
    assert.ok(!html.includes("NEXT_REDIRECT;"), `Unexpected redirect on ${path}`);
  }

  await expectPage("/", "Đăng ký");
  const discovery = await request("/api/auth/providers");
  assert.equal(discovery.status, 200);
  assert.deepEqual(await discovery.json(), { googleEnabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) });
  await expectPage("/login", "Đăng nhập");
  await expectPage("/register", "Đăng ký");
  await expectRedirect("/learn", "/login?next=%2Flearn");
  await expectRedirect("/admin/users?tab=active", "/login?next=%2Fadmin%2Fusers%3Ftab%3Dactive");
  for (const cookie of ["better-auth.session_token=forged", "__Secure-better-auth.session_token=forged"]) {
    await expectRedirect("/learn", "/login", cookie);
    await expectRedirect("/admin", "/login", cookie);
  }
  console.log("PASS public pages, cookie filter (both cookie names), forged-cookie rejection");

  const invalid = await request("/api/auth/sign-up/email", { body: { name: "Test", email: studentEmail, password: "short" } });
  assert.equal(invalid.status, 400);
  const invalidName = await request("/api/auth/sign-up/email", { body: { name: " ", email: studentEmail, password } });
  assert.equal(invalidName.status, 400);

  const signup = await request("/api/auth/sign-up/email", {
    body: { name: "Auth Student Test", email: studentEmail, password, role: "ADMIN", status: "BLOCKED", xp: 999999 },
  });
  assert.equal(signup.status, 200, "Student signup failed.");
  const studentCookie = sessionCookie(signup);
  const student = (await signup.json()).user;
  assert.equal(student.role, "STUDENT");
  assert.equal(student.status, "ACTIVE");
  const [storedStudent] = await db.select().from(schema.user).where(eq(schema.user.id, student.id));
  assert.equal(storedStudent.xp, 0);
  const [credential] = await db.select().from(schema.account).where(eq(schema.account.userId, student.id));
  assert.equal(credential.providerId, "credential");
  assert.ok(credential.password && credential.password !== password, "Password must be hashed.");
  await expectPage("/learn", "Auth Student Test", studentCookie);
  await expectRedirect("/admin", "/learn", studentCookie);
  console.log("PASS signup, hashed password, server-side validation, privilege injection rejected, student access");

  const badPassword = await request("/api/auth/sign-in/email", { body: { email: studentEmail, password: "incorrect-password" } });
  assert.equal(badPassword.status, 401);
  const signin = await request("/api/auth/sign-in/email", { body: { email: studentEmail.toUpperCase(), password } });
  assert.equal(signin.status, 200);
  const signinCookie = sessionCookie(signin);
  const cacheCookies = signin.headers.getSetCookie().filter(value => /better-auth\.session_data/.test(value)).map(value => value.split(";")[0]);
  assert.ok(cacheCookies.length, "Expected a signed session cache cookie.");
  const browserCookie = [signinCookie, ...cacheCookies].join("; ");
  const current = await request("/api/auth/get-session", { cookie: signinCookie });
  assert.equal((await current.json()).user.id, student.id);
  const csrf = await request("/api/auth/sign-in/email", { body: { email: studentEmail, password }, origin: "https://untrusted.example" });
  assert.equal(csrf.status, 403);
  console.log("PASS login, wrong password, email normalization, session retrieval, origin protection");

  await db.update(schema.user).set({ status: "BLOCKED" }).where(eq(schema.user.id, student.id));
  const sessionsBefore = await db.select({ id: schema.session.id }).from(schema.session).where(eq(schema.session.userId, student.id));
  const blocked = await request("/api/auth/sign-in/email", { body: { email: studentEmail, password } });
  assert.equal(blocked.status, 403);
  assert.equal((await blocked.json()).code, "USER_BLOCKED");
  const sessionsAfter = await db.select({ id: schema.session.id }).from(schema.session).where(eq(schema.session.userId, student.id));
  assert.equal(sessionsAfter.length, sessionsBefore.length);
  assert.ok(!blocked.headers.getSetCookie().some((value) => value.includes("session_token=")));
  await expectRedirect("/learn", "/login?error=blocked", studentCookie);
  await expectRedirect("/admin", "/login?error=blocked", browserCookie);
  await db.update(schema.user).set({ status: "ACTIVE" }).where(eq(schema.user.id, student.id));
  console.log("PASS BLOCKED: login rejected before session creation; existing sessions denied by fresh DB checks");

  const adminSignup = await request("/api/auth/sign-up/email", { body: { name: "Auth Admin Test", email: adminEmail, password } });
  assert.equal(adminSignup.status, 200);
  const adminCookie = sessionCookie(adminSignup);
  const admin = (await adminSignup.json()).user;
  assert.equal(admin.role, "ADMIN");
  await expectPage("/admin", "Tổng quan học viện", adminCookie);
  await db.update(schema.user).set({ role: "STUDENT" }).where(eq(schema.user.id, admin.id));
  await expectRedirect("/admin", "/learn", adminCookie);
  console.log("PASS ADMIN_EMAIL promotion and immediate denial after role downgrade with the same cookie");

  await db.update(schema.session).set({ expiresAt: new Date(Date.now() - 60_000) }).where(eq(schema.session.userId, admin.id));
  await expectRedirect("/admin", "/login", adminCookie);
  const signout = await request("/api/auth/sign-out", { body: {}, cookie: signinCookie });
  assert.equal(signout.status, 200);
  await expectRedirect("/learn", "/login", signinCookie);
  await expectRedirect("/learn", "/login", browserCookie);
  const signedOutSession = await request("/api/auth/get-session", { cookie: signinCookie });
  assert.equal(await signedOutSession.json(), null);
  console.log("PASS expired sessions, sign-out and revoked-cookie rejection");
} finally {
  if (server && server.exitCode === null) server.kill();
  if (closed) await closed;
  if (db && schema) {
    // Only remove this run's two random test identities; dependent rows cascade.
    await db.delete(schema.user).where(inArray(schema.user.email, [studentEmail, adminEmail]));
    const remaining = await db.select({ id: schema.user.id }).from(schema.user).where(inArray(schema.user.email, [studentEmail, adminEmail]));
    assert.equal(remaining.length, 0, "Test users must be cleaned up.");
  }
  for (const path of compiledFiles) await unlink(path);
  await rmdir(scratch);
}

console.log("PASS auth integration verification; temporary users and credentials removed");
