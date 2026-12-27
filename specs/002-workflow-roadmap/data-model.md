# Data Model

## `feedback_progress` (bảng mới)

Một dòng cho mỗi góp ý đã có ít nhất một sự kiện. Thời gian là mili giây, tính lúc app biết sự kiện.

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| `feedback_id` | INTEGER PK, FK `feedback(id)` | |
| `hermes_started_at` | INTEGER | Lần `fb start` đầu tiên |
| `pr_number`, `pr_url` | INTEGER, TEXT | PR mới nhất của góp ý |
| `pr_state` | `open`, `closed`, `merged` | |
| `pr_opened_at`, `pr_closed_at` | INTEGER | Lúc thấy PR mở; lúc thấy PR đóng hoặc merge |
| `ci`, `ci_at` | `running`, `success`, `failure` | |
| `release`, `release_at` | `running`, `failure` | Build hoặc deploy sau khi merge |
| `deployed_at` | INTEGER | |

Bảng `todos` giữ nguyên, không còn code nào đọc.

## Quy tắc nhận sự kiện

- Góp ý đã `done`, hoặc không tồn tại: bỏ qua.
- PR có số nhỏ hơn PR đang lưu: bỏ qua. PR số lớn hơn: thay PR cũ, xoá kết quả CI cũ.
- `merged` là cuối cùng, không quay về `open` hay `closed`.
- `ci` hoặc `build` không rõ (`null`): giữ giá trị cũ.
- `build: success`: không đổi gì, chờ deployer báo.
- Deploy thất bại: mọi góp ý đã merge chưa deploy chuyển `release = failure`.

## Suy ra phase

| Phase | done | running | failed | stopped |
|---|---|---|---|---|
| `received` | luôn luôn | | | |
| `notified` | tin đầu đã gửi | tin đầu chưa gửi | | |
| `fix` | có PR hoặc đã deploy | Hermes đã bắt đầu | | |
| `checks` | CI xanh, đã merge hoặc đã deploy | PR mở, CI chưa xong | CI đỏ | PR đóng khi CI chưa xong |
| `review` | đã merge hoặc đã deploy | PR mở, CI xanh | | PR đóng |
| `deploy` | đã deploy | đã merge | build hoặc deploy lỗi | |
| `result` | đã deploy, không còn tin chờ gửi | đã deploy, còn tin chờ gửi | | |

Không khớp cột nào thì là `waiting`. Phase hiện tại là phase xa nhất khác `waiting`; phase đó đã `done` thì lấy phase kế tiếp. Xong cả 7 phase thì không có phase hiện tại.

## Trong RAM

- **Config**: danh sách `{phase, name, value, secret}` của snapshot mới nhất và thời điểm nhận.
- **Thời điểm đọc GitHub thành công gần nhất.**
