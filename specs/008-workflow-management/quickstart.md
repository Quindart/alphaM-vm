# Quickstart: Quản lý danh sách workflow

1. `npm run fake`, `npm run dev`, `npm run dev:web`, mở `http://localhost:5173`, đăng nhập `an@example.com`.
2. Bấm "Quản lý workflow". Workflow mặc định đứng đầu, có nhãn "Mặc định", không có nút tắt.
3. Bấm "Tạo workflow", nhập key giả, lưu. App chuyển sang workflow mới.
4. Mở lại danh sách, tắt workflow mới: dòng đó hiện "Đã tắt", danh sách vẫn mở. Bật lại.
5. Bấm "Sửa", gõ tên khác rồi đóng: được hỏi. Lưu: quay lại danh sách với tên mới.
6. Gửi một góp ý, mở lại danh sách: số góp ý tăng 1.
7. Đăng nhập `binh@example.com` ở cửa sổ ẩn danh: không có nút "Quản lý workflow", `GET /api/v1/workflows` trả `feedbackCount: null`.
