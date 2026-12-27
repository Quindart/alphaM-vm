# AlphaM VM

Người dùng đăng nhập Google, gửi góp ý trên web và theo dõi góp ý qua 7 phase: tin hiện ở Slack, agent sửa code và mở PR, người duyệt merge, máy ảo tự deploy. Admin xem được config và API key của từng phase. Ngữ cảnh sản phẩm: [`memory/project-context.md`](memory/project-context.md).

- [`alpham-api-v1/`](alpham-api-v1/AGENTS.md) — API: Express (MVC), SQLite
- [`alpham-web-v1/`](alpham-web-v1/AGENTS.md) — giao diện: React (Feature-Sliced Design)
- [`docs/slack-workflow.md`](docs/slack-workflow.md) — luồng góp ý qua Slack
- [`docs/step-setup-key.md`](docs/step-setup-key.md) — lấy key

## Chạy trên máy dev

Cần Node.js 24. Chạy `npm install`, rồi mỗi lệnh ở một terminal, sau đó mở http://localhost:5173:

```sh
npm run fake      # Slack giả và Google giả
npm run dev       # API, cổng 3000
npm run dev:web   # giao diện
```

Muốn đăng nhập bằng Google thật thì thay `npm run dev` bằng `npm run dev:google`, sau khi khai báo redirect URL ([hướng dẫn](docs/step-setup-key.md)).

Kiểm tra: `npm run lint && npm test && npm run build`

## Máy ảo

Điền key trong `env/`, kiểm tra bằng `env/check.sh`, rồi:

```sh
./deploy/vm-up.sh     # dựng máy ảo alpham-vm, cài deployer và Hermes
./vm.sh localhost     # mở app của máy ảo ở http://localhost:5173
./vm.sh               # menu các lệnh vận hành
```

Không chạy `./vm.sh localhost` cùng lúc với `npm run dev:web`, vì chung cổng 5173.

## Workflow

Người và AI agent theo cùng một workflow, rule nằm ở [`AGENTS.md`](AGENTS.md).

```mermaid
flowchart TD
    A[Việc cần làm] --> B{Từ đâu?}
    B -- "Góp ý của người dùng" --> H["Slack: @AlphaM Hermes fix FB-…"]
    H --> P["PR fix/FB-…"]
    B -- "Issue thuộc diện spec-kit" --> E["/speckit-specify → clarify → plan → tasks → implement"]
    B -- "Issue nhỏ" --> G[Code + test]
    E --> Q["PR vào main"]
    G --> Q
    P --> J[CI + spec-check]
    Q --> J
    J --> K[Người duyệt và merge] --> L[Build image] --> M[Máy ảo tự deploy hoặc quay lại bản cũ] --> N[Slack báo kết quả]
```
