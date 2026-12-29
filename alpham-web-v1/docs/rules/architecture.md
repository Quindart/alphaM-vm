# Kiến trúc frontend: Feature-Sliced Design (FSD)

Tham khảo: <https://feature-sliced.design>.

## 1. Layer

| Layer | Thư mục | Chứa gì | Có sẵn |
|---|---|---|---|
| app | `src/app/` | Khởi động, chọn màn hình theo session, style toàn cục | `app.tsx`, `main.tsx` |
| pages | `src/pages/` | Một màn hình đầy đủ | `home`, `login`, `not-found`, `feedback`, `users`, `workflows` (danh sách, tạo, sửa) |
| widgets | `src/widgets/` | Khối UI lớn, có thể tự lấy dữ liệu | `workflow-canvas`, `workflow-guide`, `workflow-list`, `workflow-tabs`, `phase-details`, `feedback-list`, `feedback-run`, `feedback-table`, `page-header`, `user-list`, `app-sidebar` |
| features | `src/features/` | Một hành động của người dùng (động từ) | `send-feedback`, `act-on-feedback`, `close-feedback`, `edit-workflow`, `sign-in`, `sign-out`, `block-user` |
| entities | `src/entities/` | Đối tượng nghiệp vụ (danh từ): kiểu, hàm gọi API | `workflow`, `feedback`, `session`, `user` |
| shared | `src/shared/` | Hạ tầng không biết nghiệp vụ | `api`, `lib`, `ui` |

### Quy tắc import

1. Chỉ import từ layer nằm dưới: `app → pages → widgets → features → entities → shared`.
2. Không import ngang giữa hai slice cùng layer. Cần kết hợp thì ghép ở layer trên.
3. Từ ngoài slice chỉ import qua `index.ts`: `@/entities/workflow`, không phải `@/entities/workflow/api/workflow-api`.
4. Trong một slice dùng đường dẫn tương đối, không đi vòng qua `index.ts` của chính nó.
5. `shared` không có slice; import theo segment: `@/shared/api`.

`npm run lint` kiểm tra cả 5 quy tắc bằng `scripts/check-layers.ts`.

## 2. Slice và segment

Slice đặt tên kebab-case. Chỉ tạo segment khi cần:

| Segment | Chứa gì |
|---|---|
| `ui/` | Component React |
| `model/` | Kiểu, state, hook nghiệp vụ |
| `api/` | Hàm gọi API |
| `lib/` | Hàm hỗ trợ chỉ slice này dùng |

## 3. Sơ đồ workflow

- `widgets/workflow-canvas/model/diagram.ts` là logic thuần, không đụng DOM. Kéo thả và dây nối chỉ đổi cách hiển thị, lưu ở `localStorage` theo workflow.
- Tên, mô tả phase, nhãn trạng thái và hành động theo trạng thái nằm ở `entities/workflow/model/labels.ts`.
- Animation dùng `motion/react`. `followReducedMotion()` tắt toàn bộ khi máy đặt giảm chuyển động; animation tự chạy bằng `animate()` với toạ độ thì kiểm tra thêm `isMotionOff()`. Trạng thái cuối phải đúng cả khi animation bị tắt.
- Nút chỉ có biểu tượng dùng `IconButton`; nút khác cần giải thích thì thêm `{...tip('…')}`.

## 4. Đặt code ở đâu

| Bạn đang viết | Đặt ở |
|---|---|
| Màn hình mới | `pages/<tên>/`; thêm đường dẫn vào `Route` và `parseRoute` ở `app/route.ts`, chọn trang trong `app/app.tsx`, thêm test ở `test/route.test.ts`; đường dẫn lạ về `pages/not-found` |
| Mục trên thanh bên (chỉ admin) | `widgets/app-sidebar` |
| Link và chuyển trang trong app | `Link` ở `shared/ui`; `navigate`, `usePath` ở `shared/lib` |
| Chặn rời trang khi form sửa dở | `useLeaveGuard`, `confirmLeave` ở `shared/lib` |
| Hàm gọi API của một đối tượng | `entities/<đối-tượng>/api/` |
| Form hoặc nút thực hiện một hành động | `features/<động-từ-danh-từ>/` |
| Khối màn hình tự lấy dữ liệu | `widgets/<tên>/` |
| Client HTTP, xử lý envelope | `shared/api/` |
| Nút, hộp thoại, biểu tượng, tooltip dùng chung | `shared/ui/` |
| Hook hoặc hàm dùng chung, không biết nghiệp vụ | `shared/lib/` |
