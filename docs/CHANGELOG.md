# Changelog

Tất cả thay đổi đáng chú ý được ghi nhận ở đây.
Format theo [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Fixed
- Khắc phục Insight `blocking-prerender-random` trên `/learn` và các route dùng chung auth: `getAuth()` chờ `connection()` trước khi khởi tạo Better-Auth; session guard và auth handler chờ kết quả async. Cập nhật kiểu suy luận client bằng `Awaited` để giữ các trường role/status.
- Thêm boundary Suspense tại các trang Learn, Quiz, Arena, Dashboard và Admin để phần đọc auth/params không chặn điều hướng giữa các trang con. Giữ tiêu đề Learn, luật combo và liên kết thoát Arena ngoài vùng tải động; các fallback có nội dung rõ ràng và không dùng giá trị ngẫu nhiên.

### Notes
- **Xác minh bản sửa auth/boundary (2026-11-18)**: TypeScript, ESLint trên các file thay đổi và production build đều thành công. Chromium/Playwright tải lại sáu route Learn/Quiz/Arena/Dashboard/Admin, kiểm tra điều hướng qua liên kết, shell có nội dung và nội dung động tải xong; không còn Issue/Insight. Đăng ký, đăng nhập, đăng xuất, đọc session và chặn sai quyền hoạt động; tài khoản và học liệu thử đã được dọn.
- **Kiểm tra TypeScript (2026-11-18)**: rà soát 32 file mới hoặc đang chỉnh sửa trong `src/`, gồm các trang Learn/Quiz/Arena/Dashboard, component UI, tiện ích và kiểu dữ liệu học viên; không phát hiện file rỗng hoặc ghi dở gây lỗi biên dịch.
- `npx tsc --noEmit` và `npx tsc --noEmit --incremental false` đều đạt **0 lỗi** (exit code 0). Mã nguồn hiện tại đã vượt qua kiểm tra; không phát sinh sửa đổi code trong lần rà soát này.

## [0.2.0] – 2026-11-17

### Added
- **Learn Hub** (`/learn`): tab "Kho bộ đề chuẩn" / "Tự tạo từ tài liệu", danh sách bộ đề với trạng thái READY/PENDING/ERROR, form tạo bộ đề (đếm 15.000 ký tự, ước lượng số câu, chọn lịch ôn 7/30/60 ngày) và chuyển Official.
- **Learn Header**: XP bar, Level, Streak + Khiên, nút bật/tắt âm thanh (lưu `localStorage`, đồng bộ đa tab) và đăng xuất dạng icon gọn.
- **Quiz Player** (`/learn/quiz/[setId]`): đồng hồ phản xạ từng câu (xanh <8s / vàng 8–12s / cam >12s), CountdownRing phiên, linh vật `Mascot` 6 biểu cảm mở khóa theo level (kính VR ≥3, tai nghe ≥6, áo choàng sét ≥10), phím tắt 1–4 và A–D, báo lỗi câu hỏi.
- **Quiz Result Review**: chấm điểm từng câu từ `attempts/submit`, hiển thị đáp án đúng, giải thích, điểm phản xạ, XP, combo và nút báo lỗi.
- **Bản đồ Chòm sao Tri thức** (`KnowledgeConstellation`): node SVG bố trí theo vành đồng tâm (WEAK trong cùng, MASTERED ngoài cùng), màu Đỏ/Vàng/Xanh ngọc theo nhóm, độ sáng và quầng pulse tỉ lệ `masteryScore`, bán kính theo `attemptsCount`, hover/focus xem chi tiết.
- **Dashboard học viên** (`/learn/dashboard/[setId]`): 3 thẻ tổng hợp + biểu đồ Recharts PieChart phân bố 3 nhóm kiến thức + chòm sao tri thức + danh sách chủ đề.
- **Đấu trường 60 giây** (`/learn/arena`): chọn bộ đề Official READY, bảng luật combo x2/x3/x5, Top 20 bảng xếp hạng tuần; trang chơi `/learn/arena/[setId]` dùng chung `QuizPlayer` chế độ `arena` (xáo câu, tự chuyển câu, tự nộp khi hết 65s).
- **Combo HUD trực tiếp**: `ComboBadge` hiển thị hệ số thật từ `formatCombo` (3–4 → x2, 5–9 → x3, ≥10 → x5) kèm confetti ở mốc 2/3/5/10.
- **Âm thanh Web Audio** (`src/lib/sound-fx.ts`): `playCorrect`, `playWrong`, `playSelect`, `playTick`, `playComboUp`, `playSound`; mute lưu `localStorage` và phát `CustomEvent`.
- **Tiện ích**: `src/lib/quiz-timer.ts`, `src/lib/combo.ts`, `src/lib/api-client.ts` (`requestJson`, `ApiClientError`, `toErrorMessage`), `src/types/student.ts`.

### Fixed
- Nộp bài không còn tự điền option A cho câu bỏ trống: payload chỉ gửi chuỗi câu đã trả lời liên tiếp đúng thứ tự snapshot, tránh server chấm sai.
- Đếm sai số câu đã trả lời / khoá phím tắt khi modal báo lỗi mở hoặc đang nộp.

### Notes
- Combo hiển thị trong lúc chơi Arena là **dự phóng theo tốc độ trả lời (<8s)** vì API quiz không trả `correctAnswer` khi đang làm; hệ số chính thức do server chấm khi nộp.
- Thêm devDependency `@types/canvas-confetti`.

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
