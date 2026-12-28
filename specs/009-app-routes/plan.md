# Implementation Plan: Đường dẫn riêng trong app

**Branch**: `feat/app-routes` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

## Constitution Check

Đạt. Không thêm dependency, endpoint hay migration. Test viết trước cho từng FR.

## alpham-api-v1

- `src/app.ts`: sau route, request GET không khớp nhận `index.html`, trừ `/api`, `/internal`, `/health` và đường dẫn có dấu chấm. `webRoot` là tham số để test truyền thư mục tạm.

## alpham-web-v1

- `shared/lib/leave-guard.ts`: `useLeaveGuard` chuyển từ `pages/home`, ghi form đang sửa dở vào một tập chung; `confirmLeave` hỏi khi tập khác rỗng.
- `shared/lib/navigation.ts`: `navigate(path)` và `usePath()`. Mỗi mục lịch sử có số thứ tự để quay về đúng chỗ khi người dùng chọn ở lại.
- `shared/ui/link.tsx`: link gọi `navigate`, giữ hành vi mở tab mới.
- `pages/not-found`; `app/app.tsx` chọn trang theo đường dẫn.

## Phương án bị loại

| Phương án | Lý do |
|---|---|
| Thêm `react-router` | Dự án không thêm thư viện khi chưa duyệt; app chỉ có vài đường dẫn |
| Dùng `#/workflows` | Không phải sửa server nhưng link xấu và lẫn với neo trong trang |
| Truyền hàm chặn qua props | Trang chính có hai form có thể sửa dở cùng lúc, một cờ chung sẽ ghi đè nhau |
