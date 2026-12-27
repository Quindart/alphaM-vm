# Tasks: Sơ đồ workflow kéo thả và giao diện nhất quán

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [mockup.html](./mockup.html)

## Phase 1: Foundational

- [X] T001 Viết test logic sơ đồ (nối, cắt, so luồng thật, đọc dữ liệu hỏng) trong `alpham-web-v1/test/diagram.test.ts` và nhãn trạng thái trong `alpham-web-v1/test/labels.test.ts`
- [X] T002 Viết `alpham-web-v1/src/widgets/workflow-canvas/model/diagram.ts`, `src/entities/workflow/model/labels.ts`, `src/shared/lib/format-time.ts`
- [X] T003 [P] Viết `alpham-web-v1/src/shared/ui/`

## Phase 2: User Story 1 và 2 - Sơ đồ, kéo thả (P1) 🎯 MVP

- [X] T004 [US1] Viết test node, trạng thái, bàn phím, hoàn tác, nhớ sắp xếp trong `alpham-web-v1/test/app.test.tsx`
- [X] T005 [US2] Viết `alpham-web-v1/src/widgets/workflow-canvas/`

## Phase 3: User Story 3 - Chi tiết và cấu hình node (P1)

- [X] T006 [US3] Viết test mô tả, quyền, sửa cấu hình theo node, hỏi lại khi chưa lưu trong `alpham-web-v1/test/workflows.test.tsx`
- [X] T007 [US3] Viết `alpham-web-v1/src/widgets/phase-details/`, sửa `src/features/edit-workflow/`

## Phase 4: User Story 4 - Màn hình gọn (P1)

- [X] T008 [US4] Viết test danh sách, hộp thoại, tooltip, menu tài khoản trong `alpham-web-v1/test/app.test.tsx`
- [X] T009 [US4] Viết `alpham-web-v1/src/widgets/feedback-list/`, `src/widgets/page-header/`, `src/pages/`, `src/app/style.css`; xoá widget cũ

## Phase 5: User Story 5 - Theo dõi riêng một góp ý (P1)

- [X] T012 [US5] Viết test đường đi, trạng thái, hành động và quyền trong `alpham-web-v1/test/labels.test.ts`, `test/app.test.tsx`, `test/motion.test.tsx`
- [X] T013 [US5] Viết `alpham-web-v1/src/widgets/feedback-run/`, `src/features/act-on-feedback/`, `src/widgets/workflow-canvas/model/use-run.ts`

## Phase 6: Animation

- [X] T010 Thêm animation đã duyệt bằng `motion`, tắt khi giảm chuyển động

## Phase 7: Polish

- [X] T011 Cập nhật `alpham-web-v1/docs/rules/architecture.md`, `alpham-web-v1/AGENTS.md`; chạy lint, test, build và kiểm tra trên Chrome
