# Tasks: Trang quản lý góp ý

## Contract và dữ liệu

- [ ] T001 Sửa `alpham-api-v1/api.spec.yaml`, chạy `npm run api:gen`
- [ ] T002 Migration thêm `closed_at`, `close_reason` trong `alpham-api-v1/src/models/db.ts`

## User Story 1 - Xem và tìm

- [ ] T003 [US1] Test danh sách, thứ tự, người gửi, quyền trong `alpham-api-v1/test/feedback-management.test.ts` (FR-001, FR-009, FR-010)
- [ ] T004 [US1] Model, service, controller, route cho `listFeedback`
- [ ] T005 [US1] Test trang, tìm, lọc, quyền, trạng thái tải/trống/lỗi trong `alpham-web-v1/test/feedback.test.tsx` (FR-001, FR-002, FR-009)
- [ ] T006 [US1] `entities/feedback`, `widgets/feedback-table`, `pages/feedback`, route và sidebar

## User Story 2 - Đóng và mở lại

- [ ] T007 [US2] Test đóng, mở lại, từ chối, lặp lại, tin Slack, số đếm roadmap, tự mở lại, Hermes bị từ chối trong `alpham-api-v1/test/feedback-management.test.ts` (FR-003 đến FR-008)
- [ ] T008 [US2] `updateFeedback`, `startFix`, `applyPull`, `completeFeedback`, roadmap
- [ ] T009 [US2] Test `fb start` với góp ý đã đóng trong `alpham-api-v1/test/fb.test.ts` (FR-007)
- [ ] T010 [US2] `hermes/fb`, `hermes/skills/fix-feedback/SKILL.md`
- [ ] T011 [US2] Test đóng, mở lại, lỗi giữ lý do, nhóm "Đã đóng" ở trang chủ trong `alpham-web-v1/test` (FR-003, FR-004, FR-006)
- [ ] T012 [US2] `features/close-feedback`, `entities/workflow` labels, `widgets/feedback-list`

## Hoàn thiện

- [ ] T013 Cập nhật `docs/rules/architecture.md` (web), `memory/project-context.md`, `README.md` nếu có mục liên quan
- [ ] T014 Chạy lint, lint:tools, test, build và thử trên trình duyệt với Slack giả, Google giả
