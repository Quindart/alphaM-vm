# Tasks: Quản lý người dùng

## Contract và dữ liệu

- [X] T001 Sửa `alpham-api-v1/api.spec.yaml`, chạy `npm run api:gen`
- [X] T002 Migration thêm `users.blocked_at` trong `alpham-api-v1/src/models/db.ts`

## User Story 1 - Danh sách

- [X] T003 [US1] Test danh sách, thứ tự, số góp ý, nhãn admin, 404 cho người thường trong `alpham-api-v1/test/user.test.ts` (FR-001, FR-006)
- [X] T004 [US1] Model, service, controller, route cho `listUsers`
- [X] T005 [US1] Test hộp thoại danh sách trong `alpham-web-v1/test/users.test.tsx` (FR-001, FR-006)
- [X] T006 [US1] `entities/user`, `widgets/user-list`, nút mở trong `pages/home`

## User Story 2 - Khoá và mở khoá

- [X] T007 [US2] Test khoá, mở khoá, phiên bị huỷ, đăng nhập bị từ chối, admin được bảo vệ, góp ý giữ nguyên trong `alpham-api-v1/test/user.test.ts` (FR-002 đến FR-007)
- [X] T008 [US2] `updateUser`, `findSession`, `upsertUser`, `LoginError('blocked')`
- [X] T009 [US2] Test xác nhận, huỷ, lỗi, mở khoá và thông báo đăng nhập trong `alpham-web-v1/test` (FR-004, FR-008)
- [X] T010 [US2] `features/block-user`, thông báo trong `features/sign-in`

## Hoàn thiện

- [X] T011 Cập nhật `docs/rules/auth.md`, `docs/rules/architecture.md` (web), `memory/project-context.md`, `README.md`
- [X] T012 Chạy lint, test, build và [quickstart.md](./quickstart.md) trên trình duyệt (FR-009 kiểm bằng cách đọc log và tin Slack giả)
