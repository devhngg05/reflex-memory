# Changelog

Tất cả thay đổi đáng chú ý được ghi nhận ở đây.
Format theo [Keep a Changelog](https://keepachangelog.com/).

## [0.1.0] – 2026-11-17

### Added
- Triển khai tầng dữ liệu Drizzle: 4 bảng Better-Auth và 7 bảng nghiệp vụ, khóa ngoại cascade, unique email/token/contentHash và các index truy vấn.
- Thêm `src/db/index.ts` dùng Neon HTTP không trạng thái, nạp schema đầy đủ; `src/lib/db.ts` re-export client để giữ tương thích.
- Thêm `drizzle.config.ts`, dependency Drizzle Kit và migration SQL ban đầu; đã chạy `npx drizzle-kit push` lên Neon PostgreSQL.
- Đồng bộ `DATA-SCHEMA.md` theo schema mới: mặc định 1 khiên streak, roadmap theo học viên/bộ đề và thống kê thời gian theo giây.
- Khởi tạo dự án Next.js 16 + TypeScript strict.
- Cấu hình Neon Postgres (`@neondatabase/serverless` HTTP driver).
- Tích hợp Better-Auth (email/password).
- Tích hợp Vercel AI SDK + `AI_GATEWAY_BASE_URL`.
- Tạo bộ tài liệu "Nguồn sự thật duy nhất":
  - `docs/PRD.md` – Product Requirements Document
  - `docs/ARCHITECTURE.md` – Kiến trúc hệ thống
  - `docs/DATA-SCHEMA.md` – Thiết kế database
  - `docs/API-CONTRACTS.md` – Hợp đồng API
  - `docs/PROJECT-RULES.md` – Quy tắc dự án
  - `docs/CHANGELOG.md` – Nhật ký thay đổi
- Tạo `AGENTS.md` + `GEMINI.md` – Quy tắc nền tảng cho AI agents.
- Tạo agent skills: `implement-feature`, `build-and-ship`.
