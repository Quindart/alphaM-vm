# AlphaM Web — chỉ dẫn cho agent

React 19, Vite, CSS thuần, `motion` cho animation. Build ra file tĩnh, `alpham-api-v1` phục vụ.

## Đọc trước mọi task

[`docs/rules/architecture.md`](docs/rules/architecture.md) — kiến trúc Feature-Sliced Design: layer, quy tắc import, đặt code ở đâu.

## Lệnh

Chạy trong thư mục này, hoặc từ root thêm `-w alpham-web-v1`.

```sh
npm run dev
npm run lint
npm test
npm run build
```

`dev` mở `http://localhost:5173` và chuyển `/api` sang API ở cổng 3000. Dùng `localhost`, không dùng `127.0.0.1`: cookie và kiểm tra Origin gắn với `localhost`. `lint` gồm kiểm tra kiểu và quy tắc import FSD. Chạy lint, test và build trước khi báo xong.

## Rule luôn áp dụng

- Import chỉ đi xuống: `app → pages → widgets → features → entities → shared`; từ ngoài slice chỉ qua `index.ts`.
- Component không gọi `fetch`. Gọi API qua `@/shared/api`; hàm của một đối tượng nghiệp vụ đặt trong `entities/<x>/api`.
- Không sửa tay `src/shared/api/api.gen.ts`. Đổi API bắt đầu từ `alpham-api-v1/api.spec.yaml`.
- Chữ hiển thị bằng tiếng Việt. Thông báo lỗi từ server hiện thẳng cho người dùng.
- Dùng biến màu trong `src/app/style.css`, không viết màu cứng. Không thêm thư viện UI, state hay styling khi chưa được duyệt.
- UI có đủ trạng thái đang tải, trống, lỗi, đang gửi; dùng được bằng bàn phím và có nhãn cho trình đọc màn hình.
- 401 ở bất kỳ request nào đưa về màn hình đăng nhập (xử lý trong `shared/api`), không xử lý lại ở từng component.
