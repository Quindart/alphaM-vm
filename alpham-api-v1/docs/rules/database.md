# Database (SQLite)

## Migration

Mảng `MIGRATIONS` trong `src/models/db.ts`. Chỉ thêm phần tử mới vào cuối, không sửa phần tử cũ. Chỉ thêm bảng hoặc cột, không xoá hay đổi tên: bản app cũ phải chạy được với database mới sau khi deployer quay lại image trước.

## Đặt tên

`{table}_{columns}_{suffix}`:

| Loại | Hậu tố | Ví dụ |
|---|---|---|
| Unique constraint | `_key` | `users_google_sub_key` |
| Index | `_idx` | `todos_user_id_idx` |
| Foreign key | `_fkey` | `todos_user_id_fkey` |
| Check | `_check` | `feedback_status_check` |

- Bảng dùng `snake_case`, thời gian lưu mili giây dạng `INTEGER`.
- Khoá chính `INTEGER PRIMARY KEY AUTOINCREMENT`: mã `FB-<số>` dựa vào số này.
