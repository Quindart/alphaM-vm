# Research

| Quyết định | Lý do | Phương án bị loại |
|---|---|---|
| Tự viết sơ đồ | 7 node cố định, không phóng to hay chọn nhiều | React Flow: thêm một thư viện lớn cho phần nhỏ |
| Lưu ở `localStorage` | Sắp xếp là sở thích cá nhân, không đổi API | Lưu ở máy chủ |
| Kiểm tra dữ liệu đã lưu trước khi dùng | Bản cũ hoặc dữ liệu hỏng không làm vỡ trang | Tin dữ liệu đã lưu |
| Thả dây bằng `pointerup` trên node đích | Không cần tính toạ độ, test được | `elementFromPoint` |
| `<dialog>` của trình duyệt | Có sẵn giữ focus, phím Escape, nền mờ | Tự viết |
| Tooltip bằng CSS kèm `aria-description` | Không cần JavaScript, đọc được bằng trình đọc màn hình | Thuộc tính `title`: hiện chậm, không hiện khi dùng bàn phím |
| Test bố cục email của FB-2 được viết lại | Email chuyển vào menu tài khoản, chỗ cũ không còn | Giữ CSS thừa chỉ để qua test |
