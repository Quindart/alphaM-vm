# Database (SQLite)

## Migration

Mảng `MIGRATIONS` trong `src/models/db.ts`. Chỉ thêm phần tử mới vào cuối, không sửa phần tử cũ. Bản app liền trước phải chạy được với database mới, vì deployer có thể quay lại image đó. Vì vậy chỉ thêm bảng hoặc cột trong cùng bản với code dùng chúng. Muốn xoá thì làm hai bước: bỏ hết code dùng bảng hoặc cột đó và deploy xong, rồi mới thêm migration xoá ở một bản sau.

## Đặt tên

`{table}_{columns}_{suffix}`:

| Loại | Hậu tố | Ví dụ |
|---|---|---|
| Unique constraint | `_key` | `users_google_sub_key` |
| Index | `_idx` | `feedback_user_id_idx` |
| Foreign key | `_fkey` | `feedback_user_id_fkey` |
| Check | `_check` | `feedback_status_check` |

- Bảng dùng `snake_case`, thời gian lưu mili giây dạng `INTEGER`.
- Khoá chính `INTEGER PRIMARY KEY AUTOINCREMENT`: mã `FB-<số>` dựa vào số này.
