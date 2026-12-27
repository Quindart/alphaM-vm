# Research

| Quyết định | Lý do | Phương án bị loại |
|---|---|---|
| Một gateway Hermes phục vụ nhiều profile | Đã thử ngày 2026-12-27 với Hermes 1.0.8, token giả: thêm, đổi key, gỡ profile đều được nhận trong khoảng 30 giây, không khởi động lại | Mỗi workflow một tiến trình: thêm khoảng 620 MB mỗi bên, và Hermes đang bỏ hỗ trợ |
| `workflow-sync` kéo cấu hình từ app | App không cần quyền trên máy ảo; dùng lại dịch vụ và token sẵn có | App tự ghi vào thư mục Hermes |
| Cả cấu hình là một khối AES-256-GCM, gắn với id workflow | Mọi giá trị đều được bảo vệ; chuyển khối sang workflow khác thì giải mã thất bại | Mã hoá từng cột: nhiều cột, dễ sót |
| Khoá `WORKFLOW_ENCRYPTION_KEY` do `vm-up.sh` sinh vào `env/app.env` | Người dùng không phải tự tạo; khoá không nằm cạnh dữ liệu | Khoá trong database |
| Revision là hash của cấu hình sau khi kế thừa | Đổi workflow mặc định tự làm workflow kế thừa áp dụng lại | Số phiên bản tăng tay |
| Chưa có khoá thì dùng cấu hình từ `env/` như trước | App deploy trước `./vm.sh apply`; luồng hiện tại không được gián đoạn | Dừng app khi thiếu khoá |
| Provider, model, key AI là một nhóm: điền đủ hoặc để trống cả ba | Tránh ghép key của nhà cung cấp này với model của bên khác | Kế thừa từng ô |
| Kiểm tra Hermes trong channel bằng `conversations.history` | Chạy với channel public lẫn private bằng quyền sẵn có trong manifest | `conversations.info`: private cần thêm quyền |
| Tin chào gửi sau cùng, khi mọi kiểm tra khác đã đạt | Nhập sai nhiều lần không làm channel đầy tin | Gửi ngay |
| Tắt bằng file `gateway.parked` | Cách Hermes hỗ trợ sẵn, giữ lịch sử phiên | Xoá profile |
| Trạng thái kết nối: `gateway_state.json` cho mặc định, `gateway.log` cho profile khác | Hermes 1.0.8 không ghi trạng thái Slack của profile phụ ra file trạng thái | Chỉ coi như xong khi ghi file |
| `max_concurrent_sessions: 1` | Một sandbox được dùng tới 2 GB, máy ảo có 3,8 GB | Xếp hàng: Hermes không có sẵn |
