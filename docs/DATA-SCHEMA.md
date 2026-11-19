# Reflex Academy – Data Schema
> Nguồn sự thật cho cấu trúc database. Map 1-1 với `src/db/schema.ts` (Drizzle ORM).

## 1. Quy ước

- Export TypeScript dùng camelCase; tên bảng/cột PostgreSQL dùng snake_case. Bốn bảng Better-Auth dùng tên số ít `user`, `session`, `account`, `verification` và export cùng tên để adapter nhận diện.
- Mọi `id` là `text` PK; Drizzle tạo UUID bằng `crypto.randomUUID()` khi insert không truyền ID. Đây là default ở ORM, không phải default SQL. Better-Auth có thể tự truyền ID.
- Các cột không có dấu `?` đều `NOT NULL`. Timestamp dùng PostgreSQL `timestamp without time zone`, ánh xạ thành `Date`.
- `createdAt` mặc định `now()`; `updatedAt` mặc định `now()` và Drizzle `$onUpdate` cập nhật khi sửa bằng ORM. SQL trực tiếp phải tự cập nhật `updatedAt`.
- Mọi FK dùng `ON DELETE CASCADE`. Xóa user hoặc bộ đề sẽ xóa dữ liệu phụ thuộc.
- `text` có enum trong Drizzle cung cấp kiểu TypeScript; không tạo PostgreSQL enum/CHECK. Validate dữ liệu đầu vào bằng Zod ở tầng API.

## 2. Quan hệ

```mermaid
erDiagram
    user ||--o{ session : has
    user ||--o{ account : has
    user ||--o{ study_sets : creates
    user ||--o{ site_settings : updates
    user ||--o{ roadmaps : plans
    user ||--o{ user_node_progress : tracks
    user ||--o{ attempt_logs : attempts
    user ||--o{ question_reports : reports
    study_sets ||--o{ knowledge_nodes : contains
    study_sets ||--o{ roadmaps : schedules
    knowledge_nodes ||--o{ questions : contains
    knowledge_nodes ||--o{ user_node_progress : tracks
    knowledge_nodes ||--o{ attempt_logs : receives
    knowledge_nodes ||--o{ question_reports : receives
    questions ||--o{ question_reports : receives
```

`verification` độc lập, tra cứu theo `identifier`, không có FK đến user.

## 3. Better-Auth (4 bảng)

### `user`

| Thuộc tính TS | Cột SQL | Kiểu / mặc định |
|---|---|---|
| id | id | text PK |
| name | name | text |
| email | email | text UNIQUE |
| emailVerified | email_verified | boolean, false |
| image | image | text? |
| coverImage | cover_image | text?; ảnh bìa hồ sơ |
| bio | bio | text?; giới thiệu bản thân |
| school | school | text?; trường / lớp / đơn vị |
| major | major | text?; chuyên ngành / môn trọng tâm |
| studyGoal | study_goal | text?; mục tiêu học tập |
| targetScore | target_score | text?; điểm mục tiêu |
| role | role | text, STUDENT; STUDENT / ADMIN |
| status | status | text, ACTIVE; ACTIVE / BLOCKED |
| xp | xp | integer, 0 |
| level | level | integer, 1 |
| streakCount | streak_count | integer, 0 |
| streakFreezeCount | streak_freeze_count | integer, 1 |
| lastActiveDate | last_active_date | text?, YYYY-MM-DD |
| dataVersion | data_version | integer, 0; phiên bản compare-and-swap khi nộp bài |
| lastSubmissionId | last_submission_id | text?; marker nội bộ cho một transaction nộp bài |
| createdAt | created_at | timestamp, now() |
| updatedAt | updated_at | timestamp, now() + ORM onUpdate |

### `session`

| Thuộc tính TS | Cột SQL | Kiểu / mặc định |
|---|---|---|
| id | id | text PK |
| userId | user_id | text FK → user.id |
| token | token | text UNIQUE |
| expiresAt | expires_at | timestamp |
| ipAddress | ip_address | text? |
| userAgent | user_agent | text? |
| createdAt | created_at | timestamp, now() |
| updatedAt | updated_at | timestamp, now() + ORM onUpdate |

### `account`

| Thuộc tính TS | Cột SQL | Kiểu / mặc định |
|---|---|---|
| id | id | text PK |
| userId | user_id | text FK → user.id |
| accountId | account_id | text |
| providerId | provider_id | text; credential hoặc social provider |
| accessToken | access_token | text? |
| refreshToken | refresh_token | text? |
| idToken | id_token | text? |
| accessTokenExpiresAt | access_token_expires_at | timestamp? |
| refreshTokenExpiresAt | refresh_token_expires_at | timestamp? |
| scope | scope | text? |
| password | password | text?, hashed password |
| createdAt | created_at | timestamp, now() |
| updatedAt | updated_at | timestamp, now() + ORM onUpdate |

