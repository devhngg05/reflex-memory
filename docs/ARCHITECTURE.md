# Reflex Academy – Architecture
> Nguồn sự thật cho cấu trúc mã nguồn. Đọc file này **trước khi** tạo / di chuyển bất kỳ file nào.

## 1. Tech Stack

| Lớp | Công nghệ |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript 5 – strict, no `any` |
| Database | Neon Postgres (`@neondatabase/serverless` HTTP driver) |
| ORM | Drizzle ORM (`drizzle-orm/neon-http`) |
| Auth | Better-Auth (email/password) |
| AI | Vercel AI SDK → `AI_GATEWAY_BASE_URL` (Groq / CF AI Gateway) |
| Styling | Tailwind CSS 4 |
| Deploy target | Cloudflare Workers (edge) → middleware phải siêu mỏng |

## 2. Cây thư mục

```
src/
├── app/
│   ├── (auth)/              # Route Group – login, register
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (student)/           # Route Group – giao diện học viên
│   │   ├── layout.tsx       # Server Layout: requireUser() trong Suspense
│   │   ├── learn/layout.tsx # App Shell học viên với sticky LearnHeader + menu điều hướng
│   │   ├── learn/error.tsx  # Error boundary vùng /learn kèm nút thử lại
│   │   ├── learn/page.tsx   # /learn: requireUser() gần nơi đọc dữ liệu
│   │   ├── learn/create/page.tsx  # /learn/create: phòng soạn đề AI 2 cột kèm thẻ tác giả
│   │   └── learn/profile/page.tsx # /learn/profile: hồ sơ học viên chuẩn Facebook
│   ├── (admin)/             # Route Group – giao diện admin
│   │   ├── layout.tsx       # Server Layout: requireAdmin() trong Suspense
│   │   ├── admin/layout.tsx # /admin: server guard, sai role → /learn
│   │   └── admin/page.tsx   # Dashboard 4 thẻ / 4 tab thao tác API thật (gồm Thương hiệu & Logo)
│   ├── api/
│   │   ├── auth/[...all]/route.ts   # Better-Auth catch-all
│   │   ├── study-sets/route.ts      # GET/POST tạo, cache hoặc clone Official
│   │   ├── quiz/[setId]/route.ts    # GET daily/arena và token HMAC
│   │   ├── attempts/submit/route.ts # POST chấm bài / lưu nguyên tử
│   │   ├── analytics/[setId]/route.ts
│   │   ├── arena/leaderboard/route.ts
│   │   ├── reports/route.ts        # POST báo lỗi
│   │   ├── user/profile/route.ts   # GET/PATCH hồ sơ học viên + thống kê
│   │   ├── upload/route.ts         # POST tải ảnh avatar / cover / logo (≤ 5MB)
│   │   └── admin/                 # users, study-sets, reports, settings
│   ├── layout.tsx           # Root layout
│   ├── not-found.tsx        # Trang 404 toàn cục
│   ├── 403/page.tsx         # Thông báo không đủ quyền
│   └── page.tsx             # Landing / redirect
├── components/
│   ├── ui/                  # Primitive UI components (Alert, Avatar, Badge, Brand, Button, Card, Input, Modal, Tabs, Textarea)
│   └── features/            # Feature-specific components
├── db/
│   ├── schema.ts            # Drizzle schema (single source of truth)
│   ├── index.ts             # getDb() – typed Neon HTTP client, tạo trong request
│   └── migrations/          # Drizzle migrations
├── lib/
│   ├── utils.ts             # cn() – gộp class Tailwind an toàn thuần TypeScript
│   ├── db.ts                # Re-export getDb() từ src/db/index.ts
│   ├── auth.ts              # getAuth(): Better-Auth + Drizzle, tạo theo request
│   ├── auth-client.ts       # Better-Auth client
│   ├── auth-validation.ts   # Zod schemas dùng chung cho form và auth hook
│   ├── auth-redirect.ts     # Kiểm tra đường dẫn next nội bộ
│   ├── ai-service.ts        # Groq key rotation / model fallback / SHA-256 / lưu câu hỏi
│   ├── memory-engine.ts     # Điểm, combo, XP/level, streak, lịch ôn tập, token HMAC
│   ├── study-service.ts     # Phân quyền bộ đề, join author, hồ sơ học viên, cache & sao chép
│   ├── quiz-service.ts      # Phát hành quiz, snapshot, chấm điểm nguyên tử
│   ├── admin-service.ts     # Summary / phân trang / biên tập học liệu / site settings
│   ├── upload-service.ts    # Kiểm tra chữ ký tệp ảnh & lưu trữ Blob / S3-R2 / local public/uploads
│   ├── api.ts               # JSON, body/query Zod, Origin checks, bắt lỗi an toàn
│   ├── api-error.ts         # ApiError dùng cho API và server guard
│   └── session-guard.ts     # requireUser(), requireAdmin(): xác minh session + DB
├── middleware.ts             # ⚠️ Siêu mỏng – xem mục 3
└── types/
    └── index.ts             # Shared TypeScript types
```

## 3. Middleware – Quy tắc siêu mỏng

> [!CAUTION]
> `src/middleware.ts` chạy trên Edge Runtime (Cloudflare Workers).
> **Tuyệt đối KHÔNG** import ORM, database driver, hay bất kỳ thư viện nặng nào.

Middleware **chỉ** được phép:
1. Đọc cookie `better-auth.session_token` hoặc `__Secure-better-auth.session_token`.
2. Nếu không có cookie → redirect `/login` cho các route cần auth.
3. **KHÔNG** kiểm tra role, status, hay query database.

### Kiểm tra role & status – Thực hiện ở đâu?

