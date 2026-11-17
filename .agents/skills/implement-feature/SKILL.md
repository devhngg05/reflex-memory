---
name: implement-feature
description: Quy trình chuẩn để triển khai một tính năng mới trong Reflex Academy.
---

# Skill: Implement Feature

## Khi nào dùng

Dùng skill này khi cần triển khai một tính năng mới (page, API route, component, hoặc business logic).

## Quy trình (7 bước)

### Bước 1: Đọc tài liệu

Đọc theo thứ tự:
1. `docs/PRD.md` – Hiểu yêu cầu nghiệp vụ liên quan
2. `docs/ARCHITECTURE.md` – Xác định vị trí file, naming convention
3. `docs/DATA-SCHEMA.md` – Kiểm tra schema cần thiết
4. `docs/API-CONTRACTS.md` – Kiểm tra API contract (nếu liên quan)

### Bước 2: Lên kế hoạch

- Liệt kê các file cần tạo / sửa.
- Xác định dependencies (thư viện, schema, API mới).
- Nếu cần schema mới → thiết kế trước, cập nhật `docs/DATA-SCHEMA.md`.
- Nếu cần API mới → thiết kế contract, cập nhật `docs/API-CONTRACTS.md`.

### Bước 3: Cập nhật Schema (nếu cần)

1. Sửa `src/db/schema.ts` theo Drizzle ORM syntax.
2. Cập nhật `docs/DATA-SCHEMA.md` cho khớp.
3. Chạy `npx drizzle-kit generate` để tạo migration.
4. Chạy `npx tsc --noEmit` để verify types.

### Bước 4: Implement Backend (API Routes)

1. Tạo route handler trong `src/app/api/`.
2. Dùng guard functions (`requireAuth()`, `requireAdmin()`, `requireActive()`).
3. Validate input bằng Zod schema.
4. Dùng Drizzle query builder (không raw SQL).
5. Trả response theo format chuẩn trong `docs/API-CONTRACTS.md`.

### Bước 5: Implement Frontend (Pages & Components)

1. Tạo page trong route group phù hợp: `(auth)`, `(student)`, `(admin)`.
2. Tạo components trong `src/components/features/` hoặc `src/components/ui/`.
3. Dùng Server Components mặc định, chỉ `'use client'` khi cần interactivity.
4. Fetch data qua Server Components hoặc API routes.

### Bước 6: Kiểm tra TypeScript

```bash
npx tsc --noEmit
```

Sửa tất cả lỗi TypeScript trước khi tiếp tục.

### Bước 7: Cập nhật tài liệu

- Ghi feature vào `docs/CHANGELOG.md` dưới version hiện tại.
- Nếu có API mới → đã cập nhật ở Bước 2.
- Nếu có schema mới → đã cập nhật ở Bước 3.

## Checklist cuối cùng

- [ ] `npx tsc --noEmit` pass
- [ ] Không có `any` trong code mới
- [ ] Không có secret/API key lộ trong source
- [ ] `middleware.ts` không bị sửa (trừ khi thật cần thiết & vẫn siêu mỏng)
- [ ] Docs đã cập nhật (`DATA-SCHEMA.md`, `API-CONTRACTS.md`, `CHANGELOG.md`)
