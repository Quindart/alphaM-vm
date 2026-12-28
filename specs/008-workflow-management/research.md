# Research: Quản lý danh sách workflow

| Quyết định | Lý do | Phương án bị loại |
|---|---|---|
| Thêm `feedbackCount` vào `Workflow` | Trang đã tải và làm mới danh sách này mỗi 30 giây, không cần thêm request | Endpoint thống kê riêng: thêm một lượt tải và một trạng thái lỗi |
| Đếm trong câu `SELECT` | Luôn đúng, không cần migration nên deployer quay về bản cũ vẫn an toàn | Lưu số đếm thành cột: phải giữ đồng bộ khi có góp ý mới |
| `null` với người không phải admin | Giống `status`. Số góp ý của người khác không thuộc quyền xem của họ (002 FR-009) | Trả số đếm riêng của người đó: không màn hình nào dùng |
| Hộp thoại mở từ nút biểu tượng | Giống cài đặt workflow và quản lý người dùng (007), app chưa có router | Trang riêng: phải thêm điều hướng cho một danh sách ngắn |
| Hộp thoại sửa thay chỗ danh sách rồi quay lại | Mỗi lúc chỉ có một hộp thoại | Hộp thoại chồng nhau, hoặc form mở trong dòng |
| Bật và tắt không hỏi lại | Giữ hành vi của nút đang có; bấm lại là khôi phục | Hỏi lại ở mỗi lần tắt |
