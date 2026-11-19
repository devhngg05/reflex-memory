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

### Cấu hình và dữ liệu đầu vào

- Better-Auth dùng `drizzleAdapter` với bốn bảng `user`, `session`, `account`, `verification` trong `src/db/schema.ts`. Runtime dùng Neon HTTP, adapter không dùng interactive transaction. `getAuth()` chờ `connection()` trước khi khởi tạo; session guard và auth handler chờ `getAuth()` để auth luôn được tạo theo request, không chạy khi prerender.
- Cần `BETTER_AUTH_SECRET` ít nhất 32 ký tự, `BETTER_AUTH_URL` là URL HTTP(S) của ứng dụng và `ADMIN_EMAIL` hợp lệ. Không đưa các biến này vào client bundle.
- `POST /api/auth/sign-up/email`: body `{ "name": "Minh Anh", "email": "ban@example.com", "password": "mat-khau-it-nhat-8-ky-tu" }`. Tên được trim, dài 2–80 ký tự; mật khẩu 8–128 ký tự, không trim mật khẩu. Đăng ký thành công tự tạo session.
- `POST /api/auth/sign-in/email`: body `{ "email": "ban@example.com", "password": "..." }`. Email được chuẩn hóa chữ thường; mật khẩu bắt buộc, tối đa 128 ký tự. Có thể truyền `rememberMe` (boolean) và `callbackURL` theo Better-Auth.
- Zod kiểm tra input phía server và client. Better-Auth tiếp tục kiểm tra mật khẩu, cookie ký, session và origin/CSRF.
- Khi tạo user, server tự đặt `role = ADMIN` nếu email khớp `ADMIN_EMAIL` sau trim/lowercase; còn lại `STUDENT`. `status` luôn khởi tạo `ACTIVE`. Các trường quyền không được nhận từ client (`input: false`); các trường XP/level/streak giữ default DB. Thay đổi `ADMIN_EMAIL` không tự cập nhật user đã tồn tại.
- `user.additionalFields` trong Better-Auth khai báo đầy đủ `role`, `status`, các trường hồ sơ học tập (`coverImage`, `bio`, `school`, `major`, `studyGoal`, `targetScore`) và chỉ số gamification (`xp`, `level`, `streakCount`, `streakFreezeCount`, `lastActiveDate`) với `input: false` để cả Server Component và Client Session (`inferAdditionalFields`) đọc được an toàn.
- Hook trước khi tạo session đọc trạng thái user trong DB. Nếu tài khoản không còn hoặc không `ACTIVE`, đăng nhập bị từ chối trước khi tạo session/cookie mới. Mật khẩu sai vẫn trả `401`.

### Response và cookie

Auth giữ nguyên giao thức Better-Auth, là **ngoại lệ** với error format của API nghiệp vụ ở mục 4:

```json
{ "code": "USER_BLOCKED", "message": "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên." }
```

| Tình huống | HTTP / kết quả |
|---|---|
| Đăng ký thành công | 200, `{ token, user }` và cookie session |
| Đăng nhập thành công | 200, `{ redirect, token, url, user }` và cookie session |
| Input không hợp lệ | 400, lỗi Zod/hợp đồng Better-Auth; hook riêng trả `VALIDATION_ERROR` |
| Sai email hoặc mật khẩu | 401, `INVALID_EMAIL_OR_PASSWORD` |
| User bị khóa, đăng nhập với mật khẩu đúng | 403, `USER_BLOCKED`; không tạo session mới |
| Email đã tồn tại | Lỗi theo Better-Auth, thường 422 với `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL` |
| Không có session / session hết hạn hoặc bị thu hồi | `GET /api/auth/get-session` trả `null` |
| Đăng xuất | `POST /api/auth/sign-out`, body `{}`; thu hồi session hiện tại và xóa cookie |

