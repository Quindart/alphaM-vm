# Đăng nhập và session

Viết lại từ flow Go của alphaM (`backend/api/internal/auth`).

1. `GET /api/v1/auth/google/login`: tạo `state` và PKCE verifier, lưu `oauth_states` 10 phút, đặt cookie `alpham_vm_oauth`, chuyển sang Google.
2. `GET /api/v1/auth/google/callback`: `state` trên URL phải trùng cookie, rồi bị xoá khỏi database nên chỉ dùng được một lần.
3. Đổi `code` lấy ID token, xác minh chữ ký, issuer, audience và `email_verified`.
4. Tạo hoặc cập nhật user theo `google_sub` (không theo email), tạo session, đặt cookie `alpham_vm_sid`.
5. Lỗi → `/?login_error=<cancelled|invalid_state|email_not_verified|failed>`.

## Admin

- Admin là user có email nằm trong `ADMIN_EMAILS` (cách nhau bằng dấu phẩy, không phân biệt hoa thường). Google đã xác minh email lúc đăng nhập.
- Quyền được kiểm tra ở mỗi request qua `requireAdmin`, không lưu vào session hay database. Đổi danh sách rồi chạy `./vm.sh apply` là có hiệu lực, không cần đăng xuất.
- Người không phải admin nhận 404.

## Ràng buộc

- Database chỉ lưu SHA-256 của mã session. Token của Google không được lưu.
- Session gia hạn 30 ngày mỗi lần dùng, tối đa 90 ngày từ lúc tạo.
- Cookie `HttpOnly`, `SameSite=Lax`; `Secure` khi `PUBLIC_BASE_URL` là HTTPS.
- Request ghi phải có `Origin` trùng `PUBLIC_BASE_URL`; thiếu `Origin` cũng bị từ chối.
- Redirect URL gửi cho Google là `PUBLIC_BASE_URL` + `/api/v1/auth/google/callback`, phải khai báo ở Google Console.
