# Reflex Academy – Project Rules
> Quy tắc bắt buộc cho toàn bộ codebase. Vi phạm = block PR.

## 1. TypeScript

- **Strict mode** (`"strict": true` trong tsconfig.json) – không được tắt.
- **Cấm `any`** – dùng `unknown` + type guard nếu cần.
- **Cấm `@ts-ignore`** – dùng `@ts-expect-error` với comment giải thích nếu bất khả kháng.
- Chạy `npx tsc --noEmit` sau mỗi thay đổi để verify.

## 2. Bảo mật

- **Cấm lộ API key / secret** trong source code.
- Mọi secret phải nằm trong `.env.local` (đã có trong `.gitignore`).
- Không log secret ra console, kể cả trong dev mode.
- Validate tất cả input bằng **Zod** trước khi xử lý.

## 3. Database

- Driver: `@neondatabase/serverless` (HTTP mode) – **không** dùng WebSocket/TCP.
- ORM: Drizzle ORM (`drizzle-orm/neon-http`).
- Schema source of truth: `src/db/schema.ts` ↔ `docs/DATA-SCHEMA.md`.
- Mọi query phải dùng Drizzle query builder, không raw SQL trừ migration.

## 4. AI Integration

- Base URL cấu hình qua `AI_GATEWAY_BASE_URL` env var.
- Sẵn sàng gắn Cloudflare AI Gateway hoặc proxy khác (Groq, OpenRouter).
- Dùng Vercel AI SDK (`ai` package) với `@ai-sdk/openai` provider (compatible mode).
- Không hardcode model name – lấy từ env hoặc config.

## 5. Middleware

- `src/middleware.ts` phải **siêu mỏng** (xem `docs/ARCHITECTURE.md` §3).
- Chỉ kiểm tra cookie session, không import ORM / DB driver.
- Mục đích: giữ bundle size nhỏ cho Cloudflare Workers edge runtime.

## 6. Code Style

- Import order: built-in → external → internal (`@/*`).
- Dùng `import type` cho type-only imports.
- Component files: PascalCase (`.tsx`).
- Utility files: camelCase (`.ts`).
- Không để `console.log` trong production code (dùng structured logging nếu cần).

## 7. Git Conventions

- Branch: `feat/xxx`, `fix/xxx`, `docs/xxx`.
- Commit message: `type(scope): message` (Conventional Commits).
- Mỗi commit phải pass `npx tsc --noEmit` + `npx eslint .`.

## 8. Env Variables

| Variable | Bắt buộc | Mô tả |
|----------|---------|-------|
| `DATABASE_URL` | ✅ | Neon Postgres connection string |
| `BETTER_AUTH_SECRET` | ✅ | Secret cho Better-Auth + HMAC signing |
| `BETTER_AUTH_URL` | ✅ | Base URL ứng dụng |
| `AI_GATEWAY_BASE_URL` | ✅ | LLM API base URL |
| `GROQ_API_KEYS` | ✅ | Comma-separated API keys |
| `ADMIN_EMAIL` | ✅ | Email tài khoản admin mặc định |
| GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET | Optional | Google OAuth credentials (server only) |
