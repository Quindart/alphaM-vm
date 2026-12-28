# Research: Quản lý người dùng

| Quyết định | Lý do | Phương án bị loại |
|---|---|---|
| Một cột `users.blocked_at`, trống là đang hoạt động | Một giá trị duy nhất, bản app liền trước bỏ qua cột này nên vẫn chạy được | Bảng riêng cho người bị khoá: thêm join mà không thêm thông tin |
| `findSession` bỏ qua người bị khoá, đồng thời xoá session khi khoá | Bản app cũ có thể cấp session cho người bị khoá nếu deployer quay lại; bản mới vẫn phải chặn. Xoá session để mở khoá không làm phiên cũ sống lại | Chỉ xoá session, hoặc chỉ lọc lúc đọc |
| `upsertUser` không cập nhật và không trả dòng nào khi người đó bị khoá | Kiểm tra và ghi trong một câu SQL, lần đăng nhập cuối không bị đổi | Đọc trước rồi ghi sau |
| `PATCH /api/v1/users/{id}` với `{blocked}` | Resource là danh từ, gọi lại cho cùng kết quả | `POST /users/{id}/block`: URL chứa động từ |
| Khoá admin trả 409 `ADMIN_PROTECTED` | Dữ liệu đúng dạng nhưng trái trạng thái hiện tại | 400 |
| Hộp thoại mở từ nút biểu tượng trên đầu trang | Giống cài đặt workflow, app chưa có router | Trang riêng: phải thêm điều hướng cho một danh sách ngắn |
