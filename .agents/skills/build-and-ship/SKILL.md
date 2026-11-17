---
name: build-and-ship
description: Quy trình build, kiểm tra chất lượng, và chuẩn bị deploy Reflex Academy.
---

# Skill: Build and Ship

## Khi nào dùng

Dùng skill này khi cần:
- Build production để kiểm tra lỗi
- Chuẩn bị deploy lên Cloudflare Workers
- Kiểm tra chất lượng code trước khi merge

## Quy trình (5 bước)

### Bước 1: Đọc tài liệu

Đọc nhanh để đảm bảo không có thay đổi chưa cập nhật:
1. `docs/ARCHITECTURE.md` – Confirm deploy target & constraints
2. `docs/PROJECT-RULES.md` – Review quy tắc bắt buộc

### Bước 2: Type Check

```bash
npx tsc --noEmit
```

Nếu có lỗi → sửa tất cả trước khi tiếp tục.

### Bước 3: Lint

```bash
npx eslint .
```

Sửa tất cả warnings và errors.

### Bước 4: Build

```bash
npm run build
```

Kiểm tra:
- Không có build errors.
- Bundle size hợp lý (đặc biệt middleware bundle < 1MB cho CF Workers).
- Không có dynamic imports không cần thiết.

### Bước 5: Pre-deploy Checklist

#### Bảo mật
- [ ] Không có secret/API key trong source code
- [ ] `.env.local` có trong `.gitignore`
- [ ] Tất cả env vars đã khai báo trong `docs/PROJECT-RULES.md` §8

#### Hiệu năng
- [ ] Middleware siêu mỏng (chỉ check cookie)
- [ ] Dùng `@neondatabase/serverless` HTTP driver (không WebSocket)
- [ ] Server Components mặc định, `'use client'` chỉ khi cần

#### Chất lượng
- [ ] `npx tsc --noEmit` pass
- [ ] `npx eslint .` pass
- [ ] `npm run build` pass
- [ ] Không có `console.log` trong production code
- [ ] Không có `any` type

#### Tài liệu
- [ ] `docs/CHANGELOG.md` đã cập nhật với version mới
- [ ] Tất cả schema changes đã sync giữa `src/db/schema.ts` ↔ `docs/DATA-SCHEMA.md`
- [ ] Tất cả API changes đã sync với `docs/API-CONTRACTS.md`

## Rollback Plan

Nếu deploy thất bại:
1. Revert về commit trước đó.
2. Kiểm tra Neon DB migration status (có migration nào đã apply chưa).
3. Nếu migration đã apply → cần rollback migration thủ công hoặc tạo migration mới.
