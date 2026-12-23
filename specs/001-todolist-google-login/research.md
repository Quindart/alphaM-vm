# Research

| Quyết định | Lý do | Phương án bị loại |
|---|---|---|
| Một image cho cả API và web | Deployer chỉ cần đổi và quay lại một image | Hai image: hai bản có thể lệch nhau khi rollback |
| SQLite có sẵn trong Node.js | Giữ luồng vm-slack, không thêm dịch vụ | PostgreSQL và Redis như threadly, alphaM: tốn RAM máy ảo, chưa cần |
| Session lưu trong SQLite, chỉ lưu hash của mã | Lộ database không lộ cookie dùng được | Redis; JWT không huỷ được ngay |
| Xác minh ID token bằng `jose` với khoá công khai của Google | Tương đương `go-oidc` trong alphaM | Tự viết phần kiểm tra chữ ký |
| Lỗi callback chuyển về `/?login_error=<mã>` | Callback là điều hướng của trình duyệt, trả JSON thì người dùng thấy trang lỗi thô | JSON problem như alphaM |
| Bỏ `redirect_to` | App chỉ có một màn hình sau đăng nhập | Giữ như alphaM |
| Giới hạn góp ý theo tài khoản thay vì IP | Sau nginx mọi request có cùng IP | Tin header `X-Forwarded-For` |
| Bỏ ô email trong góp ý | Góp ý đã gắn với tài khoản | Giữ ô nhập tay |
| Mở máy ảo qua cổng chuyển tiếp ở `localhost:5173` | Google chỉ nhận `localhost` hoặc tên miền HTTPS; dùng chung một redirect URL với máy dev | IP máy ảo: Google từ chối; Quick Tunnel: link đổi liên tục |
| PR gốc là `main` | Deploy chạy từ `main` | `develop` như threadly |
| PR `fix/FB-*` không cần spec | Góp ý đã có mã theo dõi và người duyệt | Bắt Hermes chạy spec-kit |
