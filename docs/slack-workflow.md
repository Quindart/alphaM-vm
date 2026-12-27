# Slack hoạt động thế nào trong dự án này

Slack là nơi **nhận góp ý của khách, ra lệnh cho Hermes và nhận kết quả**. Mọi việc diễn ra trong kênh `#alpham-feedback`, mỗi góp ý là một thread có mã `FB-<số>`.

## Toàn bộ luồng

```mermaid
sequenceDiagram
    actor K as Khách
    participant A as AlphaM VM (máy ảo)
    participant S as Slack (kênh feedback)
    actor B as Bạn
    participant H as Hermes (máy ảo)
    participant G as GitHub

    K->>A: Đăng nhập Google, gửi góp ý trên web
    A->>S: Feedback Bot đăng "FB-12 · feedback mới"
    B->>S: @AlphaM Hermes fix FB-12 (trong thread)
    S->>H: Chuyển lệnh
    H->>A: Đọc nội dung FB-12
    H->>G: Sửa code, mở PR, chờ CI
    H->>S: Trả link PR và kết quả CI
    B->>G: Xem code, approve, merge
    G->>G: Build image mới
    A->>G: Kiểm tra mỗi phút, kéo image về
    A->>S: Feedback Bot báo "FB-12 đã deploy" (cùng thread)
```

Bạn chỉ làm hai việc: **ra lệnh trong Slack** và **merge PR trên GitHub**.

## Hai bot, hai nhiệm vụ

| | Feedback Bot | Hermes |
|---|---|---|
| Nhiệm vụ | Đăng góp ý mới, báo kết quả deploy | Nhận lệnh, sửa code, mở PR |
| Chiều tin | Chỉ gửi | Nhận và gửi |
| Cách kết nối | Gọi `chat.postMessage` | Socket Mode: Hermes tự nối ra Slack, máy ảo không cần mở cổng |
| Token | `xoxb-` trong `env/app.env` | `xoxb-` và `xapp-` trong `env/hermes.env` |
| Chạy ở đâu | Bên trong app alpham-vm (`alpham-api-v1/src/services/notifier.service.ts`) | Dịch vụ `hermes-gateway` |

Mặc định Hermes bỏ qua tin do bot gửi. Vì vậy góp ý mới **không** tự kích hoạt việc sửa code, phải có người ra lệnh.

## Cách dùng

| Bạn muốn | Nhắn trong thread của góp ý |
|---|---|
| Sửa một góp ý | `@AlphaM Hermes fix FB-12` |
| Sửa tiếp PR đang mở | `@AlphaM Hermes sửa tiếp FB-12: đổi nút sang màu xanh` |

- **Luôn ghi mã FB**, kể cả khi nhắn trong thread. Thiếu mã thì Hermes hỏi lại.
- Góp ý mơ hồ như "UI xấu quá" thì Hermes hỏi lại chứ không đoán. Nên nói rõ muốn sửa gì ngay trong lệnh.
- Đã có PR đang mở thì `fix` chỉ trả lại link PR đó.
- CI đỏ thì Hermes tự sửa tối đa 2 lần, sau đó dừng và báo bạn.
- Khi merge, **giữ `(FB-12)` trong tiêu đề commit**. Hệ thống dựa vào đó để biết góp ý nào đã xong; mất mã thì không có tin "đã deploy".

Hermes chỉ nghe người có trong `SLACK_ALLOWED_USERS`, ở kênh trong `SLACK_ALLOWED_CHANNELS`. Tin nhắn riêng đã bị tắt.

## Nhiều workflow

Admin tạo workflow trên web: nhập tên, channel và hai token Hermes, app thử key rồi lưu. Ô để trống dùng chung với workflow mặc định. Mỗi workflow cần một Slack app Hermes riêng; form có sẵn manifest.

