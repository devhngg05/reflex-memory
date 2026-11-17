# Reflex Academy – Product Requirements Document
> Version 0.1.0 · Khởi tạo 2026-11-17

## 1. Tầm nhìn

Reflex Academy là nền tảng luyện trắc nghiệm đo **tốc độ phản xạ**, tích hợp
gamification (Streak, XP, Linh vật tiến hóa) giúp học viên tự đánh giá và cải
thiện kiến thức chủ động.

## 2. Phân hệ

### 2.1 Phân hệ Admin

| Chức năng | Mô tả |
|---|---|
| Quản lý học viên | Xem danh sách, khoá/mở tài khoản (BLOCKED / ACTIVE) |
| Duyệt / sửa câu hỏi | Review câu hỏi AI-gen hoặc import, chỉnh sửa nội dung |
| Ghim bộ đề chuẩn Official | Đánh dấu `isOfficial = true` → miễn phí token cho học viên |
| Xử lý báo lỗi | Nhận `question_reports`, phản hồi & cập nhật câu hỏi |

### 2.2 Phân hệ Học viên

| Chức năng | Mô tả |
|---|---|
| Đăng nhập | Email / password qua Better-Auth |
| Nhận bộ đề chuẩn | Bộ Official không tốn token |
| Nạp văn bản tuỳ chỉnh | Tối đa **15 000 ký tự**, AI sinh câu hỏi |
| Luyện trắc nghiệm | Chế độ luyện tập, đo thời gian mỗi câu |
| Đấu trường 60s Combo | 60 giây, combo tăng điểm, chống gian lận thời gian bằng ký số server |
| Streak lửa & Khiên | Streak liên tục mỗi ngày, Freeze Shield bảo vệ streak |
| Linh vật tiến hóa | Tiến hoá theo Level (XP thresholds) |

## 3. Quy tắc nghiệp vụ chính

### 3.1 Đấu trường 60s – Chống gian lận thời gian

1. Client gọi `POST /api/student/arena/start` → server trả `{ quizSessionId, startedAt, signature }`.
2. `signature = HMAC-SHA256(secret, quizSessionId + "|" + startedAt)`.
3. Khi submit, server xác minh signature & kiểm tra `now - startedAt ≤ 65s` (tolerance 5s).
4. Nếu sai chữ ký hoặc quá thời gian → reject toàn bộ bài làm.

### 3.2 Streak & Freeze Shield

- Mỗi ngày hoàn thành ≥ 1 bài → `streakCount += 1`.
- Nếu bỏ 1 ngày và `streakFreezeCount > 0` → trừ 1 freeze, giữ streak.
- Nếu bỏ 1 ngày và hết freeze → reset streak về 0.

### 3.3 XP & Level

| Level | XP yêu cầu (tích luỹ) |
|-------|----------------------|
| 1 | 0 |
| 2 | 100 |
| 3 | 300 |
| 4 | 600 |
| 5 | 1 000 |
| 6+ | +500 mỗi level |

### 3.4 Linh vật tiến hóa

- Stage 1 (Lv 1-2): Trứng
- Stage 2 (Lv 3-4): Baby
- Stage 3 (Lv 5-7): Teen
- Stage 4 (Lv 8+): Adult

## 4. Giới hạn kỹ thuật

| Hạng mục | Giá trị |
|---|---|
| Nạp văn bản tuỳ chỉnh | ≤ 15 000 ký tự |
| Thời gian Đấu trường | 60s + 5s tolerance |
| Streak Freeze mặc định | 2 khiên / tuần |
| Số câu hỏi / bộ đề | 10 – 50 |
