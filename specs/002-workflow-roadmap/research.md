# Research

| Quyết định | Lý do | Phương án bị loại |
|---|---|---|
| Máy ảo hỏi GitHub mỗi phút | Đúng cả khi người tự merge hoặc đóng PR; không cần tên miền | Webhook: cần địa chỉ công khai cố định. Hermes tự báo: phụ thuộc AI, không biết lúc merge |
| Lưu sự kiện, suy ra trạng thái phase | Đọc lại không đổi kết quả; góp ý cũ không cần chuyển dữ liệu | Lưu trạng thái từng phase: phải backfill và dễ lệch |
| Chỉ tính PR có nhánh nằm trong chính repo | Repo public, người lạ mở được PR từ fork với nhánh `fix/FB-<số>` | Chỉ so tên nhánh |
| Script đồng bộ bằng Python, chỉ dùng thư viện chuẩn | Máy ảo có sẵn Python, không có Node hay `jq`; cần đọc và tạo JSON | Bash và `sed`: không an toàn với JSON và file PEM nhiều dòng |
| Script chạy bằng root, đẩy config vào app | `/etc/alpham-vm` chỉ root đọc được; app không cần thêm quyền | Mount thư mục key vào container |
| Config chỉ trong RAM | Lộ database hoặc bản sao database không lộ key | Lưu SQLite: cần mã hoá, để dành cho 003 |
| Dùng `INTERNAL_DEPLOYER_TOKEN` cho snapshot | Cùng nằm phía root; Hermes không có token này nên không giả được mốc | Thêm token thứ ba |
| `fb start` báo lỗi thì vẫn sửa tiếp | Theo dõi hỏng không được chặn việc sửa | Dừng khi không báo được |
| Trạng thái build lấy từ lần Release mới nhất tạo sau lúc merge | Lần Release lỗi trước đó không bị tính nhầm; Release sau chứa mọi commit trước | Lấy lần Release mới nhất bất kể thời điểm |
| Tin Slack gửi khi trạng thái đổi | Đọc lại cùng trạng thái không gửi trùng; CI đỏ lại sau lần sửa mới vẫn được báo | Mỗi loại tin chỉ một lần mãi mãi |
| `ADMIN_EMAILS` trong `env/app.env` | Không đưa email vào repo public | Ghi trong code; cột vai trò trong database |
| Web hỏi lại mỗi 30 giây | Đủ cho mục tiêu 2 phút | SSE, WebSocket |
