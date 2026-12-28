# Architecture: flow code một tính năng

## Luồng một request

```
HTTP request
  → routes/routes.ts                 mount URL → middleware → method của controller
  → middlewares/                     session, Origin, token nội bộ, giới hạn tần suất, lỗi
  → controllers/<feature>.controller.ts  đọc input, gọi service, trả JSON qua views/
  → services/<feature>.service.ts    business logic, transaction
  → models/<bảng>.model.ts           câu SQL, đổi dòng dữ liệu thành kiểu của app
```

Lỗi đi ngược lại: ném `AppError`; `middlewares/error-handler.ts` đổi thành JSON. Lỗi khác → 500 và được log.

## Mỗi layer

| Layer | Thư mục | Được import | Không được làm |
|---|---|---|---|
| Route | `src/routes/` | controllers, middlewares, services | chứa logic, biết database |
| Controller | `src/controllers/` | services, views, `input.ts` | viết SQL, nhận `db` |
| Middleware | `src/middlewares/` | services, views | viết SQL |
| Service | `src/services/` | models, integrations, service khác | import express |
| Model | `src/models/` | `node:sqlite`, model khác | import service, express |
| Integration | `src/integrations/` | `jose`, `fetch` | truy cập database |
| View | `src/views/` | kiểu từ `api.ts` | chứa logic |

- File dùng chung ở gốc `src/`: `api.ts` (kiểu từ contract), `errors.ts`, `cookies.ts`. Mọi layer trừ integration dùng được `api.ts`; view và model không dùng `errors.ts`.
- Sau route, `app.ts` trả `index.html` của web cho request GET/HEAD không khớp, trừ `/api`, `/internal`, `/health` và đường dẫn có dấu chấm.
- `app.ts` tạo service và truyền vào route. `server.ts` đọc cấu hình, tạo database, integration và service dùng chung với notifier.
- `npm run lint` kiểm tra bảng này bằng `scripts/check-layers.ts`, tính cả `import type`. Đổi rule thì sửa cả hai nơi.
- Dependency (`db`, `google`, `now`) truyền qua tham số từ `server.ts` → `app.ts` → service. Test truyền bản giả tại đó.
- Transaction mở trong service bằng `transaction(db, ...)`. Model không tự mở transaction, trừ `outbox.model.ts`.
- `Reply<'operationId'>` buộc controller chỉ trả body có trong `api.spec.yaml`.

## Thêm một endpoint

1. Khai báo trong `api.spec.yaml`, chạy `npm run api:gen`.
2. Viết test trong `test/`; hàm `call` tự đối chiếu mọi response với spec.
3. Model → service → controller.
4. Service mới thì tạo trong `app.ts`. Mount trong `routes/routes.ts`. Endpoint của người dùng phải có `signedIn` (gồm kiểm tra session và Origin).

Test `server và api.spec.yaml có cùng danh sách endpoint` báo lỗi khi quên một trong hai phía.
