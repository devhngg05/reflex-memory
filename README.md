# Reflex Academy

Next.js App Router application with Neon Postgres.

## Setup

```bash
npm install
neon login
neon init -y --org-id org-soft-fog-39137618 --project-id bold-sea-02846076 --branch production --services postgres
neon deploy
npm run dev
```

Open http://localhost:3000. `neon deploy` applies `neon.ts` and pulls credentials
into `.env.local` (or `.env` if it exists). Both environment files and the local
`.neon` project link are ignored by Git. On an already linked checkout, only
`neon deploy` is needed to reconcile services and refresh the credentials.

## Database

`src/lib/db.ts` exports the server-only `getDb()` Drizzle client. It validates
`DATABASE_URL` with `@neon/env` against `neon.ts` when called, so builds do not
require a database connection. Keep all database access on the server.

The existing `@neondatabase/serverless` driver uses HTTP for stateless queries
and non-interactive transactions. This works with this Next.js application's
request handlers without a persistent connection pool. A client has a ten-second
request timeout; obtain it inside the request that uses it. See Neon's
[driver guide](https://neon.com/docs/serverless/serverless-driver) and
[runtime-specific connection recommendations](https://neon.com/docs/connect/choose-connection)
when choosing a hosting platform.

- `DATABASE_URL`: pooled connection for application queries.
- `DATABASE_URL_UNPOOLED`: direct connection reserved for future migrations.
- `NEON_BRANCH` / `NEON_BRANCH_ID`: branch metadata written by the CLI.
- `NEON_FUNCTION_HOST_SUFFIX`: CLI routing metadata; no Functions are declared.

Only Postgres is enabled. No application tables or schema migrations are needed
for this starter's connection check. Add future schemas and migrations through
Drizzle, and test migrations on a development branch before applying them to
production. Never prefix connection strings with `NEXT_PUBLIC_`.

## Verification

```bash
npm run build
npm run test:neon
npm run start
```

`test:neon` starts the production app on temporary loopback ports, confirms `/`
loads, and calls `/api/health` against the real configured database twice. It
checks that Postgres produces a new timestamp each time, so a cached response
cannot pass. Separate app processes test missing and invalid credentials and
must return a sanitized HTTP 503. The script stops all its servers afterward;
it does not modify environment files, database tables, or production data.

`GET /api/health` returns HTTP 200 with
`{"status":"ok","services":{"postgres":"up"},"checkedAt":"..."}` only after
a successful SQL query. Unavailable or misconfigured Postgres returns HTTP 503.
Both responses disable caching and exclude connection details.

`neon deploy` provisions backend services; it does not host the Next.js frontend.
For remote app hosting, configure `DATABASE_URL` as a server-side secret on that
host, then deploy the Next.js app there.

## Google OAuth (optional)
Create a Web application OAuth 2.0 Client ID in Google Cloud Console. Add http://localhost:3000/api/auth/callback/google as an Authorized redirect URI. Put GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local and restart Next.js. Without both values, email/password remains available.