- Key nằm trong database ở dạng mã hoá. Khoá là `WORKFLOW_ENCRYPTION_KEY` trong `env/app.env`: hãy sao lưu, mất khoá thì phải nhập lại key.
- Workflow mặc định được nhập từ `env/` đúng một lần. Sau đó sửa trên web; sửa key Slack, Hermes, AI trong `env/` không còn tác dụng.
- `workflow-sync` ghi cấu hình vào Hermes mỗi phút: workflow mặc định ở `~/.hermes`, workflow khác ở `~/.hermes/profiles/w<id>`. Không sửa tay các file này.
- Hermes chạy tối đa 3 lượt cùng lúc, tính chung mọi workflow. Đủ 3 lượt thì nó báo đã đạt giới hạn, hãy nhắn lại sau.

## Vì sao tin không bị mất

App không gửi thẳng lên Slack mà ghi vào bảng `outbox` trước:

1. Góp ý và tin Slack được lưu cùng lúc vào SQLite, rồi trả lời khách ngay.
2. Cứ 2 giây, app gửi các tin đang chờ.
3. Slack lỗi thì thử lại sau 5 giây, 10 giây, 20 giây... tối đa 15 phút một lần.
4. Tin đầu gửi xong, app lưu `slack_ts` của nó để tin "đã deploy" vào đúng thread.

Đổi lại, tin có thể bị gửi trùng nếu Slack đã nhận nhưng phản hồi bị mất giữa đường.

## Tin theo từng mốc và roadmap trên web

Trong thread của góp ý, Feedback Bot báo thêm: Hermes bắt đầu sửa, đã mở PR, CI thất bại, chờ người duyệt merge, đã merge, PR bị đóng, build hoặc deploy lỗi. Tin chỉ gửi khi trạng thái đổi.

Các mốc PR, CI và merge do `workflow-sync` trong máy ảo đọc từ GitHub mỗi phút, nên trễ tối đa khoảng 2 phút. Chỉ PR có nhánh `fix/FB-<số>` nằm trong chính repo này được tính. Dịch vụ này cũng gửi config GitHub và deploy vào app để admin xem ở từng phase; app chỉ giữ chúng trong RAM.

Trạng thái góp ý: `pending` (chưa lên Slack) → `notified` (đã lên Slack) → `done` (đã deploy).

## Khi có trục trặc

| Hiện tượng | Kiểm tra |
|---|---|
| Góp ý không hiện trên Slack | `./vm.sh outbox` xem tin `CHƯA GỬI`, `./vm.sh log-app` xem lỗi. `not_in_channel`: gõ `/invite @AlphaM Feedback Bot`. `invalid_auth`: token sai |
| `@AlphaM Hermes` không trả lời | `./vm.sh status` xem Hermes có `active` không, rồi `./vm.sh log-slack`. Kiểm tra Hermes đã được mời vào kênh và ID của bạn có trong `SLACK_ALLOWED_USERS` |
| Hermes nhận lệnh nhưng không ra PR | `./vm.sh log-hermes` và `./vm.sh log-error` |
| Đã merge mà chưa báo deploy | `./vm.sh prs` xem build xong chưa, `./vm.sh log-deploy` xem deploy, và tiêu đề commit có mã FB không |
| Roadmap không đổi, hoặc admin thấy "Đang chờ máy ảo gửi config" | `./vm.sh status` xem "Đồng bộ phase", rồi `./vm.sh log-sync`. App phải là bản có roadmap |
| Workflow "Đang áp dụng" quá 3 phút hoặc "Lỗi" | `./vm.sh log-sync`, rồi `./vm.sh log-slack`. Kiểm tra bot Hermes đã được mời vào channel |
| Kênh báo "Deploy bản ... thất bại" | Bản mới không qua health check, app đã quay về bản cũ. Góp ý đã merge mà chưa deploy cũng có tin lỗi trong thread |

Sửa key GitHub, Google hoặc deploy trong `env/` xong thì chạy `./vm.sh apply` để áp dụng. Lệnh này cần `deploy/` và `hermes/` không còn thay đổi chưa commit.

Cách tạo hai Slack app và lấy token: [step-setup-key.md](step-setup-key.md).
