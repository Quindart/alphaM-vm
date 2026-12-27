# Tool: triển khai, Hermes, script vận hành, CI

Đọc trước khi sửa `deploy/`, `hermes/`, `scripts/`, `vm.sh`, `env/check.sh` hoặc `.github/workflows/`.

## Mỗi phần làm gì

| Phần | Chạy ở đâu | Việc |
|---|---|---|
| `vm.sh` | Máy Mac | Lệnh vận hành cho người dùng. Chỉ gọi lệnh khác, không chứa logic triển khai |
| `deploy/vm-up.sh` | Máy Mac | Dựng máy ảo, đưa `env/`, `deploy/`, `hermes/` vào. Chạy lại được nhiều lần |
| `deploy/deploy.sh` | Máy ảo, root, mỗi phút | Kéo image, thử, quay lại bản cũ nếu hỏng |
| `deploy/workflow_sync/` | Máy ảo, root, mỗi phút | Đọc GitHub, ghi cấu hình workflow vào Hermes, báo trạng thái về app |
| `deploy/github-app-token.sh` | Máy ảo, root, mỗi 30 phút | Làm mới token GitHub cho Hermes |
| `hermes/setup.sh` | Máy ảo, root | Cài Hermes và sandbox |
| `hermes/fb`, `hermes/gh-wrapper` | Trong sandbox | Thao tác cố định mà agent được dùng |
| `scripts/` | Máy Mac hoặc CI | Cài đặt, kiểm tra, tiện ích |

`deploy/workflow_sync/` chia theo việc: `github.py` đọc PR và CI, `settings.py` đọc config để hiển thị, `hermes.py` ghi profile, `common.py` dùng chung, `__main__.py` nối lại.

## Rule

- **Áp dụng:** merge chỉ cập nhật app. Đổi `deploy/`, `hermes/` hoặc `env/` thì phải chạy `./vm.sh apply` khi Hermes đang rảnh.
- **Thứ tự:** app được deploy trước khi `apply` chạy. App mới phải chạy được với `deploy/` cũ, và ngược lại.
- **Một nguồn cho mỗi giá trị:** đọc từ `env/`, không chép vào script. Tên file `env` khai báo một lần trong `ENV_FILES` của `vm-up.sh`.
- **Key:** truyền qua stdin hoặc file quyền 600, không để trong tham số lệnh, không in ra log. Hermes không được đọc `/etc/alpham-vm`.
- **Mạng:** mọi lệnh gọi mạng trong dịch vụ phải có giới hạn thời gian. Hai dịch vụ chạy theo timer không chờ nhau.
- **File từ Internet:** ghim phiên bản hoặc commit và kiểm tra SHA-256.
- **Ngôn ngữ:** Bash cho chuỗi lệnh ngắn; Python thư viện chuẩn khi phải xử lý JSON. Máy ảo không có Node hay `jq`.

## Kiểm tra

- `npm run lint:tools`: `shellcheck` và `pyflakes`. CI chạy lệnh này trong job `test`. Không gộp vào `npm run lint`, vì sandbox của Hermes không có `shellcheck`.
- Test nằm ở `alpham-api-v1/test/` (`deploy`, `workflow-sync`, `fb`), chạy script thật với lệnh hoặc server giả. Đổi hành vi script thì sửa test trước.
