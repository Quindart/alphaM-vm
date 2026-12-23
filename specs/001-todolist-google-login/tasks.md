# Tasks: Todolist có đăng nhập Google và góp ý tự động thành bản sửa

## alpham-api-v1

- [x] T001 Contract `api.spec.yaml` và sinh kiểu
- [x] T002 Test đăng nhập, session, Origin (FR-001 đến FR-004) trong `test/auth.test.ts`
- [x] T003 Test việc và phân quyền theo tài khoản (FR-005 đến FR-007) trong `test/app.test.ts`
- [x] T004 Test góp ý, outbox, API nội bộ (FR-008 đến FR-010) trong `test/{app,feedback,notifier}.test.ts`
- [x] T005 Models, services, controllers, routes

## alpham-web-v1

- [x] T006 Test giao diện trong `test/app.test.tsx`, test quy tắc import trong `test/check-layers.test.ts`
- [x] T007 Các layer FSD và `scripts/check-layers.ts`

## Hạ tầng

- [x] T008 Test deployer (FR-011) trong `alpham-api-v1/test/deploy.test.ts`
- [x] T009 Docker image, `deploy/`, `hermes/`, `vm.sh`, CI
- [x] T010 Tài liệu agent và hướng dẫn lấy key

## Chờ chủ dự án

Các bước này cần tài khoản của chủ dự án, làm theo [`docs/step-setup-key.md`](../../docs/step-setup-key.md); chưa được kiểm chứng:

- Đăng nhập bằng Google thật
- Slack app, repo GitHub, bảo vệ nhánh `main` (FR-012), dựng máy ảo
- Chạy thử toàn luồng góp ý → deploy (SC-003)
