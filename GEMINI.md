<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

---

# Reflex Academy – Agent Instructions

## Quy tắc bắt buộc

### 1. Đọc tài liệu trước khi sửa code

Trước khi tạo hoặc chỉnh sửa bất kỳ file code nào, **BẮT BUỘC** đọc:

- `@docs/ARCHITECTURE.md` – Cấu trúc thư mục, middleware rules, naming conventions
- `@docs/DATA-SCHEMA.md` – Schema database, indexes, bảng & cột
- `@docs/API-CONTRACTS.md` – Hợp đồng API, request/response format

Nếu thay đổi liên quan đến business logic, cũng đọc thêm:
- `@docs/PRD.md` – Yêu cầu sản phẩm, quy tắc nghiệp vụ

### 2. Kiểm tra TypeScript sau mỗi thay đổi

Sau mỗi lần thay đổi code, **BẮT BUỘC** chạy:

```bash
npx tsc --noEmit
```

Nếu có lỗi TypeScript, phải sửa hết trước khi commit hoặc báo cáo hoàn thành.

### 3. Quy tắc code

- TypeScript strict, **cấm `any`**, cấm `@ts-ignore`.
- Không lộ API key / secret trong source code.
- `src/middleware.ts` phải siêu mỏng (chỉ check cookie, không import ORM/DB).
- Dùng `@neondatabase/serverless` HTTP driver (không WebSocket).
- Validate input bằng Zod.
- Import type-only: `import type { ... }`.

### 4. Cập nhật tài liệu

Khi thay đổi schema → cập nhật `docs/DATA-SCHEMA.md` + `src/db/schema.ts`.
Khi thêm/sửa API → cập nhật `docs/API-CONTRACTS.md`.
Khi thêm feature mới → ghi vào `docs/CHANGELOG.md`.

### 5. Cấu trúc thư mục

```
src/app/(auth)/      → Auth pages (login, register)
src/app/(student)/   → Student pages (dashboard, quiz, arena, profile)
src/app/(admin)/     → Admin pages (dashboard, users, questions, reports)
src/app/api/         → API routes
src/db/              → Drizzle schema & migrations
src/lib/             → Shared utilities (db, auth, ai, crypto, guards)
src/components/      → UI & feature components
src/types/           → TypeScript type definitions
```

### 6. Agent Skills

Hai skill có sẵn tại `.agents/skills/`:
- `implement-feature` – Quy trình triển khai tính năng mới
- `build-and-ship` – Quy trình build, kiểm tra, và deploy