Cookie mặc định là `better-auth.session_token` cho HTTP hoặc `__Secure-better-auth.session_token` cho HTTPS; HttpOnly, SameSite=Lax, Secure khi dùng HTTPS. Better Auth cache cookie phiên trong 5 phút. Guard kiểm tra lại phiên và tài khoản trong DB, trả 503 SESSION_UNAVAILABLE nếu kết nối vẫn lỗi sau hai lần thử lại; server không dùng cookie chứa role/status để quyết định quyền.

### Hai lớp bảo vệ trang

1. `src/middleware.ts` chỉ kiểm tra cookie session tồn tại cho `/learn/:path*`, `/admin/:path*`. Thiếu cookie → `/login?next=<đường-dẫn-ban-đầu>`. Có cookie chưa có nghĩa là đã xác thực.
2. `src/lib/session-guard.ts`: `requireUser()` xác minh session qua Better-Auth và đọc user hiện tại từ DB; không có user/session → `/login`, user không ACTIVE → `/login?error=blocked`. `requireAdmin()` gọi `requireUser()` rồi yêu cầu role ADMIN; sai quyền → `/learn`. Truyền `{ api: true }` để trả lỗi 401/403 thay cho redirect.

Server layout của hai route group gọi guard trong Suspense; các trang Learn/Quiz/Arena/Dashboard và Admin cũng gọi guard ngay trước khi đọc dữ liệu, trong component async dưới Suspense của chính trang để điều hướng giữa các trang con không bị chặn. React `cache()` chỉ khử truy vấn trùng trong một server render, không lưu quyền giữa các request. Khi thêm trang/Server Action/API có dữ liệu riêng tư, phải xác thực ở nơi đọc/ghi dữ liệu; middleware hoặc layout riêng lẻ không thay thế bước này. API nghiệp vụ dùng guard với `{ api: true }` và xử lý ApiError thành JSON.

Đăng nhập/đăng ký xong chuyển đến `/learn` (STUDENT) hoặc `/admin` (ADMIN); `next` chỉ chấp nhận đường dẫn nội bộ thuộc `/learn` hoặc `/admin` để tránh open redirect. `/learn` cho phép mọi user ACTIVE, gồm ADMIN. `/403` là trang thông báo công khai sau redirect, không phải endpoint trả HTTP 403. Session đã tồn tại của user vừa bị BLOCKED vẫn có thể xuất hiện trong `get-session`; quyền truy cập dữ liệu được từ chối bởi kiểm tra DB của guard.

## 2. API nghiệp vụ đã triển khai

Các đường dẫn dưới đây thay thế thiết kế cũ `/api/student/*` và các route Admin có ID trên path. Mọi API xác thực session, đọc user hiện tại từ DB, trả JSON `{ error, message }` khi lỗi và `Cache-Control: no-store`. User phải ACTIVE; API học viên chấp nhận cả STUDENT và ADMIN. Admin dùng `requireAdmin({ api: true })`: chưa đăng nhập trả 401, sai quyền/BLOCKED trả 403. Mutation kiểm tra Origin/Sec-Fetch-Site để chặn yêu cầu từ website khác.

Phân trang GET danh sách: `page` mặc định 1, `limit` mặc định 20 (1–100), `search` tối đa 120 ký tự. Response có `total, page, limit`.

### 2.1 Bộ học liệu — `/api/study-sets`

