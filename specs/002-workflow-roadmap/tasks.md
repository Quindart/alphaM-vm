# Tasks: Roadmap workflow góp ý và quyền admin

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts](./contracts/workflow.md)

**Tests**: bắt buộc viết trước và thấy fail (constitution VI).

## Phase 1: Setup

- [X] T001 Khai báo contract mới, bỏ todos trong `alpham-api-v1/api.spec.yaml`, chạy `npm run api:gen`

## Phase 2: Foundational

- [X] T002 Viết test bỏ todo, `ADMIN_EMAILS`, `isAdmin` và chuyển các test chung khỏi `/todos` trong `alpham-api-v1/test/app.test.ts`, `alpham-api-v1/test/auth.test.ts`, `alpham-api-v1/test/config.test.ts`
- [X] T003 Xoá todo khỏi `alpham-api-v1/src/` (controller, service, model, `controllers/input.ts`, `routes/routes.ts`); giữ bảng `todos`
- [X] T004 Thêm `ADMIN_EMAILS` và `isAdmin` trong `alpham-api-v1/src/config.ts`, `src/services/auth.service.ts`, `src/controllers/auth.controller.ts`, `src/middlewares/require-admin.ts`

## Phase 3: User Story 1 - Theo dõi góp ý trên roadmap (P1) 🎯 MVP

**Goal**: 7 phase tự cập nhật theo sự kiện thật. **Independent Test**: giả lập từng mốc, góp ý chuyển đúng phase.

- [X] T005 [P] [US1] Viết test suy ra phase, không lùi phase, góp ý cũ, PR thay thế trong `alpham-api-v1/test/progress.test.ts`
- [X] T006 [P] [US1] Viết test `GET /api/v1/workflow`, quyền xem theo tài khoản và hai endpoint nội bộ trong `alpham-api-v1/test/workflow.test.ts`
- [X] T007 [P] [US1] Viết test script đồng bộ với GitHub giả (PR từ fork, build sau merge, GitHub lỗi) trong `alpham-api-v1/test/workflow-sync.test.ts`
- [X] T008 [P] [US1] Viết test roadmap, tiến độ, trạng thái trống, lỗi, tự làm mới trong `alpham-web-v1/test/app.test.tsx`
- [X] T009 [US1] Thêm migration trong `alpham-api-v1/src/models/db.ts` và `src/models/progress.model.ts` theo `data-model.md` (`feedback_progress.pr_state`, `feedback_progress.ci`, `feedback_progress.release`)
- [X] T010 [US1] Viết `alpham-api-v1/src/services/progress.service.ts` theo quy tắc nhận sự kiện và suy ra phase trong `data-model.md`; nối `src/services/feedback.service.ts`
- [X] T011 [US1] Viết `alpham-api-v1/src/services/workflow.service.ts`, `src/controllers/workflow.controller.ts`, mount trong `src/routes/routes.ts`
- [X] T012 [P] [US1] Viết `deploy/workflow-sync.py`, `deploy/workflow-sync.service`, `deploy/workflow-sync.timer`; bật trong `deploy/vm-up.sh`
- [X] T013 [P] [US1] `fb start` báo app trong `hermes/fb`, test trong `alpham-api-v1/test/fb.test.ts`
- [X] T014 [US1] Xoá todo khỏi `alpham-web-v1/src/`; viết `entities/workflow`, `widgets/workflow-roadmap`, ghép ở `pages/home`, cập nhật `app/style.css`

## Phase 4: User Story 2 - Thông báo từng mốc trong Slack (P2)

**Goal**: mỗi mốc một tin đúng thread. **Independent Test**: gửi snapshot hai lần, chỉ có một tin.

- [X] T015 [US2] Viết test tin từng mốc, không trùng, deploy lỗi trong `alpham-api-v1/test/progress.test.ts`
- [X] T016 [US2] Xếp tin Slack khi trạng thái đổi trong `alpham-api-v1/src/services/progress.service.ts`

## Phase 5: User Story 3 - Admin xem config và key (P2)

**Goal**: admin thấy config từng phase. **Independent Test**: admin thấy, người thường nhận 404.

- [X] T017 [P] [US3] Viết test quyền, `no-store`, chưa nhận config, key không vào database hay log trong `alpham-api-v1/test/workflow.test.ts`
- [X] T018 [P] [US3] Viết test panel config và nút sao chép trong `alpham-web-v1/test/app.test.tsx`
- [X] T019 [US3] Giữ config trong RAM và trả qua `alpham-api-v1/src/services/workflow.service.ts`, `src/controllers/workflow.controller.ts`
- [X] T020 [US3] Viết `alpham-web-v1/src/widgets/phase-settings/`, ghép ở `pages/home`

## Phase 6: Polish

- [X] T021 [P] Cập nhật `vm.sh`, `README.md`, `AGENTS.md` của hai dự án, `docs/`, `memory/project-context.md`, `alpham-api-v1/.env.example`, `alpham-api-v1/.env.development`
- [X] T022 Chạy `npm run lint && npm test && npm run build` và kịch bản máy dev trong `specs/002-workflow-roadmap/quickstart.md`

## Dependencies

- T001 → T002–T004 → US1. US2 dựa vào T010; US3 dựa vào T011 và T012.
- Trong mỗi story: test trước, implement sau.
- Chạy song song được: T005–T008; T012 với T013; T017 với T018.

## Implementation Strategy

US1 là MVP dùng được một mình. US2 và US3 thêm vào sau, độc lập với nhau. Cả ba nằm trong một PR vì `deploy/` và `hermes/` cần áp dụng cùng lúc.
