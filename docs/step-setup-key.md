# Các bước lấy key cho workflow feedback → deploy

Key được điền vào các file trong thư mục `env/`. Thư mục này có sẵn tên biến, manifest cho hai Slack app và script `check.sh`.

> **Không dán key vào chat, email, issue hay commit.** Chỉ dán thẳng vào file `.env`. Key nào lỡ lộ thì thu hồi và tạo lại (xem mục 8).

## 0. Đã có sẵn và còn thiếu

Copy từ vm-slack: key LLM, `SLACK_ALLOWED_USERS`, GitHub App (ID, installation ID, private key). Copy từ alphaM: Google client ID và secret. Token nội bộ đã sinh mới.

Bạn còn phải làm:

1. Google: mục 0.1.
2. Kênh Slack và hai Slack app mới: mục 2, 3, 4. **Không dùng lại token của vm-slack**: hai Hermes chung `SLACK_APP_TOKEN` thì Slack chia lệnh ngẫu nhiên cho một trong hai.
3. Tạo repo GitHub (mục 5) và cho GitHub App có sẵn truy cập repo đó (mục 6, bước 6). Bỏ qua các bước tạo App khác ở mục 6.

### 0.1. Google

Mở https://console.cloud.google.com/apis/credentials → chọn OAuth client của alphaM → **Authorized redirect URIs** → thêm:

```
http://localhost:5173/api/v1/auth/google/callback
```

Không xoá URI cũ, alphaM đang dùng.

### 0.2. Khi có tên miền

1. Cloudflare Zero Trust → **Networks → Tunnels** → tạo tunnel, trỏ tên miền tới service `http://nginx:80`. Dán token vào `env/tunnel.env`: `TUNNEL_TOKEN`.
2. `env/google.env`: đổi `PUBLIC_BASE_URL` thành `https://<tên miền>`.
3. Google Console: thêm `https://<tên miền>/api/v1/auth/google/callback`.
4. Chạy `./vm.sh apply`.

Sau khi đổi, `./vm.sh localhost` không đăng nhập được nữa vì app chỉ nhận request ghi từ `PUBLIC_BASE_URL`.

## 1. Tổng quan

