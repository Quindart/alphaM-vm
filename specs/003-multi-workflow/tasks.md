# Tasks: Tạo và cấu hình nhiều workflow từ UI

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts](./contracts/workflows.md)

## Phase 1: Setup

- [ ] T001 Cập nhật `alpham-api-v1/api.spec.yaml`, chạy `npm run api:gen`

## Phase 2: Foundational

- [ ] T002 Viết test mã hoá và khoá sai trong `alpham-api-v1/test/secret-box.test.ts`, `alpham-api-v1/test/config.test.ts`
- [ ] T003 Viết `alpham-api-v1/src/services/secret-box.ts`, thêm biến trong `src/config.ts`
- [ ] T004 Thêm migration trong `alpham-api-v1/src/models/db.ts` và `src/models/workflow.model.ts` theo `data-model.md` (`workflows.config`, `feedback.workflow_id`)

## Phase 3: User Story 1 - Tạo workflow bằng cách nhập key (P1) 🎯 MVP

- [ ] T005 [P] [US1] Viết test tạo, lỗi từng ô, trùng, kế thừa, quyền, nhập lần đầu, mã hoá trong `alpham-api-v1/test/workflow-config.test.ts`
- [ ] T006 [P] [US1] Viết test ghi profile Hermes, chỉ ghi khi đổi, báo trạng thái trong `alpham-api-v1/test/workflow-sync.test.ts`
- [ ] T007 [P] [US1] Viết test form tạo workflow trong `alpham-web-v1/test/workflows.test.tsx`
- [ ] T008 [US1] Viết `alpham-api-v1/src/integrations/ai.ts`, mở rộng `src/integrations/slack.ts` để thử key
- [ ] T009 [US1] Viết `alpham-api-v1/src/services/workflow-config.service.ts` theo dạng hợp lệ trong `data-model.md`; controller và route
- [ ] T010 [US1] Áp dụng cấu hình trong `deploy/workflow-sync.py`; `hermes/config.yaml`, `hermes/setup.sh`, `deploy/vm-up.sh`, `deploy/workflow-sync.service`
- [ ] T011 [US1] Viết `alpham-web-v1/src/features/edit-workflow/`, ghép ở `src/pages/home/`

## Phase 4: User Story 2 - Góp ý vào đúng workflow (P1)

- [ ] T012 [P] [US2] Viết test chọn loại, đúng channel, roadmap riêng, channel lỗi trong `alpham-api-v1/test/workflow-config.test.ts`, `alpham-api-v1/test/notifier.test.ts`
- [ ] T013 [P] [US2] Viết test ô Loại góp ý và chọn roadmap trong `alpham-web-v1/test/workflows.test.tsx`
- [ ] T014 [US2] Sửa `alpham-api-v1/src/services/` (`feedback`, `notifier`, `workflow`) và model liên quan
- [ ] T015 [US2] Sửa `alpham-web-v1/src/features/send-feedback/`, `src/widgets/`, `src/pages/home/`

## Phase 5: User Story 3 - Sửa, tắt, bật lại (P2)

- [ ] T016 [US3] Viết test sửa, tắt, bật, giữ workflow mặc định trong `alpham-api-v1/test/workflow-config.test.ts`, `alpham-web-v1/test/workflows.test.tsx`
- [ ] T017 [US3] Hoàn thiện `PATCH` trong `alpham-api-v1/src/services/workflow-config.service.ts` và form sửa trong `alpham-web-v1/src/features/edit-workflow/`

## Phase 6: Polish

- [ ] T018 [P] Cập nhật `docs/`, `AGENTS.md`, `memory/project-context.md`, `alpham-api-v1/.env.example`, `.env.development`, `scripts/fake-services.ts`
- [ ] T019 Chạy `npm run lint && npm test && npm run build` và kịch bản `specs/003-multi-workflow/quickstart.md`

## Dependencies

T001 → T002–T004 → US1 → US2, US3. Trong mỗi story, test viết trước.
