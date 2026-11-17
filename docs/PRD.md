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

1. Client gọi `GET /api/quiz/[setId]?mode=arena` → server trả câu hỏi và `quizSessionToken`.
2. Token HMAC SHA-256 ký sessionId/userId/setId/mode/startedAt/expiresAt; server lưu snapshot câu hỏi và đáp án.
3. `POST /api/attempts/submit` kiểm tra chữ ký, chủ phiên, thứ tự câu, tổng thời gian không vượt thời gian server + 1 giây; arena làm ≤60 giây, nộp ≤65 giây.
4. Token chỉ dùng một lần. Lưu XP/progress/logs/streak và trạng thái nộp trong một transaction HTTP, chống replay và lost update giữa các phiên đồng thời.
5. Thời gian riêng từng câu do client đo; cơ chế này xác minh khung thời gian phiên, không chứng minh độc lập tốc độ từng câu.

Điểm phản xạ: đúng ≤8 giây +2; đúng >8–12 giây +1; đúng >12 giây +0.2; sai <2.5 giây -1.5; sai còn lại -1. Combo arena: chuỗi đúng 1–2 x1, 3–4 x2, 5–9 x3, từ10 x5; sai reset. Đúng nhận10 XP × combo, sai0 XP. Điểm node tích lũy không nhân combo. Analytics ba nhóm: MASTERED (điểm≥6, đã làm và trung bình≤12giây), DEVELOPING (điểm>0 còn lại), WEAK (còn lại).

### 3.2 Streak & Freeze Shield

- Mỗi ngày hoàn thành ≥ 1 bài → `streakCount += 1`.
- Nếu bỏ 1 ngày và `streakFreezeCount > 0` → trừ 1 freeze, giữ streak.
- Nếu bỏ ngày và hết freeze → streak bắt đầu lại ở 1 khi quay lại học.
- Triển khai hiện tại: khi quay lại học, streak bắt đầu lại ở 1; mỗi ngày chỉ tăng một lần theo múi giờ Việt Nam. Nhiều ngày bỏ lỡ cần số khiên tương ứng, không đủ thì reset và tiêu số khiên còn lại. Không tự cấp khiên hằng tuần.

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
| Streak Freeze mặc định | 1 khiên khi tạo user; chưa có cấp tự động hằng tuần |
| Số câu hỏi / bộ đề | 10 – 50 |
