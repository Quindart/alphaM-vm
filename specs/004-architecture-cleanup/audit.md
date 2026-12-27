# Kết quả kiểm tra kiến trúc

Kiểm tra ngày 2026-12-27 trên `main`, đối chiếu với `AGENTS.md`, `docs/rules/` của từng dự án và constitution.

## Đang đúng

- Backend: SQL chỉ nằm trong `models/`; service, model, integration không dùng Express; không có import vòng.
- Frontend: `check-layers` đạt; không có import vòng, không có style thừa.
- API: hai file sinh tự động khớp `api.spec.yaml`, CI có kiểm tra.
- Tài liệu: không có link hỏng.

## Cần sửa

| Mã | Phần | Vấn đề | Bằng chứng | Rule |
|---|---|---|---|---|
| B1 | Backend | Controller gọi thẳng model, bỏ qua service | `controllers/internal.controller.ts` gọi `countFeedback` | `architecture.md`: luồng controller → service → model |
| B2 | Backend | Hai kiểu nối: một số controller nhận `db` rồi truyền xuống service, số khác nhận service | `internal.controller.ts`, `feedback.controller.ts` nhận `Db` | Controller chỉ import service, view, `input.ts` |
| B3 | Backend | Một service làm nhiều việc: kiểm tra dạng, thử key, mã hoá, nhập lần đầu, kế thừa, trạng thái | `workflow-config.service.ts`, 368 dòng, gấp gần 3 lần service lớn thứ hai | Constitution I; `coding-guidelines.md` mục 2 |
| B4 | Backend | Service cấu hình workflow được tạo hai lần | `server.ts` và `routes.ts` | Dependency tạo ở `server.ts` rồi truyền xuống |
| B5 | Backend | Integration phụ thuộc kiểu của model | `integrations/google.ts` import `Identity` từ `user.model.ts` | Integration chỉ import `jose`, `fetch` |
| B6 | Backend | Không có kiểm tra tự động giữa các tầng | `npm run lint` chỉ kiểm tra kiểu | Frontend đã có `check-layers` |
| B7 | Backend | Bảng rule thiếu những import hợp lý đang dùng (`api.ts`, `errors.ts`, model gọi model, middleware) | `architecture.md` mục "Mỗi layer" | Tài liệu phải khớp code |
| F1 | Frontend | Form góp ý gọi API trực tiếp | `features/send-feedback/ui/feedback-form.tsx` gọi `api.POST` | `AGENTS.md`: hàm của đối tượng nghiệp vụ đặt trong `entities/<x>/api` |
| F2 | Frontend | Màu chữ và màu bóng viết cứng | `app/style.css`: `body`, `.card` | Dùng biến màu |
| F3 | Frontend | Test của `check-layers` còn dùng tên todo đã bỏ | `test/check-layers.test.ts` | Ví dụ phải theo slice đang có |
| T1 | Tool | Không có rule nào cho `deploy/`, `hermes/`, `scripts/` | Root `AGENTS.md` chỉ có một dòng liệt kê | Phân tầng context L1/L2 |
| T2 | Tool | Shell và Python không được kiểm tra trong CI | `ci.yml` chỉ lint TypeScript | Constitution VII |
| T3 | Tool | Tên repo viết cứng | `vm.sh`: `REPO=Quindart/alphaM-vm`, đã có `GITHUB_REPO` trong `env/github-app.env` | Constitution II |
| T4 | Tool | Một script làm hai việc: đọc GitHub và ghi cấu hình Hermes | `deploy/workflow-sync.py`, 281 dòng | Constitution I |
| T5 | Tool | Danh sách file `env` lặp hai lần trong cùng script | `deploy/vm-up.sh` | Constitution II |

B3, B4, T1, T2 và T4 phát sinh hoặc nặng thêm ở đợt 002 và 003.

## Giữ nguyên

| Mục | Lý do |
|---|---|
| Bảng `todos` trong database | Rule cấm xoá bảng, để quay lại được bản app cũ |
| Cổng 3000 xuất hiện ở nhiều file hạ tầng | Là hợp đồng cố định giữa image, compose và nginx; gom lại cần thêm bước sinh file |
| Manifest Slack của Hermes có ở `env/` và web | Hai nơi dùng khác nhau, đã có test giữ khớp |
| Test hạ tầng nằm trong `alpham-api-v1/test/` | Dùng chung bộ chạy test; tách ra phải thêm một workspace |
| `outbox.model.ts` tự mở transaction | Đã ghi là ngoại lệ trong rule |