| Nơi kiểm tra | Cách làm |
|---|---|
| **Server Layout** `(admin)/layout.tsx` | Gọi `requireAdmin()` → query user, check `role === 'ADMIN'` |
| **Server Layout** `(student)/layout.tsx` | Gọi `requireUser()` → xác minh session và `status === 'ACTIVE'` |
| **Page / nơi đọc dữ liệu** | Gọi lại guard trước truy vấn; layout không đảm bảo mọi route con được bảo vệ |
| **API Route handlers** | Gọi `requireUser({ api: true })` hoặc `requireAdmin({ api: true })`; apiHandler chuyển ApiError thành JSON 401/403 |

Middleware chỉ áp dụng `/learn/:path*`, `/admin/:path*`; thiếu cookie chuyển `/login` và giữ đường dẫn ban đầu qua `next`. Cookie giả, hết hạn hoặc bị thu hồi sẽ bị guard phía server từ chối. User bị BLOCKED sau đăng nhập bị chặn ở request tiếp theo; role ADMIN cũng được đọc lại từ DB.

Next.js 16 deprecated tên `middleware.ts` để chuyển sang `proxy.ts`; dự án giữ `src/middleware.ts` theo yêu cầu triển khai và tính tương thích Edge hiện tại. Không thêm `proxy.ts` song song. Middleware không import auth, Drizzle, DB driver hay thư viện auth.

Vì `cacheComponents` đang bật, các bước đọc session nằm trong `<Suspense>`. `getAuth()` là hàm async, gọi `await connection()` từ `next/server` **trước khi** tạo DB client và khởi tạo Better-Auth để random context chỉ được tạo khi có request. Guard và auth route handler đều `await getAuth()`; client suy luận additional fields từ `Awaited<ReturnType<typeof getAuth>>`. Không giữ DB singleton với `AbortSignal` đã hết hạn. Cookie cache có chữ ký trong 5 phút. StudentLayout dùng cookie cache cho khung giao diện; guard tại trang dữ liệu, Admin và API gọi getSession với disableCookieCache để kiểm tra quyền hiện tại, không JOIN lại sau đó. Timeout 12 giây áp dụng cho từng HTTP fetch. Guard thử lại hai lần khi kết nối gián đoạn; chỉ dùng React `cache()` trong một render, không `use cache` cho quyền truy cập.

Các trang `/learn`, `/learn/quiz/[setId]`, `/learn/arena`, `/learn/arena/[setId]`, `/learn/dashboard/[setId]` và `/admin` đặt guard cùng phần đọc params trong component async bên dưới Suspense của chính trang. Boundary ở layout không bao phủ điều hướng giữa các trang dùng chung layout. Tiêu đề Learn, luật combo và liên kết thoát Arena nằm ngoài boundary của dữ liệu động; các fallback hiển thị thông báo tải xác định.

`getAuth()` cấu hình email/password, `drizzleAdapter` với bốn bảng auth và `transaction: false` phù hợp Neon HTTP. Hook tạo user quyết định ADMIN từ `ADMIN_EMAIL`; role/status không cho client ghi. Hook tạo session từ chối user không ACTIVE. `nextCookies()` hỗ trợ đồng bộ cookie khi gọi Better-Auth phía server.

Các API mutation nghiệp vụ dùng Zod, kiểm tra Origin khi có header và không lộ lỗi driver/provider. Toàn bộ truy vấn dùng Drizzle query builder; `sql` chỉ dùng biểu thức/giá trị tham số trong INSERT SELECT có điều kiện, không ghép input vào raw SQL. `db.batch()` là transaction qua HTTP, không dùng interactive transaction/WebSocket. Lưu câu hỏi AI mở client mới sau khi model hoàn tất sau bước gọi dịch vụ bên ngoài.

Quiz lưu snapshot và thời gian ở `quiz_sessions`, ký payload bằng HMAC SHA-256. Khi nộp, compare-and-swap trên user cùng marker riêng chặn replay và lost update giữa các phiên; tất cả cập nhật user/logs/progress/submittedAt chung transaction. Thứ tự câu và tổng thời gian được xác minh; thời gian riêng từng câu do client đo, không phải chứng cứ độc lập từ server.

Dashboard client ở `components/features/admin/AdminDashboard.tsx`, DTO chia sẻ tại `types/admin.ts`. Không truyền DB client, auth config hoặc secret xuống client. Admin chỉ thao tác khóa/mở STUDENT để tránh tự khóa tài khoản quản trị.

## 4. Luồng xác thực

```mermaid
sequenceDiagram
    participant B as Browser
    participant M as Middleware (Edge)
    participant L as Server Layout
    participant A as API Route
    participant DB as Neon Postgres

    B->>M: Request + cookie
    M->>M: Có cookie? Không → redirect /login
    M->>L: Forward request
    L->>DB: getSession() + getUser()
    L->>L: Check role / status
    alt Blocked or wrong role
        L-->>B: redirect /login hoặc /learn
    else OK
        L-->>B: Render page
    end

    B->>A: API call + cookie
    A->>DB: Verify session + đọc user hiện tại
    A->>A: Check role / status
    A-->>B: JSON response
```

## 5. Quy ước đặt tên

| Loại | Convention | Ví dụ |
|---|---|---|
| Route file | `page.tsx`, `route.ts` | `src/app/(student)/arena/page.tsx` |
| Component | PascalCase | `QuizCard.tsx` |
| Utility / lib | camelCase | `src/lib/crypto.ts` |
| DB schema | snake_case | `study_sets`, `attempt_logs` |
| API path | kebab-case | `/api/attempts/submit` |
| Env var | SCREAMING_SNAKE | `AI_GATEWAY_BASE_URL` |