Các key Slack, Hermes và LLM dưới đây chỉ được đọc ở lần chạy đầu để tạo workflow mặc định. Sau đó sửa trên web, xem [slack-workflow.md](slack-workflow.md#nhiều-workflow).

| File | Biến cần điền | Lấy ở bước |
|---|---|---|
| `app.env` | `SLACK_FEEDBACK_CHANNEL_ID` | 2 |
| `app.env` | `SLACK_FEEDBACK_BOT_TOKEN` | 3 |
| `app.env` | `ADMIN_EMAILS`: email Google của admin, cách nhau bằng dấu phẩy. Admin đọc được mọi key trên web, nên bật xác minh hai bước cho các tài khoản này | |
| `hermes.env` | `SLACK_ALLOWED_CHANNELS`, `SLACK_ALLOWED_USERS` | 2 |
| `hermes.env` | `SLACK_BOT_TOKEN`, `SLACK_APP_TOKEN` | 4 |
| `hermes.env` | Một trong `ANTHROPIC_API_KEY`, `OPENROUTER_API_KEY`, `OPENAI_API_KEY` | 7 |
| `github-app.env` | `GITHUB_REPO` | 5 |
| `github-app.env` | `GITHUB_APP_ID`, `GITHUB_APP_INSTALLATION_ID` | 6 |
| `github-app.pem` | Private key của GitHub App | 6 |
| `deployer.env` | `APP_IMAGE` | 5 |

Không cần sửa:

- `INTERNAL_HERMES_TOKEN`, `INTERNAL_DEPLOYER_TOKEN`, `FEEDBACK_API_TOKEN`: đã sinh ngẫu nhiên. `INTERNAL_HERMES_TOKEN` phải trùng `FEEDBACK_API_TOKEN`; `INTERNAL_DEPLOYER_TOKEN` phải trùng nhau ở `app.env` và `deployer.env`.
- `FEEDBACK_API_URL`: để trống tới khi có máy ảo.

## 2. Kênh Slack

1. Tạo kênh `#alpham-feedback`.
2. Bấm tên kênh, kéo xuống cuối tab **About**, copy **Channel ID** (`C...`). Điền cùng một ID vào:
   - `app.env`: `SLACK_FEEDBACK_CHANNEL_ID`
   - `hermes.env`: `SLACK_ALLOWED_CHANNELS`
3. Ảnh đại diện → **Profile** → **⋮** → **Copy member ID** (`U...`). Điền vào `hermes.env`: `SLACK_ALLOWED_USERS`. Nhiều người thì cách nhau bằng dấu phẩy.

## 3. Slack app "AlphaM Feedback Bot"

App này chỉ đăng feedback vào kênh, không cần Socket Mode.

1. Copy manifest:
   ```bash
   pbcopy < env/slack-feedback-bot.manifest.json
   ```
2. Mở https://api.slack.com/apps → **Create New App** → **From a manifest** → chọn workspace.
3. Mở tab **JSON**, xoá hết nội dung mẫu, dán vào → **Next** → **Create**.
4. **Install to Workspace** → **Allow**.
5. **OAuth & Permissions** → copy token `xoxb-...` vào `app.env`: `SLACK_FEEDBACK_BOT_TOKEN`.
6. Trong `#alpham-feedback`, gõ `/invite @AlphaM Feedback Bot`.

## 4. Slack app "AlphaM Hermes"

App này nhận lệnh `@AlphaM Hermes fix FB-12`. Phải tạo mới, không có sẵn trong Slack Marketplace. Bot chưa trả lời cho tới khi Hermes Agent được cài trong máy ảo.

1. Copy manifest:
   ```bash
   pbcopy < env/slack-hermes.manifest.json
   ```
2. Tạo app như bước 3 (mục 2 và 3).
3. **Basic Information** → **App-Level Tokens** → **Generate Token and Scopes**. Đặt tên `socket`, thêm scope `connections:write` → **Generate**. Copy token `xapp-...` vào `hermes.env`: `SLACK_APP_TOKEN`.
4. **Install App** → **Install to Workspace** → **Allow**. Copy token `xoxb-...` vào `hermes.env`: `SLACK_BOT_TOKEN`.
5. Trong `#alpham-feedback`, gõ `/invite @AlphaM Hermes`.

## 5. Repo GitHub

1. Vào https://github.com/new, tạo repo `alphaM-vm`, chọn **Public**, không thêm README.
2. Điền, thay `<owner>` bằng username GitHub:
   - `github-app.env`: `GITHUB_REPO=<owner>/alphaM-vm`
   - `deployer.env`: `APP_IMAGE=ghcr.io/<owner>/alpham-vm:main` (viết thường toàn bộ)

Repo cần public vì GitHub Free chỉ bảo vệ nhánh `main` cho repo public.

## 6. GitHub App

Hermes dùng App này để push code và mở PR. App không tự approve được PR của mình, nên khi `main` bắt buộc 1 approval thì Hermes không thể tự merge.

1. Vào https://github.com/settings/apps/new. Đặt tên chưa ai dùng, ví dụ `hermes-<owner>`. Homepage URL điền link repo. **Bỏ tick Webhook → Active**.
2. **Repository permissions:**
   - Contents, Pull requests: **Read and write**
   - Checks, Actions: **Read-only**
   - Không cấp Workflows hay Administration
3. Chọn **Only on this account** → **Create GitHub App**.
4. Copy **App ID** (không phải Client ID) vào `github-app.env`: `GITHUB_APP_ID`.
5. **Private keys** → **Generate a private key**. Đổi tên file tải về thành `github-app.pem`, chuyển vào `env/`, rồi giới hạn quyền đọc:
   ```bash
   chmod 600 env/github-app.pem
   ```
6. **Install App** → **Only select repositories** → chọn `alphaM-vm`.
7. URL sau khi cài có dạng `.../installations/12345678`. Copy số cuối vào `github-app.env`: `GITHUB_APP_INSTALLATION_ID`.

## 7. Key LLM

Chọn **một** nhà cung cấp, điền vào `hermes.env`. Tài khoản cần có credit và nên đặt giới hạn chi tiêu.

- Anthropic: https://platform.claude.com → `ANTHROPIC_API_KEY`
- OpenRouter: https://openrouter.ai/keys → `OPENROUTER_API_KEY`
- OpenAI: https://platform.openai.com/api-keys → `OPENAI_API_KEY`

## 8. Kiểm tra

```bash
env/check.sh
```

Đủ thì script in `Đủ key.` Script chỉ in tên biến, không in giá trị. Nó kiểm tra đã điền và đúng dạng, **không** thử key có hoạt động hay không.

### Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Slack báo `App level token missing` | App đang bật Socket Mode mà chưa có token `xapp-`. Với Hermes: làm bước 4.3 rồi lưu lại. Với Feedback Bot: manifest phải có `"socket_mode_enabled": false` |
| `TRÙNG Hai Slack app phải có bot token khác nhau` | Đang dán cùng một `xoxb-` vào hai file. Lấy token riêng từ từng app |
| `LỆCH ID kênh` | ID kênh ở `app.env` và `hermes.env` phải giống nhau |
| `CẦN ĐÚNG 1 key LLM` | Chỉ điền một trong ba key, hai key kia để trống |
| `@AlphaM Hermes` không trả lời | Bình thường khi chưa cài Hermes Agent trong máy ảo |

### Khi một key bị lộ

- **Slack `xoxb-`:** app → **OAuth & Permissions** → **Revoke All OAuth Tokens** → cài lại app → dán token mới → mời lại bot vào kênh nếu cần.
- **Slack `xapp-`:** app → **Basic Information** → **App-Level Tokens** → thu hồi token cũ, tạo token mới.
- **GitHub private key:** trang cài đặt GitHub App → **Private keys** → tạo key mới, thay `github-app.pem`, xoá key cũ.
- **Key LLM:** xoá key ở trang quản trị của nhà cung cấp rồi tạo key mới.
- **Token nội bộ:** tạo lại bằng `openssl rand -hex 32`, cập nhật cả hai file dùng chung token đó.
