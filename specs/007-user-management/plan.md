# Implementation Plan: Quản lý người dùng

**Branch**: `feat/user-management` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

## Summary

Thêm cột `users.blocked_at`, hai endpoint cho admin và một hộp thoại danh sách người dùng. Chi tiết lựa chọn ở [research.md](./research.md), dữ liệu ở [data-model.md](./data-model.md).

## Constitution Check

Đạt. Không thêm dependency hay layer. Contract sửa ở `api.spec.yaml` rồi generate. Test viết trước cho từng FR.

## alpham-api-v1

- `api.spec.yaml`: `listUsers` (GET `/api/v1/users`), `updateUser` (PATCH `/api/v1/users/{id}`), schema `UserAccount`, response `Conflict`, `LoginError` thêm `blocked`.
- `models/db.ts`: migration thêm cột. `models/user.model.ts`: danh sách, khoá, `upsertUser`. `models/session.model.ts`: `findSession` bỏ qua người bị khoá.
- `services/user.service.ts`: danh sách, khoá trong transaction, từ chối khoá admin. `services/auth.service.ts`: `LoginError('blocked')`.
- `controllers/user.controller.ts`, mount với `signedIn, admin`. Response có `Cache-Control: no-store`.

## alpham-web-v1

- `entities/user`: kiểu và hàm gọi API.
- `features/block-user`: nút khoá, mở khoá, có hỏi lại khi khoá.
- `widgets/user-list`: danh sách trong hộp thoại, đủ trạng thái đang tải, lỗi, trống.
- `pages/home`: nút biểu tượng "Quản lý người dùng" cho admin.
- `features/sign-in`: thông báo cho mã lỗi `blocked`.

## Rủi ro

Nếu deployer quay về bản liền trước, bản đó không biết cột `blocked_at` nên người bị khoá đăng nhập lại được cho tới khi bản mới chạy lại.
