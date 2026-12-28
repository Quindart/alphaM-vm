# Tasks: Quản lý danh sách workflow

## User Story 1 - Danh sách

- [x] T001 [US1] Sửa `alpham-api-v1/api.spec.yaml`, chạy `npm run api:gen`
- [x] T002 [US1] Test số góp ý và quyền xem trong `alpham-api-v1/test/workflow-config.test.ts` (FR-001, FR-002, FR-007)
- [x] T003 [US1] Đếm góp ý trong `src/models/workflow.model.ts`, trả qua `src/services/workflow-config.service.ts`
- [x] T004 [US1] Test danh sách, chuyển workflow và quyền xem trong `alpham-web-v1/test/workflows.test.tsx` (FR-001, FR-006, FR-007)
- [x] T005 [US1] `widgets/workflow-list`, nút mở trong `pages/home`

## User Story 2 - Quản lý trong danh sách

- [x] T006 [US2] Test bật, tắt, lỗi khi tắt, sửa rồi quay lại, tạo trong `alpham-web-v1/test/workflows.test.tsx` (FR-003 đến FR-005)
- [x] T007 [US2] Nối nút bật/tắt, sửa và tạo trong `pages/home`

## Hoàn thiện

- [x] T008 Cập nhật `alpham-web-v1/docs/rules/architecture.md`, `memory/project-context.md`, `README.md` nếu có mô tả liên quan
- [x] T009 Chạy lint, test, build và [quickstart.md](./quickstart.md) trên trình duyệt
