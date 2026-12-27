# Implementation Plan: Tạo và cấu hình nhiều workflow từ UI

**Branch**: `feat/multi-workflow` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

App lưu workflow và cấu hình đã mã hoá trong SQLite. `workflow-sync` trong máy ảo mỗi phút lấy cấu hình đã giải mã qua API nội bộ, ghi thành profile Hermes, rồi báo lại trạng thái. Một tiến trình Hermes phục vụ mọi profile và tự nhận thay đổi.

## Technical Context

**Language/Version**: TypeScript trên Node.js 24; Python 3 cho dịch vụ đồng bộ

**Primary Dependencies**: không thêm; mã hoá bằng `node:crypto`

**Storage**: SQLite, thêm bảng `workflows` và cột `feedback.workflow_id`

**Testing**: `node --test`, Vitest

**Target Platform**: máy ảo Ubuntu 24.04, Hermes 1.0.8

**Project Type**: web app và script hạ tầng

**Performance Goals**: cấu hình áp dụng trong tối đa 3 phút

**Constraints**: app deploy trước khi `./vm.sh apply` chạy, nên phải hoạt động khi chưa có khoá mã hoá; database mới chạy được với app cũ

**Scale/Scope**: vài workflow; mỗi lúc một lượt sửa

## Constitution Check

| Nguyên tắc | Kết quả |
|---|---|
| I. Simplicity | Đạt: một bảng, mở rộng dịch vụ đồng bộ sẵn có |
| II. No Hardcode | Đạt: khoá mã hoá và địa chỉ dịch vụ đọc từ cấu hình |
| III. Generated Files | Đạt: `npm run api:gen` |
| IV. No New Comments | Đạt |
| V. Project Rules Win | Đạt: migration chỉ thêm bảng và cột |
| VI. Test-First | Đạt: xem `tasks.md` |
| VII. Verification | Đạt: lint, test, build và chạy thử theo `quickstart.md` |

## Project Structure

### alpham-api-v1

```text
api.spec.yaml                                workflows, roadmap theo workflow, workflow-configs
src/config.ts                                WORKFLOW_ENCRYPTION_KEY, AI_API_URL
src/integrations/{slack,ai}.ts               gửi tin theo workflow, thử key
src/models/{db,workflow,feedback,outbox,progress}.model.ts
src/services/secret-box.ts                   mã hoá AES-256-GCM
src/services/workflow-config.service.ts      tạo, sửa, kế thừa, nhập lần đầu, trạng thái
src/services/{workflow,feedback,notifier}.service.ts
src/controllers/workflow.controller.ts
```

### alpham-web-v1

```text
src/entities/workflow/                       thêm API workflow
src/features/edit-workflow/                  form tạo, sửa, tắt, bật; manifest Slack
src/features/send-feedback/                  ô Loại góp ý
src/widgets/{workflow-roadmap,phase-settings}/  nhận workflowId
src/pages/home/                              chọn workflow
```

### Hạ tầng

```text
deploy/workflow-sync.py                      áp dụng cấu hình vào profile Hermes, báo trạng thái
deploy/vm-up.sh                              sinh khoá mã hoá nếu chưa có
hermes/config.yaml, hermes/setup.sh          thêm chỗ điền provider, model; chỉ ghi cấu hình lần đầu
```

**Structure Decision**: giữ MVC, FSD và dịch vụ đồng bộ của 002.
