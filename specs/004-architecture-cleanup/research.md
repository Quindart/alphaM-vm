# Research

| Quyết định | Lý do | Phương án bị loại |
|---|---|---|
| `check-layers` riêng cho backend | Rule khác FSD: theo cặp tầng, không có slice | Dùng chung script với web: phải tham số hoá, khó đọc hơn |
| Kiểm tra cả `import type` | Kiểu từ tầng cấm cũng là phụ thuộc | Bỏ qua kiểu: B2 và B5 sẽ lọt |
| `app.ts` tạo service, `routes.ts` chỉ nhận service | Route không cần biết database | Route tự tạo service như hiện nay |
| `cookies.ts` chuyển ra gốc `src/`, cạnh `errors.ts` | Controller và middleware cùng dùng; tránh khai báo ngoại lệ | Cho controller import middleware |
| `google.ts` tự khai báo kiểu kết quả | Integration không phụ thuộc bảng dữ liệu | Cho integration import model |
| `lint:tools` tách khỏi `npm run lint` | Sandbox Hermes không có `shellcheck`; `fb` chạy `npm run lint` trước khi push | Gộp chung: Hermes không push được |
| `lint:tools` chạy trong job `test` | Job này đang bắt buộc để merge | Job mới: không chặn merge cho tới khi sửa branch protection |
| `workflow_sync` là thư mục chạy được bằng `python3 <thư mục>` | Không cần cài gói, không đổi cách triển khai | Nhiều file rời trong `deploy/` |
