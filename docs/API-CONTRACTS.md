# Reflex Academy – API Contracts
> Hợp đồng chi tiết cho toàn bộ API routes. Mọi endpoint trả JSON.

## 1. Auth Routes (Better-Auth)

Better-Auth xử lý tự động qua catch-all `src/app/api/auth/[...all]/route.ts`.

| Method | Path | Mô tả |
|--------|------|-------|
| POST | `/api/auth/sign-up/email` | Đăng ký email/password |
| POST | `/api/auth/sign-in/email` | Đăng nhập |
| POST | `/api/auth/sign-out` | Đăng xuất |
| GET | `/api/auth/get-session` | Lấy session hiện tại |

## 2. Student Routes

> [!NOTE]
> Tất cả route `/api/student/*` yêu cầu cookie session hợp lệ + `role = STUDENT` + `status = ACTIVE`.

### 2.1 Study Sets

#### `GET /api/student/study-sets`
Lấy danh sách bộ đề (official + của mình).

**Response 200:**
```json
{
  "sets": [
    {
      "id": "uuid",
      "title": "Toán lớp 12",
      "isOfficial": true,
      "questionCount": 30,
      "createdAt": "2026-01-01T00:00:00Z"
    }
  ]
}
```

#### `POST /api/student/study-sets`
Tạo bộ đề từ văn bản tuỳ chỉnh.

**Request Body:**
```json
{
  "title": "Sinh học ADN",
  "sourceText": "Nội dung văn bản... (≤ 15000 ký tự)"
}
```

**Validation:**
- `sourceText.length ≤ 15_000`
- Server tính `contentHash = SHA-256(sourceText)`, nếu trùng → `409 Conflict`

**Response 201:**
```json
{ "setId": "uuid", "message": "Đang xử lý tạo câu hỏi..." }
```

### 2.2 Quiz Practice

#### `GET /api/student/quiz/:nodeId`
Lấy câu hỏi luyện tập theo nút kiến thức.

**Query params:** `limit` (default 10, max 50)

**Response 200:**
```json
{
  "questions": [
    {
      "id": "uuid",
      "content": "Câu hỏi...",
      "options": ["A", "B", "C", "D"],
      "difficulty": "MEDIUM"
    }
  ]
}
```
> `correctIndex` và `explanation` **KHÔNG** trả ở đây.

#### `POST /api/student/quiz/:nodeId/submit`
Submit kết quả luyện tập.

**Request Body:**
```json
{
  "answers": [
    { "questionId": "uuid", "selectedIndex": 2, "responseTimeMs": 3200 }
  ]
}
```

**Response 200:**
```json
{
  "results": [
    {
      "questionId": "uuid",
      "isCorrect": true,
      "correctIndex": 2,
      "explanation": "Giải thích...",
      "xpEarned": 10
    }
  ],
  "totalXp": 50,
  "newLevel": 2,
  "streakCount": 5
}
```

### 2.3 Arena 60s (Đấu trường)

#### `POST /api/student/arena/start`
Bắt đầu phiên Đấu trường 60s.

**Response 200:**
```json
{
  "quizSessionId": "uuid",
  "startedAt": "2026-01-01T12:00:00.000Z",
  "signature": "hmac-sha256-hex-string",
  "questions": [
    {
      "id": "uuid",
      "content": "...",
      "options": ["A", "B", "C", "D"]
    }
  ]
}
```

> [!IMPORTANT]
> **Cơ chế chống gian lận thời gian:**
> ```
> signature = HMAC-SHA256(BETTER_AUTH_SECRET, quizSessionId + "|" + startedAt)
> ```
> Client phải gửi lại cả 3 giá trị khi submit. Server verify:
> 1. Chữ ký hợp lệ
> 2. `Date.now() - startedAt ≤ 65_000ms` (60s + 5s tolerance)

#### `POST /api/student/arena/submit`
Submit kết quả Đấu trường.

**Request Body:**
```json
{
  "quizSessionId": "uuid",
  "startedAt": "2026-01-01T12:00:00.000Z",
  "signature": "hmac-sha256-hex-string",
  "answers": [
    { "questionId": "uuid", "selectedIndex": 1, "responseTimeMs": 2100 }
  ]
}
```

**Response 200:**
```json
{
  "valid": true,
  "score": 450,
  "combo": 7,
  "xpEarned": 120,
  "results": [ "..." ]
}
```

**Response 403 (gian lận):**
```json
{ "error": "INVALID_SIGNATURE" | "SESSION_EXPIRED" }
```

### 2.4 Profile & Streak

#### `GET /api/student/profile`

**Response 200:**
```json
{
  "xp": 850,
  "level": 4,
  "streakCount": 12,
  "streakFreezeCount": 1,
  "lastActiveDate": "2026-01-15",
  "mascotStage": "TEEN"
}
```

### 2.5 Question Reports

#### `POST /api/student/reports`

**Request Body:**
```json
{
  "questionId": "uuid",
  "reason": "Đáp án sai, đáp án đúng phải là B"
}
```

**Response 201:**
```json
{ "reportId": "uuid" }
```

## 3. Admin Routes

> [!NOTE]
> Tất cả route `/api/admin/*` yêu cầu `role = ADMIN`.

### 3.1 User Management

#### `GET /api/admin/users`
**Query:** `page`, `limit`, `status`, `search`

**Response 200:**
```json
{
  "users": [{ "id": "...", "email": "...", "role": "STUDENT", "status": "ACTIVE" }],
  "total": 100,
  "page": 1
}
```

#### `PATCH /api/admin/users/:userId`
Cập nhật trạng thái / role.

**Request Body:**
```json
{ "status": "BLOCKED" }
```

### 3.2 Question Review

#### `GET /api/admin/questions`
**Query:** `status` (`PENDING` | `APPROVED` | `REJECTED`), `page`, `limit`

#### `PATCH /api/admin/questions/:questionId`
Duyệt / sửa câu hỏi.

**Request Body:**
```json
{
  "status": "APPROVED",
  "content": "Nội dung đã sửa (nếu cần)",
  "correctIndex": 2
}
```

### 3.3 Official Study Sets

#### `PATCH /api/admin/study-sets/:setId`
Ghim / bỏ ghim bộ đề chuẩn.

**Request Body:**
```json
{ "isOfficial": true }
```

### 3.4 Report Management

#### `GET /api/admin/reports`
**Query:** `status` (`OPEN` | `RESOLVED` | `DISMISSED`), `page`, `limit`

#### `PATCH /api/admin/reports/:reportId`

**Request Body:**
```json
{
  "status": "RESOLVED",
  "adminNote": "Đã sửa đáp án"
}
```

## 4. Error Response Format

Mọi lỗi trả về dạng thống nhất:

```json
{
  "error": "ERROR_CODE",
  "message": "Human-readable description"
}
```

| HTTP | Error Code | Khi nào |
|------|-----------|---------|
| 400 | `VALIDATION_ERROR` | Body không hợp lệ |
| 401 | `UNAUTHORIZED` | Chưa đăng nhập |
| 403 | `FORBIDDEN` | Sai role hoặc bị BLOCKED |
| 404 | `NOT_FOUND` | Resource không tồn tại |
| 409 | `DUPLICATE_CONTENT` | contentHash trùng |
| 429 | `RATE_LIMITED` | Quá nhiều request |
