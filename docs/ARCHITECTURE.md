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
│   │   ├── layout.tsx       # Server Layout: check role STUDENT, status ACTIVE
│   │   ├── dashboard/page.tsx
│   │   ├── study/[setId]/page.tsx
│   │   ├── arena/page.tsx
│   │   └── profile/page.tsx
│   ├── (admin)/             # Route Group – giao diện admin
│   │   ├── layout.tsx       # Server Layout: check role ADMIN
│   │   ├── dashboard/page.tsx
│   │   ├── users/page.tsx
│   │   ├── questions/page.tsx
│   │   └── reports/page.tsx
│   ├── api/
│   │   ├── auth/[...all]/route.ts   # Better-Auth catch-all
│   │   ├── student/                  # Student API routes
│   │   └── admin/                    # Admin API routes
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Landing / redirect
├── components/
│   ├── ui/                  # Primitive UI components
│   └── features/            # Feature-specific components
├── db/
│   ├── schema.ts            # Drizzle schema (single source of truth)
│   ├── index.ts             # getDb() – typed Neon HTTP client, tạo trong request
│   └── migrations/          # Drizzle migrations
├── lib/
│   ├── db.ts                # Re-export getDb() từ src/db/index.ts
│   ├── auth.ts              # Better-Auth server config
│   ├── auth-client.ts       # Better-Auth client
│   ├── ai.ts                # AI SDK client config
│   ├── crypto.ts            # HMAC-SHA256 helpers (arena signing)
│   └── guards.ts            # requireAuth(), requireAdmin(), requireActive()
├── middleware.ts             # ⚠️ Siêu mỏng – xem mục 3
└── types/
    └── index.ts             # Shared TypeScript types
```

## 3. Middleware – Quy tắc siêu mỏng

> [!CAUTION]
> `src/middleware.ts` chạy trên Edge Runtime (Cloudflare Workers).
> **Tuyệt đối KHÔNG** import ORM, database driver, hay bất kỳ thư viện nặng nào.

Middleware **chỉ** được phép:
1. Đọc cookie `session_token` (hoặc header `Authorization`).
2. Nếu không có cookie → redirect `/login` cho các route cần auth.
3. **KHÔNG** kiểm tra role, status, hay query database.

### Kiểm tra role & status – Thực hiện ở đâu?

| Nơi kiểm tra | Cách làm |
|---|---|
| **Server Layout** `(admin)/layout.tsx` | Gọi `requireAdmin()` → query user, check `role === 'ADMIN'` |
| **Server Layout** `(student)/layout.tsx` | Gọi `requireActive()` → query user, check `status !== 'BLOCKED'` |
| **API Route handlers** | Gọi `requireAuth()` / `requireAdmin()` đầu mỗi handler |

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
        L-->>B: redirect /login hoặc /403
    else OK
        L-->>B: Render page
    end

    B->>A: API call + cookie
    A->>DB: requireAuth() → verify session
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
| API path | kebab-case | `/api/student/arena/start` |
| Env var | SCREAMING_SNAKE | `AI_GATEWAY_BASE_URL` |
