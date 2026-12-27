# Contracts

Nguồn chuẩn là [`api.spec.yaml`](../../../alpham-api-v1/api.spec.yaml).

| Endpoint | Ai gọi | Ghi chú |
|---|---|---|
| `GET /api/v1/workflows` | Người đã đăng nhập | Admin thấy tất cả kèm trạng thái; người khác thấy workflow đang bật hoặc có góp ý của mình |
| `POST /api/v1/workflows` | Admin | 201; lỗi 400 kèm `error.fields` |
| `GET /api/v1/workflows/{id}` | Admin | Cấu hình nguyên giá trị, ô kế thừa để trống |
| `PATCH /api/v1/workflows/{id}` | Admin | Chỉ gửi trường cần đổi, gồm `enabled` |
| `GET /api/v1/workflows/{id}/roadmap` | Người đã đăng nhập | Thay `GET /api/v1/workflow` |
| `GET /api/v1/workflows/{id}/phases/{phase}/settings` | Admin | Thay `GET /api/v1/workflow-phases/{phase}/settings` |
| `POST /api/v1/feedback` | Người đã đăng nhập | Thêm `workflowId`, thiếu thì vào workflow mặc định |
| `GET /internal/workflow-configs` | Deployer token | Cấu hình đã kế thừa, kèm `revision` |
| `POST /internal/workflow-snapshots` | Deployer token | Thêm `workflows: [{id, revision, error}]`, không bắt buộc |