- **GET** trả `{ sets, total, page, limit }`. Mỗi set có `id, creatorId, title, status, isOfficial, questionCount, createdAt` và object `author: { id, name, image, school, xp, level }`; gồm đề do user tạo và kho Official. Không trả rawText/hash của người khác.
- **POST** tạo từ văn bản: `{ title, description?, sourceText, durationDays?, duration?, difficulty? }`. Title 1–200 ký tự; description tùy chọn ≤500 ký tự; sourceText sau trim 30–15.000 ký tự; durationDays là 7, 30 hoặc 60 (mặc định 30); duration (thời gian làm bài mục tiêu: 15, 30, 45 hoặc 60 phút, tùy chọn); difficulty (`"basic"` | `"applied"` | `"comprehensive"`, tùy chọn — định hướng AI biên soạn mức độ câu hỏi mà vẫn tương thích ngược với payload cũ).
- **POST** nhân bản Official: `{ officialSetId, durationDays? }`. Tạo bộ đề cá nhân độc lập gồm node, câu hỏi và roadmap, không gọi AI.
- Response `{ setId, reused }`; HTTP 201 khi AI tạo mới, 200 khi tái sử dụng/cache/nhân bản. Bản sao có ID riêng; bản sao đã có của cùng user được tái sử dụng.
- Chuẩn hóa Unicode NFC, CRLF thành LF và trim trước SHA-256. `sourceHash` nhận diện nội dung; `contentHash` là khóa unique của bản gốc hoặc hash khóa nhân bản theo user/source. Cùng văn bản không gọi AI lại, kể cả đã có bản sao từ Official. Khi tái sử dụng, giữ title và roadmap đang có.
- Tạo mới qua PENDING → READY hoặc FAILED. Cạnh tranh cùng hash chỉ có một request gọi AI. PENDING trả 409 `GENERATION_IN_PROGRESS`; creator có thể thử lại FAILED hoặc PENDING quá 5 phút. Lưu node, câu hỏi, roadmap và READY trong cùng HTTP batch transaction.
- AI dùng key ngẫu nhiên trong `GROQ_API_KEYS` (cách nhau bởi dấu phẩy) cho mỗi lần gọi. Base URL: `AI_GATEWAY_BASE_URL || https://api.groq.com/openai/v1`. Thử `openai/gpt-oss-120b`, lỗi thì thử `qwen/qwen3.8-27b` với key được chọn lại. Zod kiểm tra cấu trúc và tổng 10–50 câu hỏi, mỗi câu đúng 4 lựa chọn. Mỗi model có timeout 45 giây, không retry ngầm.
- Thiếu key trả 503 `AI_NOT_CONFIGURED`; cả hai model lỗi/output không hợp lệ trả 502 `AI_UNAVAILABLE`. Không trả lỗi provider, key hoặc raw source trong response lỗi.

### 2.2 Bắt đầu quiz — `GET /api/quiz/[setId]`

Query `mode=daily|arena` (mặc định daily). Chỉ truy cập đề cá nhân hoặc Official đang READY; đề riêng người khác trả 404.

```json
{
  "setId": "uuid",
  "title": "Sinh học Tế bào",
  "isOfficial": false,
  "author": { "id": "uuid", "name": "Minh Anh", "image": null, "school": "THPT Chuyên", "xp": 350, "level": 3 },
  "mode": "arena",
  "startedAt": "2026-11-17T00:00:00.000Z",
  "expiresAt": "2026-11-17T00:01:05.000Z",
  "quizSessionToken": "base64url-payload.base64url-hmac",
  "questions": [{ "id": "uuid", "nodeId": "uuid", "questionText": "...", "options": ["A", "B", "C", "D"] }]
}
```

Không trả correctAnswer/explanation. Daily chọn tối đa 20 câu, ưu tiên node có masteryScore thấp; hạn phiên 30 phút. Arena xáo thứ tự, tối đa 50 câu, thời gian làm 60 giây + 5 giây nộp bài. Server lưu snapshot câu hỏi/đáp án để sửa học liệu trong Admin không đổi đáp án của phiên đang làm.

Token HMAC SHA-256 từ BETTER_AUTH_SECRET ký `version, sessionId, userId, setId, mode, startedAt, expiresAt`. Token phải khớp phiên đã lưu; không chứa đáp án. Phiên dùng một lần, độc lập với session đăng nhập Better-Auth.

### 2.3 Nộp bài — `POST /api/attempts/submit`

```json
{
  "quizSessionToken": "...",
  "answers": [{ "questionId": "uuid", "selectedIndex": 0, "responseTimeMs": 3200 }]
}
```