Các trường token theo [core schema Better Auth](https://better-auth.com/docs/concepts/database), thay cho trường `expiresAt` chung của account trong thiết kế cũ.

### `verification`

| Thuộc tính TS | Cột SQL | Kiểu / mặc định |
|---|---|---|
| id | id | text PK |
| identifier | identifier | text |
| value | value | text |
| expiresAt | expires_at | timestamp |
| createdAt | created_at | timestamp, now() |
| updatedAt | updated_at | timestamp, now() + ORM onUpdate |

## 4. Nghiệp vụ & Cấu hình (9 bảng)

### `site_settings` — export `siteSettings`

| Thuộc tính TS | Cột SQL | Kiểu / mặc định |
|---|---|---|
| id | id | text PK, `'default'` |
| siteName | site_name | text, `'Reflex Academy'` |
| logoUrl | logo_url | text? |
| faviconUrl | favicon_url | text? |
| tagline | tagline | text?, `'Học vững, phản xạ nhanh'` |
| updatedAt | updated_at | timestamp, now() + ORM onUpdate |
| updatedBy | updated_by | text? FK → user.id (`ON DELETE SET NULL`) |

`site_settings` lưu bản ghi cấu hình thương hiệu toàn cục (`id = 'default'`); xóa tài khoản quản trị viên chỉ đặt `updated_by = null`, không xóa cấu hình thương hiệu.

### `study_sets` — export `studySets`

| Thuộc tính TS | Cột SQL | Kiểu / mặc định |
|---|---|---|
| id | id | text PK |
| creatorId | creator_id | text FK → user.id |
| title | title | text |
| rawText | raw_text | text?, văn bản gốc; API giới hạn 15 000 ký tự |
| contentHash | content_hash | text UNIQUE; SHA-256 văn bản chuẩn hóa với bản gốc, hash khóa user/source với bản sao |
| sourceHash | source_hash | text?; hash nội dung chuẩn hóa để tái sử dụng AI qua các bản sao |
| isOfficial | is_official | boolean, false |
| status | status | text, PENDING |
| createdAt | created_at | timestamp, now() |

### `knowledge_nodes` — export `knowledgeNodes`

| Thuộc tính TS | Cột SQL | Kiểu / mặc định |
|---|---|---|
| id | id | text PK |
| setId | set_id | text FK → study_sets.id |
| topicName | topic_name | text |
| coreSummary | core_summary | text? |
| orderIndex | order_index | integer |

### `questions`

| Thuộc tính TS | Cột SQL | Kiểu / mặc định |
|---|---|---|
| id | id | text PK |
| nodeId | node_id | text FK → knowledge_nodes.id |
| questionText | question_text | text |
| options | options | jsonb, string[]; bốn đáp án |
| correctAnswer | correct_answer | integer; chỉ số đáp án 0–3 trong options |
| explanation | explanation | text? |
| isVerified | is_verified | boolean, false |
| createdAt | created_at | timestamp, now() |

### `roadmaps`

| Thuộc tính TS | Cột SQL | Kiểu / mặc định |
|---|---|---|
| id | id | text PK |
| userId | user_id | text FK → user.id |
| setId | set_id | text FK → study_sets.id |
| durationDays | duration_days | integer; số ngày lộ trình |
| scheduleDates | schedule_dates | jsonb, string[]; các ngày YYYY-MM-DD |
| startDate | start_date | date; TypeScript string YYYY-MM-DD |
| endDate | end_date | date; TypeScript string YYYY-MM-DD |
| status | status | text, ACTIVE |

### `user_node_progress` — export `userNodeProgress`

| Thuộc tính TS | Cột SQL | Kiểu / mặc định |
|---|---|---|
| id | id | text PK |
| userId | user_id | text FK → user.id |
| nodeId | node_id | text FK → knowledge_nodes.id |
| masteryScore | mastery_score | real, 0; tổng điểm phản xạ gốc, có thể âm; không nhân combo |
| avgResponseTime | avg_response_time | real, 0; giây |
| attemptsCount | attempts_count | integer, 0 |
| updatedAt | updated_at | timestamp, now() + ORM onUpdate |

### `attempt_logs` — export `attemptLogs`

| Thuộc tính TS | Cột SQL | Kiểu / mặc định |
|---|---|---|
| id | id | text PK |
| userId | user_id | text FK → user.id |
| nodeId | node_id | text FK → knowledge_nodes.id |
| isCorrect | is_correct | boolean |
| timeSpentSeconds | time_spent_seconds | real; giây |
| comboMultiplier | combo_multiplier | real, 1 |
| quizSessionId | quiz_session_id | text? FK → quiz_sessions.id; null cho dữ liệu cũ |
| questionId | question_id | text? FK → questions.id; null cho dữ liệu cũ |
| mode | mode | text, daily; daily / arena |
| reflexScore | reflex_score | real, 0; điểm phản xạ sau nhân combo |
| createdAt | created_at | timestamp, now() |

### `question_reports` — export `questionReports`

| Thuộc tính TS | Cột SQL | Kiểu / mặc định |
|---|---|---|
| id | id | text PK |
| userId | user_id | text FK → user.id |
| nodeId | node_id | text FK → knowledge_nodes.id |
| questionId | question_id | text FK → questions.id |
| reason | reason | text |
| status | status | text, OPEN; OPEN / RESOLVED / DISMISSED |
| createdAt | created_at | timestamp, now() |

Tầng API cần xác minh `questionId` thuộc `nodeId`; các FK riêng lẻ không kiểm tra cặp này.

### `quiz_sessions` — export `quizSessions`

| Thuộc tính TS | Cột SQL | Kiểu / mặc định |
|---|---|---|
| id | id | text PK; UUID của phiên |
| userId | user_id | text FK → user.id |
| setId | set_id | text FK → study_sets.id |
| mode | mode | text; daily / arena |
| questionSnapshot | question_snapshot | jsonb, QuizQuestionSnapshot[]; toàn bộ câu hỏi/đáp án lúc phát hành |
| startedAt | started_at | timestamp, now(); API truyền thời gian đã ký |
| expiresAt | expires_at | timestamp |
| submittedAt | submitted_at | timestamp?; chỉ nộp khi còn null |

Snapshot có `id, nodeId, questionText, options, correctAnswer, explanation`; không trả đáp án ra API lấy quiz. Xóa bộ đề hoặc user sẽ cascade phiên; không tự dọn phiên hết hạn trong request GET. Cần tác vụ lưu trữ/dọn định kỳ khi vận hành lâu dài.

Nộp bài dùng `user.dataVersion` và `lastSubmissionId` để compare-and-swap, tuần tự hóa các cập nhật XP/progress của cùng user. Một HTTP batch transaction cập nhật user, đánh dấu phiên, chèn logs và upsert progress; request thua tranh chấp không ghi dữ liệu. Các cột này nội bộ, không cho client cập nhật qua Better-Auth.

## 5. Indexes

| Index | Bảng (cột SQL) | Loại |
|---|---|---|
| idx_user_node_progress_user_node | user_node_progress (user_id, node_id) | UNIQUE; một tiến độ cho mỗi user/node |
| idx_attempt_logs_user_created | attempt_logs (user_id, created_at) | btree |
| idx_quiz_sessions_user_started | quiz_sessions (user_id, started_at) | btree |
| idx_study_sets_source_hash | study_sets (source_hash) | btree; tra cứu cache AI |
| idx_study_sets_creator | study_sets (creator_id) | btree; lọc và join tác giả bộ đề |
| idx_knowledge_nodes_set | knowledge_nodes (set_id) | btree |
| idx_questions_node | questions (node_id) | btree |
| idx_question_reports_question | question_reports (question_id) | btree |
| idx_session_user | session (user_id) | btree |
| idx_account_user | account (user_id) | btree |
| idx_verification_identifier | verification (identifier) | btree |

Ngoài ra mỗi bảng có PK index; email, session token và contentHash có UNIQUE constraint/index.

## 6. Kết nối và quản lý schema

- `src/db/index.ts` export `getDb()`, tạo Neon HTTP client theo request và truyền toàn bộ schema vào Drizzle. `src/lib/db.ts` re-export để giữ tương thích.
- `drizzle.config.ts` dùng `@next/env` nạp `.env*`; đọc `DATABASE_URL_UNPOOLED` nếu có, hoặc dùng `DATABASE_URL` và bỏ hậu tố hostname `-pooler` để chạy migration qua endpoint trực tiếp.
- `npx drizzle-kit generate`: tạo SQL migration trong `src/db/migrations/`.
- `npx drizzle-kit push`: đối chiếu và đồng bộ schema trực tiếp lên database. Lệnh này không đánh dấu migration SQL là đã chạy; không áp dụng lại migration khởi tạo lên database đã push nếu chưa baseline migration history.
- Sau sửa schema: cập nhật tài liệu này, tạo migration và chạy `npx tsc --noEmit`.

Schema hiện có 13 bảng: 4 bảng Better-Auth và 9 bảng nghiệp vụ/cấu hình (gồm `quiz_sessions` và `site_settings`), kèm các Drizzle `relations` giữa `studySets` ↔ `user`, `knowledgeNodes`, `questions` và `siteSettings`. Các migration `0001_lovely_warbound.sql` và `0002_cool_calypso.sql` chỉ thêm bảng/cột/index và đã đồng bộ lên Neon bằng Drizzle push. Dữ liệu attempt_logs cũ giữ mode daily, reflexScore 0 và FK phiên/câu hỏi null; không tự suy diễn điểm cũ. DATA-SCHEMA và API-CONTRACTS mô tả cùng implementation hiện tại.
