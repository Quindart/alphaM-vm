# Implementation Plan: Trang quản lý góp ý

**Branch**: `feat/feedback-management` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

## Summary

Thêm việc đóng vào góp ý, hai endpoint cho admin và trang `/feedback`. Lý do các lựa chọn ở [research.md](./research.md).

## Constitution Check

Đạt. Không thêm dependency hay layer. Contract sửa ở `api.spec.yaml` rồi generate. Test viết trước cho từng FR.

## Dữ liệu

`feedback` thêm `closed_at INTEGER` và `close_reason TEXT`, cùng `NULL` hoặc cùng có giá trị. API trả một object `closure: {at, reason} | null`.

| Từ | Sự kiện | Đến |
|---|---|---|
| Mở, không có PR đang mở/đã merge, chưa deploy | admin đóng kèm lý do | Đóng, xếp tin Slack |
| Đóng | admin mở lại | Mở, xếp tin Slack; chưa có PR thì xoá `hermes_started_at` |
| Đóng | GitHub báo PR mở/merge, hoặc release chứa góp ý | Mở, không thêm tin riêng |
| Đóng | Hermes báo bắt đầu | Giữ nguyên, trả 409 |

## alpham-api-v1

- `api.spec.yaml`:
  - `GET /api/v1/feedback` (`listFeedback`) trả mảng `ManagedFeedback`: `progress` (`FeedbackProgress`), `page`, `appVersion`, `workflow` (`id`, `name`), `sender` (`name`, `email`), `closable`.
  - `PATCH /api/v1/feedback/{feedbackId}` (`updateFeedback`), `feedbackId` dạng `FB-12`, body `{closeReason: string | null}`: chuỗi là đóng, `null` là mở lại. Trả `ManagedFeedback`; 400, 404, 409.
  - `FeedbackProgress` thêm `closure`; `Roadmap` thêm `closed` (số đã đóng); `reportFixStarted` thêm 409.
- Model, service, controller cho hai endpoint, mount với `signedIn, admin`, `Cache-Control: no-store`.
- `progress.service.ts`: `startFix` từ chối góp ý đã đóng, `applyPull` và `completeFeedback` tự mở lại.
- `workflow.service.ts`: số ở từng bước và `completed` bỏ qua góp ý đã đóng.

## alpham-web-v1

- `entities/feedback`: kiểu và hàm gọi API. `entities/workflow`: nhãn, hướng dẫn và số đếm theo `closure`.
- `features/close-feedback`: nút đóng mở hộp thoại nhập lý do, nút mở lại.
- `widgets/feedback-table`: tìm, lọc, danh sách. Nhóm trạng thái nằm trong một bảng khai báo.
- `pages/feedback`, route `/feedback`, mục "Quản lý góp ý" ở sidebar.
- `widgets/feedback-list`: nhóm "Đã đóng".

## Hermes

`hermes/fb start` dừng với `GÓP Ý ĐÃ ĐÓNG` khi app trả 409. Lỗi khác vẫn sửa tiếp như cũ. `SKILL.md` nói cách trả lời.

## Rủi ro

- Deployer quay về bản trước: bản đó không biết cột mới nên góp ý đã đóng hiện lại là đang xử lý, không mất dữ liệu.
- Trạng thái PR trong app trễ tối đa một chu kỳ đồng bộ, nên vừa đóng PR trên GitHub thì có thể phải chờ mới đóng được góp ý.