- 1–50 câu trả lời, selectedIndex 0–3, responseTimeMs hữu hạn trong 50–1.800.000 ms. Không nhận userId/XP/điểm từ client.
- Daily trả lời đủ số câu được cấp; arena cho nộp prefix các câu đã trả lời. Giữ nguyên thứ tự đã cấp, không trùng câu/không chèn câu khác.
- Xác minh HMAC, user/set/mode/thời gian và session DB. Tổng thời gian khai báo ≤ thời gian server đã trôi qua + 1 giây tolerance; arena còn yêu cầu tổng thời gian ≤60 giây và nộp trong 65 giây.
- Token sai/hết hạn trả 403 INVALID_QUIZ_SESSION; thời gian bất thường trả 403 INVALID_TIMING; sai danh sách câu trả 400 INVALID_ANSWERS; nộp lại trả 409 ALREADY_SUBMITTED.
- Server chấm theo snapshot, lưu attempt_logs, cộng điểm node và trung bình thời gian có trọng số, cộng XP, tính level/streak và đánh dấu phiên đã nộp trong một transaction HTTP. Compare-and-swap user.dataVersion và marker ngẫu nhiên ngăn lost update giữa các phiên; tối đa ba lần thử, còn tranh chấp trả 409 CONCURRENT_UPDATE (có thể gửi lại token nếu chưa nộp).
- Response `{ valid: true, results, score, maxCombo, xpEarned, xp, level, streakCount, streakFreezeCount, lastActiveDate }`. Mỗi result có `questionId, nodeId, isCorrect, correctIndex, explanation, responseTimeMs, comboMultiplier, rating, reflexScore, masteryDelta, xpEarned`.

Thời gian từng câu vẫn do client cung cấp; token chứng thực chủ phiên và tổng khung thời gian, không chứng minh thời gian riêng từng câu.

### 2.4 Điểm, XP, streak và lịch ôn tập

| Kết quả | Điều kiện | Điểm node |
|---|---|---|
| MASTERED | Đúng, ≤8 giây | +2.0 |
| GOOD | Đúng, >8 đến 12 giây | +1.0 |
| SLOW_REFLEX | Đúng, >12 giây | +0.2 |
| GUESSED | Sai, <2.5 giây | -1.5 |
| WEAK | Sai, ≥2.5 giây | -1.0 |

Arena: chuỗi đúng 1–2 → x1, 3–4 → x2, 5–9 → x3, từ 10 → x5; sai reset chuỗi và dùng x1. reflexScore = điểm node × combo. Daily luôn x1. masteryScore tích lũy điểm node gốc, không nhân combo, có thể âm và không còn là thang 0–1. Đúng nhận 10 XP × combo; sai nhận 0, không trừ XP.

Level theo XP: Lv1=0, Lv2=100, Lv3=300, Lv4=600, Lv5=1000; mỗi 500 XP tiếp theo thêm một level.

Ngày streak theo Asia/Ho_Chi_Minh. Mỗi ngày nộp thành công chỉ tăng một lần. Mỗi ngày bỏ lỡ tiêu một khiên; đủ khiên thì tiếp tục streak, không đủ thì reset về 1 khi học lại và tiêu số khiên còn lại. User mới có 1 khiên; chưa tự cấp khiên hằng tuần.

Roadmap tính từ ngày tạo (D=ngày 0), lưu ngày YYYY-MM-DD:

- 7 ngày: D+0,1,3,6.
- 30 ngày: D+0,1,3,7,14,21,29.
- 60 ngày: D+0,1,3,7,14,21,30,45,59.

### 2.5 Analytics — `GET /api/analytics/[setId]`

Trả `{ setId, title, groups: { MASTERED, DEVELOPING, WEAK }, nodes }`. Node có metadata và `masteryScore, attemptsCount, avgResponseTime` (giây), `group`. Bao gồm node chưa làm với điểm/lượt/thời gian 0.

- MASTERED: đã làm ≥1, điểm ≥6 và thời gian trung bình ≤12 giây.
- DEVELOPING: điểm >0 nhưng chưa đủ MASTERED.
- WEAK: còn lại, gồm chưa luyện tập.

### 2.6 Leaderboard — `GET /api/arena/leaderboard`

