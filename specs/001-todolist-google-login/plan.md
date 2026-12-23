# Implementation Plan: Todolist có đăng nhập Google và góp ý tự động thành bản sửa

**Spec**: [spec.md](spec.md) | **Research**: [research.md](research.md) | **Contract**: [`api.spec.yaml`](../../alpham-api-v1/api.spec.yaml)

## Summary

Monorepo npm workspaces gồm API Express theo MVC và web React theo FSD, build ra một image. Luồng góp ý, deploy và Hermes chuyển từ vm-slack; luồng đăng nhập viết lại từ bản Go của alphaM.

## Constitution Check

| Nguyên tắc | Kết quả |
|---|---|
| I. Simplicity | Đạt: thêm đúng một dependency lúc chạy (`jose`) so với vm-slack |
| II. No Hardcode | Đạt: địa chỉ và key đọc từ biến môi trường |
| III. Generated Files | Đạt: hai file `api.gen.ts` sinh từ contract |
| IV. No New Comments | Đạt: chỉ giữ comment có sẵn từ vm-slack |
| V. Project Rules Win | Đạt: xem hai mục dưới |
| VI. Test-First | Đạt: test viết trước trong `tasks.md` |
| VII. Verification | Đạt: `npm run lint && npm test && npm run build` |

## alpham-api-v1

- `routes → controllers → services → models`, theo [architecture.md](../../alpham-api-v1/docs/rules/architecture.md).
- Bảng: `users`, `sessions`, `oauth_states`, `todos`, `feedback`, `outbox`.
- `/api/v1/*` trả envelope `{success, data, error}`; `/health` và `/internal/*` giữ shape của vm-slack vì deployer và Hermes đang dùng.

## alpham-web-v1

- FSD `app → pages → widgets → features → entities → shared`, theo [architecture.md](../../alpham-web-v1/docs/rules/architecture.md).
- Hai màn hình: `login`, `home`.

## Hạ tầng

- `deploy/`, `hermes/`, `vm.sh` chuyển từ vm-slack, đổi tên sang `alpham-vm`.
- Quick Tunnel thay bằng named tunnel, chỉ bật khi có `CLOUDFLARE_TUNNEL_TOKEN`.
