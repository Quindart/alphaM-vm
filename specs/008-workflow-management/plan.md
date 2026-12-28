# Implementation Plan: Quản lý danh sách workflow

**Branch**: `feat/workflow-management` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

## Summary

`GET /api/v1/workflows` đã trả mọi workflow cho admin. Thêm trường `feedbackCount` và một hộp thoại danh sách dùng lại nút bật/tắt, form tạo và form sửa đang có. Lựa chọn ở [research.md](./research.md).

## Constitution Check

Đạt. Không thêm endpoint, migration, dependency hay layer. Contract sửa ở `api.spec.yaml` rồi generate. Test viết trước cho từng FR.

## alpham-api-v1

- `api.spec.yaml`: `Workflow.feedbackCount`, số nguyên không âm, `null` với người không phải admin.
- `src/models/workflow.model.ts`: `WorkflowRecord.feedbackCount` đếm trong câu `SELECT`, góp ý có `workflow_id` trống tính cho workflow mặc định.
- `src/services/workflow-config.service.ts`: `view` trả số đếm, `list` che số đếm với người không phải admin.

## alpham-web-v1

- `widgets/workflow-list`: danh sách, nhận `workflows` và các hàm xử lý từ trang.
- `pages/home`: nút biểu tượng "Quản lý workflow" cho admin; hộp thoại cài đặt nhận mã workflow cần sửa và biết có quay lại danh sách hay không.
- `shared/ui/icon.tsx`: biểu tượng `list`.
- `app/style.css`: kiểu cho danh sách, dùng biến màu có sẵn.

## Rủi ro

Nhánh `feat/user-management` (spec 007) cũng sửa `home-page.tsx`, `api.spec.yaml`, `api.gen.ts` và `style.css`. Nhánh merge sau phải rebase và chạy lại `npm run api:gen`.