Trả `{ weekStart, leaderboard }`, tối đa 20 STUDENT/ACTIVE. Tổng reflexScore của attempt_logs mode arena từ 00:00 thứ Hai tuần hiện tại theo giờ Việt Nam; daily không tính. Mỗi hàng có `rank, userId, name, image, school, level, score, attempts`. Đồng điểm sắp theo userId. Không lộ email.

### 2.7 Báo lỗi — `POST /api/reports`

Body `{ questionId, reason }`; reason sau trim 5–2000 ký tự. Server lấy nodeId/setId từ câu hỏi và kiểm tra quyền bộ đề, không tin nodeId từ client. Response 201 `{ reportId }`, status mặc định OPEN.

### 2.8 Hồ sơ học viên — `/api/user/profile`

- **GET**: xác thực `requireUser({ api: true })`, gọi `getStudentProfileWithStats(userId)` trả về `UserProfile` gồm thông tin tài khoản (`id, name, email, image, coverImage, bio, school, major, studyGoal, targetScore, role, status, xp, level, streakCount, streakFreezeCount, lastActiveDate, createdAt, updatedAt`) và `stats: { xp, level, streakCount, streakFreezeCount, studySetsCount, totalAttempts, completedQuizzes, averageScore, accuracyRate, avgReflexScore }`.
- **PATCH**: xác thực `requireUser({ api: true })`, validate Zod strict các trường tùy chọn `{ name, image, coverImage, bio, school, major, studyGoal, targetScore }` (không cho sửa `role`, `status`, `xp`, `level`); chuỗi rỗng trên các trường nullable được chuẩn hóa về `null`, đường dẫn ảnh chỉ chấp nhận `http(s)://` hoặc `/uploads/...` không chứa `..`. Trả về `UserProfile` đã cập nhật.

### 2.9 Tải lên tệp ảnh — `POST /api/upload`

- Xác thực `requireUser({ api: true })`; nhận `multipart/form-data` gồm `file` (`image/jpeg`, `image/png`, `image/webp`, dung lượng `> 0` và `≤ 5MB`, kiểm tra thêm chữ ký byte đầu của tệp) và `type` (`avatar` | `cover` | `logo`; riêng `logo` yêu cầu `role === "ADMIN"`, ngược lại trả 403).
- Hỗ trợ lưu trữ linh hoạt theo biến môi trường: Vercel Blob (`BLOB_READ_WRITE_TOKEN`), kho S3/R2 tương thích (`S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_BASE_URL`), hoặc fallback lưu cục bộ vào `public/uploads/<type>/<uuid>.<ext>`.
- Response 200 `{ url }`.

## 3. Admin API và Dashboard

Mọi handler dưới đây gọi requireAdmin ở đầu và validate Zod. Sửa câu hỏi không đổi snapshot quiz đã phát hành. Dashboard /admin có bốn thẻ (học viên, bộ đề, câu hỏi, báo lỗi OPEN) và ba tab với tìm kiếm, lọc, phân trang, trạng thái tải/lỗi và thao tác thật qua API. Server layout `src/app/(admin)/admin/layout.tsx` kiểm tra quyền; user ACTIVE không phải ADMIN chuyển /learn.

### 3.1 `/api/admin/users`

- **GET** query page/limit/search, status=ACTIVE|BLOCKED tùy chọn. Chỉ liệt kê STUDENT, tìm tên/email. Trả `{ users, total, page, limit, summary }`; user có id/name/email/status/role/xp/level/createdAt, không trả password/token. Summary có `students, studySets, questions, openReports`.
- **PATCH** body `{ userId, status: "ACTIVE" | "BLOCKED" }`; trả `{ user: { id, status } }`. Chỉ sửa STUDENT, không khóa Admin/tự khóa tài khoản Admin. User bị khóa bị guard từ chối ngay request tiếp theo dù cookie cũ còn tồn tại.

### 3.2 `/api/admin/study-sets`

