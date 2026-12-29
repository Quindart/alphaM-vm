# Research: Trang quản lý góp ý

- **Lưu việc đóng ở `feedback`, không thêm giá trị `status`.** `feedback_status_check` không đổi được nếu không tạo lại bảng, và bản app cũ không biết giá trị mới. `feedback_progress` không dùng được vì `saveProgress` ghi đè cả dòng.
- **Một trường `closeReason` thay cho `closed` cộng `reason`.** Không tạo được request đóng mà thiếu lý do hoặc mở lại kèm lý do.
- **Không cho đóng khi có PR đang mở hoặc đã merge.** Đóng góp ý không đóng PR trên GitHub, nên hai nơi sẽ nói khác nhau. Admin đóng PR trước.
- **`closable` do server tính.** Web không chép lại luật đóng.
- **`ManagedFeedback` chứa `FeedbackProgress`.** Trang chủ và trang quản lý dùng chung nhãn trạng thái; người gửi chỉ có ở lớp ngoài nên không lọt vào roadmap.
- **Lọc trên trình duyệt.** Vài trăm góp ý thì không cần thêm tham số API. Vượt mức đó thì chuyển sang lọc ở server.
- **Đã bỏ: xoá và chuyển workflow.** Xoá không khôi phục được. Chuyển workflow để lại thread Slack ở channel cũ.
