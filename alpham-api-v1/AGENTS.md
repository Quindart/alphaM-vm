# AlphaM API — chỉ dẫn cho agent

Backend Node.js 24, Express 5 theo MVC, SQLite có sẵn trong Node.js (`node:sqlite`). Chạy thẳng TypeScript, không có bước build.

## Lệnh

Chạy trong thư mục này, hoặc từ root thêm `-w alpham-api-v1`.

```sh
npm run fake
npm run dev
npm run dev:google
npm run lint
npm test
node --test test/auth.test.ts
npm run api:gen
```

`fake` chạy Slack giả và Google giả; `dev` dùng chúng. `dev:google` dùng Google thật từ `env/google.env`, vẫn cần `fake` cho Slack. Chạy `npm run lint` và `npm test` trước khi báo xong.

## Rule luôn áp dụng

- Luồng request: `routes → middlewares → controllers → services → models`. Chi tiết: [`docs/rules/architecture.md`](docs/rules/architecture.md).
- Đổi API: sửa `api.spec.yaml` trước, chạy `npm run api:gen`, rồi sửa code. Không sửa tay `src/api.gen.ts`.
- `/api/v1/*` trả envelope `{success, data}` hoặc `{success, error: {code, message}}`. `/health` và `/internal/*` không bọc envelope, vì `deploy/deploy.sh` và `hermes/fb` đang đọc shape đó.
- URL: resource là danh từ số nhiều, kebab-case, không chứa động từ. Ngoại lệ: `/api/v1/session` là session hiện tại, `/api/v1/auth/google/*` theo luồng OAuth.
- Người không phải admin chỉ được thấy góp ý của mình: truy vấn phải lọc theo `user_id`. Không tìm thấy và không có quyền đều trả 404.
- Key của workflow chỉ ghi vào database qua `secret-box.ts` (AES-256-GCM, khoá `WORKFLOW_ENCRYPTION_KEY`). Key từ snapshot (GitHub, deploy) chỉ giữ trong RAM. Cả hai chỉ trả qua endpoint có `requireAdmin` hoặc deployer token, không ghi log.
- Không trả email hay mã người dùng cho Hermes, Slack hoặc roadmap.
- Không log token, cookie, mã OAuth hay key.

## Đọc thêm khi cần (L2)

| File | Đọc khi |
|---|---|
| [`docs/rules/architecture.md`](docs/rules/architecture.md) | Thêm endpoint/feature, sửa layer, xử lý lỗi |
| [`docs/rules/database.md`](docs/rules/database.md) | Viết migration, đặt tên bảng/constraint/index |
| [`docs/rules/auth.md`](docs/rules/auth.md) | Đụng tới đăng nhập, session, cookie, Origin |
