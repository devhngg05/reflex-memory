# Reflex Academy – Data Schema
> Nguồn sự thật cho cấu trúc database. Map 1-1 với `src/db/schema.ts` (Drizzle ORM).

## 1. ER Diagram

```mermaid
erDiagram
    users ||--o{ sessions : has
    users ||--o{ accounts : has
    users ||--o{ verifications : has
    users ||--o{ study_sets : creates
    users ||--o{ user_node_progress : tracks
    users ||--o{ attempt_logs : attempts
    users ||--o{ question_reports : reports
    study_sets ||--o{ knowledge_nodes : contains
    knowledge_nodes ||--o{ questions : has
    knowledge_nodes ||--o{ user_node_progress : tracked_by
    roadmaps ||--o{ knowledge_nodes : references
    questions ||--o{ attempt_logs : answered_in
    questions ||--o{ question_reports : reported_in
```

## 2. Bảng Better-Auth (4 bảng)

### 2.1 `users` (mở rộng từ Better-Auth)

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | `text` PK | Better-Auth user ID |
| `name` | `text` | Tên hiển thị |
| `email` | `text` UNIQUE | Email đăng nhập |
| `emailVerified` | `boolean` | Đã xác thực email |
| `image` | `text?` | Avatar URL |
| `role` | `text` default `'STUDENT'` | `STUDENT` \| `ADMIN` |
| `status` | `text` default `'ACTIVE'` | `ACTIVE` \| `BLOCKED` |
| `xp` | `integer` default `0` | Điểm kinh nghiệm |
| `level` | `integer` default `1` | Level hiện tại |
| `streakCount` | `integer` default `0` | Số ngày streak liên tục |
| `streakFreezeCount` | `integer` default `2` | Số khiên freeze còn lại |
| `lastActiveDate` | `text?` | Ngày hoạt động cuối (YYYY-MM-DD) |
| `createdAt` | `timestamp` | Ngày tạo |
| `updatedAt` | `timestamp` | Ngày cập nhật |

### 2.2 `sessions`

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | `text` PK | Session ID |
| `userId` | `text` FK → users | |
| `token` | `text` UNIQUE | Session token |
| `expiresAt` | `timestamp` | Hết hạn |
| `ipAddress` | `text?` | |
| `userAgent` | `text?` | |
| `createdAt` | `timestamp` | |
| `updatedAt` | `timestamp` | |

### 2.3 `accounts`

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | `text` PK | |
| `userId` | `text` FK → users | |
| `accountId` | `text` | |
| `providerId` | `text` | `credential` / social |
| `accessToken` | `text?` | |
| `refreshToken` | `text?` | |
| `expiresAt` | `timestamp?` | |
| `password` | `text?` | Hashed password |
| `createdAt` | `timestamp` | |
| `updatedAt` | `timestamp` | |

### 2.4 `verifications`

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | `text` PK | |
| `identifier` | `text` | Email hoặc token target |
| `value` | `text` | Verification code / token |
| `expiresAt` | `timestamp` | |
| `createdAt` | `timestamp` | |
| `updatedAt` | `timestamp` | |

## 3. Bảng nghiệp vụ (7 bảng)

### 3.1 `study_sets`

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | `text` PK | UUID |
| `userId` | `text` FK → users | Người tạo |
| `title` | `text` | Tên bộ đề |
| `sourceText` | `text?` | Văn bản gốc (≤ 15 000 ký tự) |
| `contentHash` | `text` UNIQUE | SHA-256 của sourceText → chống trùng lặp |
| `isOfficial` | `boolean` default `false` | Admin ghim = true |
| `questionCount` | `integer` default `0` | Cache số câu hỏi |
| `createdAt` | `timestamp` | |

### 3.2 `knowledge_nodes`

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | `text` PK | UUID |
| `setId` | `text` FK → study_sets | Thuộc bộ đề nào |
| `title` | `text` | Tên nút kiến thức |
| `summary` | `text?` | Tóm tắt |
| `orderIndex` | `integer` | Thứ tự hiển thị |
| `createdAt` | `timestamp` | |

### 3.3 `questions`

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | `text` PK | UUID |
| `nodeId` | `text` FK → knowledge_nodes | Thuộc nút kiến thức |
| `content` | `text` | Nội dung câu hỏi |
| `options` | `jsonb` | `["A","B","C","D"]` |
| `correctIndex` | `integer` | Vị trí đáp án đúng (0-3) |
| `explanation` | `text?` | Giải thích đáp án |
| `difficulty` | `text` default `'MEDIUM'` | `EASY` \| `MEDIUM` \| `HARD` |
| `status` | `text` default `'PENDING'` | `PENDING` \| `APPROVED` \| `REJECTED` |
| `createdAt` | `timestamp` | |

### 3.4 `roadmaps`

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | `text` PK | UUID |
| `title` | `text` | Tên lộ trình |
| `description` | `text?` | Mô tả |
| `nodeIds` | `jsonb` | Danh sách node ID theo thứ tự |
| `createdAt` | `timestamp` | |

### 3.5 `user_node_progress`

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | `text` PK | UUID |
| `userId` | `text` FK → users | |
| `nodeId` | `text` FK → knowledge_nodes | |
| `masteryScore` | `real` default `0` | 0.0 – 1.0 |
| `totalAttempts` | `integer` default `0` | |
| `correctAttempts` | `integer` default `0` | |
| `lastAttemptAt` | `timestamp?` | |
| `updatedAt` | `timestamp` | |

### 3.6 `attempt_logs`

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | `text` PK | UUID |
| `userId` | `text` FK → users | |
| `questionId` | `text` FK → questions | |
| `selectedIndex` | `integer` | Đáp án chọn |
| `isCorrect` | `boolean` | |
| `responseTimeMs` | `integer` | Thời gian phản hồi (ms) |
| `mode` | `text` | `PRACTICE` \| `ARENA` |
| `sessionId` | `text?` | Arena session ID |
| `xpEarned` | `integer` default `0` | |
| `createdAt` | `timestamp` | |

### 3.7 `question_reports`

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | `text` PK | UUID |
| `questionId` | `text` FK → questions | |
| `userId` | `text` FK → users | Người báo |
| `reason` | `text` | Lý do báo lỗi |
| `status` | `text` default `'OPEN'` | `OPEN` \| `RESOLVED` \| `DISMISSED` |
| `adminNote` | `text?` | Ghi chú admin |
| `createdAt` | `timestamp` | |

## 4. Database Indexes (bắt buộc)

```sql
-- Composite: query progress theo user + node
CREATE INDEX idx_user_node_progress_user_node ON user_node_progress (userId, nodeId);

-- Composite: query attempt history theo user + thời gian
CREATE INDEX idx_attempt_logs_user_created ON attempt_logs (userId, createdAt);

-- Single: query nodes / questions theo set
CREATE INDEX idx_knowledge_nodes_set ON knowledge_nodes (setId);

-- Single: query questions theo node
CREATE INDEX idx_questions_node ON questions (nodeId);

-- Single: query reports theo question
CREATE INDEX idx_question_reports_question ON question_reports (questionId);

-- Unique: chống trùng content
-- (đã implicit qua UNIQUE constraint trên study_sets.contentHash)
```

> [!IMPORTANT]
> Mọi thay đổi schema phải cập nhật **cả** file này **và** `src/db/schema.ts`, sau đó chạy
> `npx drizzle-kit generate` để tạo migration.