- **GET** query page/limit/search, official=true|false tùy chọn. Trả `{ sets, total, page, limit, detail }`. Set có id/title/creatorName/isOfficial/status/createdAt/questionCount. Có query `setId` thì detail có id/title/status/isOfficial/questions với nội dung/đáp án/giải thích/topicName/isVerified cho trình biên tập.
- **PATCH** Official: `{ action: "official", setId, isOfficial }`; chỉ cho bộ READY. Trả `{ set }`.
- **PATCH** câu hỏi: `{ action: "question", questionId, questionText, options, correctAnswer, explanation }`; đúng 4 options không trống, correctAnswer 0–3; explanation có thể null. Lưu và đánh dấu isVerified=true. Trả `{ question }`.
- **DELETE** body `{ setId }`; trả `{ deleted: setId }`. Chặn PENDING (409). Xóa cascade node, câu hỏi, roadmap, progress, logs, phiên quiz, reports thuộc bộ đề. Bản sao cá nhân độc lập không bị xóa. XP/streak đã cộng không bị thu hồi khi xóa học liệu.

### 3.3 `/api/admin/reports`

- **GET** query page/limit/search, status=OPEN|RESOLVED|DISMISSED tùy chọn. Tìm lý do/email. Trả `{ reports, total, page, limit }`; report có id/reason/status/createdAt/userName/userEmail/questionId/questionText/setId/setTitle/topicName.
- **PATCH** body `{ reportId, status: "RESOLVED" }`; trả `{ report: { id, status } }`. Có thể mở bộ đề và chỉnh câu hỏi từ tab báo lỗi trước khi đánh dấu giải quyết.

### 3.4 Cấu hình thương hiệu — `/api/admin/settings`

- **GET**: endpoint công khai (không yêu cầu đăng nhập), trả `{ id, siteName, logoUrl, faviconUrl, tagline, updatedAt, updatedBy }`. Nếu bảng `site_settings` chưa có bản ghi, tự trả về mặc định (`siteName: "Reflex Academy"`, `tagline: "Học vững, phản xạ nhanh"`, `logoUrl: null`, `faviconUrl: null`).
- **PATCH**: bảo vệ bằng `requireAdmin({ api: true })`, validate Zod strict `{ siteName?, logoUrl?, faviconUrl?, tagline? }`, upsert bản ghi `id = "default"` kèm `updatedBy = admin.id` và trả về cấu hình mới.

## 4. Lỗi và kiểm thử

```json
{ "error": "ERROR_CODE", "message": "Mô tả an toàn cho người dùng" }
```

400 validation, 401 chưa đăng nhập, 403 sai quyền/khóa/gian lận, 404 không tồn tại hoặc không được thấy, 409 xung đột/đã nộp, 413 body quá dài, 502 AI lỗi, 503 AI chưa cấu hình, 500 lỗi nội bộ. Better-Auth vẫn dùng format riêng `{ code, message }` ở mục 1.

Kiểm thử: `npm run build`, `npm run test:auth`, `npm run test:business`. Business test tạo ba tài khoản email ngẫu nhiên, cấu hình admin/secret riêng và AI stub cục bộ để xác minh fallback, không gọi Groq thật. Dữ liệu test tự dọn bằng FK cascade; không sửa tài khoản có sẵn. Bao gồm chữ ký/thời gian, IDOR, replay đồng thời, hai phiên khác nhau đồng thời, XP/streak/analytics/leaderboard và mọi thao tác Admin.

GET /api/study-sets hỗ trợ `officialOnly=true` để lọc bộ Official trước khi phân trang. Trường `total` đếm toàn bộ kết quả sau lọc.
`GET /api/auth/providers` is public and returns `{ googleEnabled: boolean }` without credentials.
`GET /api/user/profile` includes `activity: {date, attempts, correct, xp}[]` by Vietnam calendar day. `GET /api/analytics/[setId]` includes `growth: {date, attempts, xp, accuracy}[]` cumulative for the authenticated learner and accessible set.
Analytics nodes include branch (FOUNDATION, CORE, ADVANCED) and masteryPercent (0–100). `masteryScore` is clamped to a non-negative value in the response; the saved signed score continues to drive the existing mastery-group classification. StudentLayout may use the signed cookie cache for layout presentation; protected data and admin guards bypass the cookie cache.
