# Changelog

Tất cả thay đổi đáng chú ý được ghi nhận ở đây.
Format theo [Keep a Changelog](https://keepachangelog.com/).

## [0.1.0] – 2026-11-17

### Added
- Triển khai toàn bộ API nghiệp vụ `/api/study-sets`, `/api/quiz/[setId]`, `/api/attempts/submit`, `/api/analytics/[setId]`, `/api/arena/leaderboard`, `/api/reports` và ba API Admin users/study-sets/reports.
- Thêm AI service chọn ngẫu nhiên key Groq, model chính/fallback, output Zod 10–50 câu; SHA-256 cache và nhân bản Official không tốn lượt AI. Lưu node/câu hỏi/roadmap/READY nguyên tử qua Neon HTTP batch.
- Thêm memory engine: điểm phản xạ theo thời gian, Combo, XP/Level, Streak/Khiên theo ngày Việt Nam, lịch ôn tập 7/30/60 ngày và token HMAC SHA-256.
- Bổ sung bảng `quiz_sessions`, snapshot đáp án, điểm/mode trong attempt_logs, sourceHash và phiên bản cập nhật user; migration bổ sung đã push lên Neon. Chặn replay token, sai quyền bộ đề và lost update khi nộp đồng thời.
- Dashboard Admin 4 thẻ số liệu thật và 3 tab: tìm kiếm/phân trang/khóa học viên, Official/xóa học liệu/sửa trực tiếp câu hỏi, xem và giải quyết báo lỗi. Server layout sai quyền chuyển `/learn`; API sai quyền trả JSON 403.
- Thêm `npm run test:business`: kiểm tra thuật toán và API trên production server/Neon với AI stub cục bộ; bao gồm fallback/cache, replay đồng thời, hai phiên đồng thời, XP/streak/analytics/leaderboard, chỉnh câu hỏi khi quiz đang làm và toàn bộ thao tác Admin. Tài khoản và dữ liệu test được tự dọn.
- Triển khai Better-Auth email/password với Drizzle adapter, cấp ADMIN theo `ADMIN_EMAIL` khi đăng ký và chặn tạo session cho user BLOCKED; role/status không nhận từ client.
- Thêm hai lớp bảo vệ: middleware chỉ kiểm tra cookie, server guard `requireUser()` / `requireAdmin()` xác minh session và đọc role/status hiện tại trong DB.
- Thêm giao diện tiếng Việt cho landing page, đăng nhập, đăng ký và đăng xuất; đích `/learn`, `/admin` có bảo vệ, trang thông báo `/403` và kiểm tra `next` chống open redirect.
- Thêm `npm run test:auth` kiểm thử production server với Neon: cookie giả, sai mật khẩu, quyền ADMIN, user BLOCKED, session hết hạn/thu hồi và tự dọn tài khoản kiểm thử. Chạy `npm run build` trước; script chỉ tạo hai email ngẫu nhiên `auth-*-<uuid>@example.com`, cấu hình admin/secret riêng cho server kiểm thử, không sửa user có sẵn.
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
