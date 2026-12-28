# Implementation Plan: Module workflow có đường dẫn riêng

**Branch**: `feat/workflow-module` (nối tiếp `feat/app-routes`) | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

## Constitution Check

Đạt. Chỉ sửa web, không đổi API, không thêm dependency. Test viết trước cho từng FR.

## alpham-web-v1

- `app/route.ts`: đổi đường dẫn thành một kiểu `Route` duy nhất; `app/app.tsx` chọn trang theo kiểu đó và giữ mã workflow đang xem.
- `pages/workflows`: trang danh sách, tạo và sửa, dùng lại `widgets/workflow-list` và `features/edit-workflow`.
- `widgets/app-sidebar`: thanh bên cho admin.
- `pages/home`: bỏ ba hộp thoại tạo, sửa và danh sách.
- `app/style.css`: bố cục có thanh bên, thành một hàng ở màn hình hẹp.

## Phương án bị loại

| Phương án | Lý do |
|---|---|
| Thanh bên rộng có chữ bên cạnh biểu tượng | Lấy mất chỗ của sơ đồ rộng 1070px ở màn hình 1280px; dùng thanh hẹp, chữ dưới biểu tượng |
| Hiện thanh bên cho mọi người | Người không phải admin chỉ có một trang |
| Đưa mã workflow đang xem vào đường dẫn trang chính | Chưa có yêu cầu chia sẻ link sơ đồ |
