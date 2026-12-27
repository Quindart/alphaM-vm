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
| B9 | Backend | Bảng `todos` còn trong database dù code đã bỏ từ 002; đang có 0 dòng trên máy ảo | `models/db.ts` | Chủ dự án yêu cầu xoá |
| B8 | Backend | Route import `app.ts`; controller import `release.ts` và middleware (tìm thấy khi viết `check-layers`) | `routes.ts`, `internal.controller.ts`, `auth.controller.ts` | Như B2 |

B3, B4, T1, T2 và T4 phát sinh hoặc nặng thêm ở đợt 002 và 003.

## Giữ nguyên

| Mục | Lý do |
|---|---|
| Cổng 3000 xuất hiện ở nhiều file hạ tầng | Là hợp đồng cố định giữa image, compose và nginx; gom lại cần thêm bước sinh file |
| Manifest Slack của Hermes có ở `env/` và web | Hai nơi dùng khác nhau, đã có test giữ khớp |
| Test hạ tầng nằm trong `alpham-api-v1/test/` | Dùng chung bộ chạy test; tách ra phải thêm một workspace |
| `outbox.model.ts` tự mở transaction | Đã ghi là ngoại lệ trong rule |

## Kết quả

| Mã | Đã làm |
|---|---|
| B1, B2, B8 | Controller và route chỉ nhận service; `app.ts` tạo service; `cookies.ts` thành file dùng chung ở gốc `src/` |
| B3 | Tách thành `workflow-fields.ts` (dạng hợp lệ, kế thừa), `workflow-keys.ts` (thử key), `workflow-config.service.ts` (lưu, mã hoá, trạng thái) |
| B4 | Tạo một lần ở `server.ts`, dùng chung cho app và notifier |
| B5 | `google.ts` tự khai báo `GoogleAccount` |
| B6 | `alpham-api-v1/scripts/check-layers.ts`, chạy trong `npm run lint`, có test cho từng tầng |
| B7 | Viết lại bảng tầng trong `architecture.md` |
| B9 | Migration `DROP TABLE todos`; rule trong `database.md` đổi thành xoá theo hai bước |
| F1 | `entities/feedback` |
| F2 | Biến `--text`, `--shadow` |
| F3 | Đổi sang tên slice đang có |
| T1 | `docs/rules/tooling.md`, dẫn từ root `AGENTS.md` |
| T2 | `npm run lint:tools`, chạy trong job `test` của CI; đã sửa hai cảnh báo có sẵn |
| T3 | `vm.sh` đọc `GITHUB_REPO` từ `env/github-app.env` |
| T4 | `deploy/workflow_sync/` gồm năm file theo việc |
| T5 | `ENV_FILES` trong `vm-up.sh` |

Test đạt: API từ 93 lên 125, web giữ 43. `api.spec.yaml` không đổi; database chỉ bớt bảng `todos`. SC-005 (một góp ý thật đi hết 7 phase) chỉ kiểm tra được sau khi áp dụng lên máy ảo.
