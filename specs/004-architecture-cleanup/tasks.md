# Tasks: Đưa kiến trúc frontend, backend và tool về đúng rule

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [audit.md](./audit.md), [research.md](./research.md)

## Phase 1: User Story 2 - Chặn sai kiến trúc (P1)

- [X] T001 [US2] Viết test từng rule tầng trong `alpham-api-v1/test/check-layers.test.ts`
- [X] T002 [US2] Viết `alpham-api-v1/scripts/check-layers.ts`, chạy và thấy nó bắt được B1, B2, B5 trên code hiện tại

## Phase 2: User Story 1 - Code đúng rule (P1) 🎯 MVP

- [X] T003 [US1] Nối service qua `alpham-api-v1/src/app.ts`, `src/server.ts`, `src/routes/routes.ts`, `src/controllers/`, `src/services/feedback.service.ts`, `test/start.ts` (B1, B2, B4)
- [X] T004 [US1] Tách `alpham-api-v1/src/services/workflow-config.service.ts` (B3); bỏ phụ thuộc model trong `src/integrations/google.ts` (B5)
- [X] T005 [US1] Đưa `check-layers` vào `npm run lint` trong `alpham-api-v1/package.json` (B6); cập nhật `alpham-api-v1/docs/rules/architecture.md` (B7)
- [X] T006 [P] [US1] Thêm `alpham-web-v1/src/entities/feedback/` (F1), biến màu trong `src/app/style.css` (F2), tên ví dụ trong `test/check-layers.test.ts` (F3)
- [X] T007 [P] [US1] Tách `deploy/workflow_sync/`, sửa `deploy/workflow-sync.service` và `alpham-api-v1/test/workflow-sync.test.ts` (T4)
- [X] T008 [P] [US1] Sửa `vm.sh` (T3) và `deploy/vm-up.sh` (T5)

## Phase 3: User Story 2 và 3 - Tool có rule và được kiểm tra

- [X] T009 [US2] Viết `scripts/lint-tools.sh`, sửa lỗi nó tìm ra, chạy trong `.github/workflows/ci.yml` và `scripts/setup.sh` (T2)
- [X] T010 [US3] Viết `docs/rules/tooling.md`, dẫn tới từ root `AGENTS.md` (T1)

## Phase 4: Xoá bảng todos

- [X] T012 [US1] Viết test nâng cấp trong `alpham-api-v1/test/feedback.test.ts`, thêm migration trong `alpham-api-v1/src/models/db.ts`, sửa rule trong `alpham-api-v1/docs/rules/database.md` (B9)

## Phase 5: Polish

- [X] T011 Ghi kết quả từng mục vào `specs/004-architecture-cleanup/audit.md`; chạy `npm run lint && npm test && npm run build && npm run lint:tools`

## Dependencies

T001 → T002 → T003 → T004 → T005. T006, T007, T008 độc lập. T009 sau T007 và T008.
