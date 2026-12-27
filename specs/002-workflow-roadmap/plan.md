# Implementation Plan: Roadmap workflow góp ý và quyền admin

**Branch**: `feat/workflow-roadmap` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Bỏ todo. App lưu các sự kiện thật của từng góp ý (Hermes bắt đầu, PR, CI, merge, deploy) và suy ra trạng thái 7 phase. Một dịch vụ systemd trong máy ảo mỗi phút đọc GitHub và file cấu hình, gửi vào app qua API nội bộ. Config chỉ nằm trong RAM của app, chỉ admin đọc được.

## Technical Context

**Language/Version**: TypeScript trên Node.js 24; Python 3 có sẵn trong Ubuntu 24.04 cho dịch vụ đồng bộ

**Primary Dependencies**: Express 5, React 19, Vite. Không thêm dependency

**Storage**: SQLite (`node:sqlite`), thêm một bảng; config chỉ trong RAM

**Testing**: `node --test` (API, script đồng bộ, `fb`), Vitest (web)

**Target Platform**: máy ảo Multipass Ubuntu 24.04; trình duyệt hiện đại

**Project Type**: web app (API + web) và script hạ tầng

**Performance Goals**: mốc mới hiện trong tối đa 2 phút: đồng bộ mỗi 60 giây, web làm mới mỗi 30 giây

**Constraints**: body API tối đa 16 KB; database mới phải chạy được với bản app cũ; `/internal` bị nginx chặn từ ngoài

**Scale/Scope**: một workflow, vài trăm góp ý; danh sách hiện 50 góp ý mới nhất, số đếm tính trên tất cả

## Constitution Check

| Nguyên tắc | Kết quả |
|---|---|
| I. Simplicity | Đạt: một bảng, một script, không dependency mới |
| II. No Hardcode | Đạt: email admin, repo, URL đọc từ `env/`; màu dùng biến CSS |
| III. Generated Files | Đạt: `api.gen.ts` sinh bằng `npm run api:gen` |
| IV. No New Comments | Đạt: giải thích nằm ở `research.md` |
| V. Project Rules Win | Đạt: xem từng mục dự án bên dưới |
| VI. Test-First | Đạt: `tasks.md` đặt test trước implement cho từng FR |
| VII. Verification | Đạt: `npm run lint && npm test && npm run build` và chạy thử theo `quickstart.md` |

Kiểm tra lại sau Phase 1: không phát sinh vi phạm.

## Project Structure

### Documentation (this feature)

```text
specs/002-workflow-roadmap/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/workflow.md
└── tasks.md
```

### alpham-api-v1

```text
api.spec.yaml                          bỏ todos, thêm 4 endpoint, User.isAdmin
src/config.ts                          ADMIN_EMAILS
src/models/db.ts                       migration thêm feedback_progress
src/models/progress.model.ts           đọc và ghi sự kiện
src/services/progress.service.ts       suy ra phase, nhận sự kiện, xếp tin Slack
src/services/workflow.service.ts       roadmap, snapshot, config trong RAM
src/controllers/workflow.controller.ts
src/middlewares/require-admin.ts
```

Xoá `todo.controller.ts`, `todo.service.ts`, `todo.model.ts` và phần chỉ todo dùng trong `input.ts`.

### alpham-web-v1

```text
src/entities/workflow/                 kiểu, tên 7 phase, gọi API
src/widgets/workflow-roadmap/          roadmap và tiến độ từng góp ý
src/widgets/phase-settings/            config của một phase
src/pages/home/                        ghép các khối, giữ phase đang chọn
```

Xoá `entities/todo`, `features/add-todo`, `features/edit-todo`, `widgets/todo-list`.

### Hạ tầng

```text
deploy/workflow-sync.py                đọc GitHub và /etc/alpham-vm, gửi snapshot
deploy/workflow-sync.service, .timer   chạy mỗi phút bằng root
deploy/vm-up.sh                        bật timer
hermes/fb                              fb start báo app
vm.sh                                  bỏ lệnh todos, thêm trạng thái đồng bộ
```

**Structure Decision**: giữ MVC và FSD hiện có; script hạ tầng nằm trong `deploy/`, được test từ `alpham-api-v1/test/` giống `deploy.sh`.
