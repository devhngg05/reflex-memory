# Changelog

## 2026-11-18

- Hoàn thiện thương hiệu Reflex Memory trên UI, giữ tên Admin tùy chỉnh và schema hiện tại; bỏ kính linh vật, làm gọn menu tài khoản và bố cục Learn 8/2.
- Trang chủ thêm chọn giao diện/ngôn ngữ và ba tab mô phỏng sản phẩm song ngữ.

- Cache phiên năm phút, timeout theo HTTP request, thử lại khi Neon gián đoạn và kiểm tra quyền trực tiếp.
- Giao diện sáng/tối, Be Vietnam Pro và JetBrains Mono, ngôn ngữ Việt/Anh, menu tài khoản thống nhất trên mọi kích thước.
- Thẻ chọn thư viện và tạo đề AI, lưới chuyển câu bằng phím mũi tên và linh vật phản ứng theo con trỏ, thời gian và kết quả.

Tất cả thay đổi đáng chú ý được ghi nhận ở đây.
Format theo [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

- Reflex Memory: giao diện cam sáng/tối, 31 mốc Rank, tiến độ XP theo cấp, heatmap theo năm và ôn tập từng nhánh. Guard tách kiểm tra khung giao diện khỏi kiểm tra quyền truy cập dữ liệu.

### Added
- **Đại tu UI/UX Toàn hệ thống & Đồng bộ Điều hướng (Giai đoạn 5)**:
  - Nâng cấp App Shell học viên (`src/app/(student)/layout.tsx`, `learn/layout.tsx`, `LearnHeader.tsx`, `XPBar.tsx`): thanh dính glassmorphism kèm menu điều hướng chính (*Kho học liệu*, *Tạo bộ đề*, *Đấu trường 60s*), cụm Gamification thu gọn, **User Profile Dropdown** (hỗ trợ mở nhanh `/admin` cho `ADMIN`) và menu di động tối ưu cho màn hình `< 360px`.
  - Làm mới Trang chủ (`src/app/page.tsx`) và cụm Xác thực (`AuthShell.tsx`, `AuthForm.tsx`, `SignOutButton.tsx`) bằng bộ UI primitives mới kèm thẻ mô phỏng trực quan trải nghiệm Hồ sơ & Đấu trường.
  - Chuẩn hóa không gian Luyện tập, Đấu trường & Thống kê: `QuizPlayer.tsx` (thanh tiến độ mượt, thẻ lựa chọn A–D sắc nét, tương thích selector E2E), `QuizResultReview.tsx`, refactor `ReportQuestionModal.tsx` sang `Modal.tsx`, nâng cấp `/api/arena/leaderboard` + `Leaderboard.tsx` hiển thị `Avatar` và `school`, làm mới `ComboRules.tsx`, `ArenaSetPicker.tsx` và `Dashboard.tsx`.
  - Bổ sung trang lỗi chuẩn App Router: `src/app/not-found.tsx` (404 toàn cục), `src/app/(student)/learn/error.tsx` (Error Boundary vùng học tập) và đồng bộ `src/app/403/page.tsx`.
- **Trang Tạo bộ đề trắc nghiệm kèm Thông tin Tác giả Học viên (Giai đoạn 4)**:
  - Thêm `src/components/features/learn/StudentAuthorCard.tsx` hiển thị ảnh bìa mini, `Avatar`, trường/chuyên ngành, mục tiêu học tập, bảng 4 chỉ số cá nhân (Level, XP, Streak, Bộ đề đã tạo) và liên kết nhanh `/learn/profile` (hỗ trợ cả Server prop `profile` lẫn tự fetch client kèm skeleton).
  - Nâng cấp `src/components/features/learn/CreateStudySetForm.tsx` theo bố cục Split-View 2 cột (`lg:grid-cols-[1.6fr_1fr]`) kèm sticky sidebar `StudentAuthorCard` + hộp **"Mẹo tạo đề chuẩn AI"**, bổ sung trường `description`, nút chèn tài liệu mẫu, nút đọc tệp `.txt` / `.md`, cài đặt thời gian làm bài (`15p/30p/45p/60p`) và mức độ câu hỏi (`Cơ bản` / `Vận dụng` / `Tổng hợp`).
  - Tạo route chuyên biệt `src/app/(student)/learn/create/page.tsx` và nâng cấp `src/app/(student)/learn/page.tsx` + `LearnHub.tsx`; đồng bộ backend `POST /api/study-sets`, `study-service.ts`, `ai-service.ts` giữ tương thích ngược 100%.
  - Bổ sung `title`, `isOfficial`, `author` trong `GET /api/quiz/[setId]` (`src/lib/quiz-service.ts`) và hiển thị huy hiệu tác giả trên `StudySetList.tsx`, `ArenaSetPicker.tsx` và màn hình làm bài `QuizPlayer.tsx`.
- **Trang cá nhân Học viên (`/learn/profile`) & Đồng bộ Thương hiệu/Logo (Giai đoạn 3)**:
  - Xây dựng bộ component `src/components/features/profile/`: `ImageUploadTrigger.tsx` (preview tức thì + tự động nén/resize ảnh bằng HTML5 Canvas trước khi gửi `POST /api/upload`), `ProfileHeader.tsx` (layout ảnh bìa + Avatar tròn đè mép + huy hiệu Level/Role + tag học tập + cụm chỉ số nhanh), `ProfileTabs.tsx` (3 tab: Tổng quan & Tiến độ học, Bộ đề của tôi, Chỉnh sửa thông tin đồng bộ `LearnHeader` qua `router.refresh()`) và `ProfilePageClient.tsx`.
  - Tạo route `src/app/(student)/learn/profile/page.tsx` kế thừa khung `learn/layout.tsx`, bảo vệ bằng `requireUser()` bên dưới `Suspense` kèm skeleton loading và gắn liên kết Avatar/tên tại `LearnHeader.tsx`.
  - Nâng cấp `src/components/ui/Brand.tsx`, `src/components/ui/Tabs.tsx`, `next.config.ts` và bổ sung tab thứ 4 **"Thương hiệu & Logo"** tại `src/components/features/admin/AdminDashboard.tsx` với tính năng tải logo (`type="logo"`), chỉnh sửa `siteName`/`tagline` và Live Preview theo thời gian thực.
- **Database Schema, Better Auth & Backend APIs (Giai đoạn 2)**:
  - Mở rộng `src/db/schema.ts` (migration `0002_cool_calypso.sql`, đã đồng bộ lên Neon): bổ sung 6 cột hồ sơ học tập trên bảng `user` (`coverImage`, `bio`, `school`, `major`, `studyGoal`, `targetScore`), tạo bảng `site_settings` lưu thương hiệu website, thêm index `idx_study_sets_creator` và khai báo Drizzle `relations`.
  - Cập nhật `src/lib/auth.ts`, `src/lib/auth-client.ts`, `src/types/student.ts` và `src/types/admin.ts`: đồng bộ `user.additionalFields` cho cả Server/Client Session và bổ sung các kiểu `UserProfile`, `StudySetAuthor`, `SiteSettings`.
  - Nâng cấp `src/lib/study-service.ts`, `src/lib/admin-service.ts` và thêm `src/lib/upload-service.ts`: join thông tin `author` cho bộ đề, triển khai `getStudentProfileWithStats`, `updateStudentProfile`, `getSiteSettings`, `updateSiteSettings` và lưu trữ ảnh linh hoạt (Vercel Blob / S3-R2 / local `public/uploads/`).
  - Thêm và cập nhật các API Route Handlers: `GET/PATCH /api/user/profile`, `POST /api/upload`, `GET/PATCH /api/admin/settings` và bổ sung `author` trong `GET /api/study-sets`.
- **Design System & UI Primitives (Giai đoạn 1)**:
  - Nâng cấp `src/app/globals.css`: đồng bộ Design Tokens và `@theme inline` (`--background`, `--foreground`, `--surface`, `--primary` / hover / active / tint, `--success`, `--warning`, `--danger`, `--muted`, Geist Sans & Mono), chuẩn hóa `:focus-visible`, bổ sung `.sticky-header` / `.glass-header`, `.smooth-transition` và custom scrollbar (giữ nguyên toàn bộ `.admin-*`, `.button-primary`, `.form-*`, `.eyebrow`).
  - Thêm `src/lib/utils.ts`: hàm `cn(...)` thuần TypeScript khử trùng lặp và giải quyết xung đột nhóm class Tailwind an toàn.
  - Xây dựng bộ UI Primitives chuẩn TypeScript + WAI-ARIA trong `src/components/ui/`: `Button.tsx`, `Input.tsx`, `Textarea.tsx`, `Card.tsx` (`Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`), `Avatar.tsx`, `Modal.tsx` và `Badge.tsx`.

### Fixed
- Khắc phục toàn bộ lỗi và cảnh báo ESLint (`react-hooks/set-state-in-effect` và `@typescript-eslint/no-unused-vars`) tại `SoundToggle.tsx` (dùng `useSyncExternalStore`), `StudySetList.tsx`, `QuizPlayer.tsx`, `Leaderboard.tsx` và `Dashboard.tsx` để `npm run lint` đạt 0 lỗi, 0 cảnh báo.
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
- Added optional Google OAuth and provider discovery with email/password fallback.
- Learner interface: achievement preview, motion primitives, rank sidebar, weekly streak panel, daily activity heatmap and per-set cumulative growth.
