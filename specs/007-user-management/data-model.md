# Data Model: Quản lý người dùng

## users

| Cột | Kiểu | Ghi chú |
|---|---|---|
| `blocked_at` | `INTEGER` | Mới. Mili giây lúc khoá, `NULL` là đang hoạt động |

Chuyển trạng thái: đang hoạt động → khoá (xoá mọi session trong cùng transaction) → đang hoạt động. Lặp lại một bước không đổi gì, `blocked_at` giữ thời điểm khoá đầu tiên.

## UserAccount (API)

`id`, `name`, `email`, `isAdmin`, `blocked`, `lastLoginAt` (date-time), `feedbackCount`. `isAdmin` tính từ `ADMIN_EMAILS` lúc trả lời, không lưu.
