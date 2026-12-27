# AlphaM VM

[![CI](https://github.com/Quindart/alphaM-vm/actions/workflows/ci.yml/badge.svg)](https://github.com/Quindart/alphaM-vm/actions/workflows/ci.yml)
[![Release](https://github.com/Quindart/alphaM-vm/actions/workflows/release.yml/badge.svg?branch=main)](https://github.com/Quindart/alphaM-vm/actions/workflows/release.yml)

**Biến góp ý của người dùng thành bản sửa đã chạy.** Người dùng gửi góp ý trên web, AI sửa code và mở pull request, con người duyệt, máy ảo tự cập nhật app. Mọi bước hiện trên một sơ đồ.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/overview-dark.png">
  <img src="docs/images/overview.png" alt="Sơ đồ 7 bước của workflow, bên dưới là danh sách góp ý đang xử lý kèm trạng thái và nút hành động">
</picture>

## Tính năng

- **Theo dõi từng góp ý.** Bấm vào một góp ý để xem nó đã qua bước nào, lúc nào, và cần ai làm gì tiếp.
- **Sửa lỗi bằng AI, con người quyết định.** Hermes chỉ bắt đầu khi có người ra lệnh trong Slack và không tự merge được.
- **Tự deploy, tự quay lại.** Bản mới không khoẻ thì máy ảo chạy lại bản cũ và báo Slack.
- **Nhiều workflow.** Mỗi workflow có kênh Slack, Hermes, model và API key riêng, tạo và sửa ngay trên web.
- **Key được mã hoá.** Key của workflow lưu ở dạng mã hoá, khoá giải mã nằm ngoài database, chỉ admin xem được.
- **Sơ đồ tuỳ chỉnh.** Kéo thả và nối lại các bước theo cách nhìn của mình; luồng chạy thật không đổi.

| Đường đi của một góp ý | Chi tiết và cấu hình của một bước |
|---|---|
| ![Sơ đồ hiện thời điểm từng bước của góp ý FB-3, đang chờ người duyệt](docs/images/feedback-run.png) | ![Phần chi tiết của bước Hermes sửa, gồm mô tả và cấu hình](docs/images/step-details.png) |

## Cách hoạt động

```mermaid
flowchart LR
    U([Người dùng]) -- góp ý --> A[App]
    A -- tin mới --> S[Slack]
    O([Chủ dự án]) -- fix FB-12 --> S
    S --> H[Hermes]
    H -- pull request --> G[GitHub]
    G -- CI --> R{Người duyệt}
    R -- merge --> I[Build image]
    I --> D[Máy ảo cập nhật app]
    D -- kết quả --> S
```

App, Hermes và phần tự deploy cùng chạy trong một máy ảo trên máy Mac. Chi tiết từng tin nhắn và cách xử lý sự cố: [Slack hoạt động thế nào](docs/slack-workflow.md).

## Công nghệ

| Phần | Công nghệ |
|---|---|
| [Giao diện](alpham-web-v1/AGENTS.md) | React 19, Vite, Motion, Feature-Sliced Design |
| [API](alpham-api-v1/AGENTS.md) | Node.js 24, Express 5 (MVC), SQLite, OpenAPI |
| [Hạ tầng](docs/rules/tooling.md) | Multipass, Docker, systemd, GitHub Actions, GHCR, Cloudflare Tunnel |
| AI | [Hermes Agent](hermes/), chạy lệnh trong sandbox Docker riêng |

## Chạy trên máy dev

Cần Node.js 24. Slack và Google được giả lập, không cần key nào.

```sh
npm install
npm run fake      # terminal 1: Slack giả và Google giả
npm run dev       # terminal 2: API, cổng 3000
npm run dev:web   # terminal 3: giao diện
```

Mở http://localhost:5173 và chọn `an@example.com` để vào bằng quyền admin.

Muốn dùng Google thật thì thay `npm run dev` bằng `npm run dev:google`, sau khi [khai báo redirect URL](docs/step-setup-key.md).

| Lệnh | Việc |
|---|---|
| `npm run lint` | Kiểm tra kiểu và quy tắc kiến trúc |
| `npm test` | Chạy toàn bộ test |
| `npm run build` | Build giao diện |
| `npm run lint:tools` | Kiểm tra script shell và Python |
| `npm run api:gen` | Sinh lại kiểu từ `api.spec.yaml` |

## Triển khai lên máy ảo

Cần macOS và [Multipass](https://multipass.run).

1. Lấy key theo [hướng dẫn](docs/step-setup-key.md), điền vào `env/`, rồi kiểm tra bằng `env/check.sh`.
2. Dựng máy ảo:

   ```sh
   ./deploy/vm-up.sh
   ```

3. Mở app ở http://localhost:5173:

   ```sh
   ./vm.sh localhost
   ```

> [!IMPORTANT]
> Sao lưu `WORKFLOW_ENCRYPTION_KEY` trong `env/app.env`. Mất khoá này thì phải nhập lại key của mọi workflow.

Sau đó, merge vào `main` là app tự cập nhật. Chỉ khi đổi `deploy/`, `hermes/` hoặc `env/` mới cần chạy `./vm.sh apply`. Chạy `./vm.sh` để xem mọi lệnh vận hành.

`./vm.sh localhost` và `npm run dev:web` dùng chung cổng 5173, chỉ chạy một trong hai.

## Bảo mật

- Góp ý do người lạ viết nên Hermes coi đó là dữ liệu, không phải chỉ dẫn.
- Hermes chạy lệnh trong sandbox, không thấy email người gửi hay key Slack và AI. Quyền GitHub của nó hết hạn sau một giờ và chỉ dùng được cho repo này.
- API nội bộ bị chặn từ Internet.
- Admin đọc được mọi key trên web, nên hãy bật xác minh hai bước cho các tài khoản admin.

## Phát triển

Người và AI agent theo cùng một quy trình, ghi ở [`AGENTS.md`](AGENTS.md). Thay đổi hành vi hoặc API bắt đầu từ một spec trong [`specs/`](specs/); sửa lỗi nhỏ thì đi thẳng tới code và test. Mọi thay đổi vào `main` qua pull request.

| Tài liệu | Nội dung |
|---|---|
| [`docs/slack-workflow.md`](docs/slack-workflow.md) | Luồng Slack, nhiều workflow, xử lý sự cố |
| [`docs/step-setup-key.md`](docs/step-setup-key.md) | Lấy và kiểm tra key |
| [`docs/rules/tooling.md`](docs/rules/tooling.md) | Triển khai, Hermes, script, CI |
| [`memory/project-context.md`](memory/project-context.md) | Mục đích, đối tượng, phạm vi |
