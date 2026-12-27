# Contracts

Nguồn chuẩn là [`api.spec.yaml`](../../../alpham-api-v1/api.spec.yaml).

| Endpoint | Ai gọi | Kết quả |
|---|---|---|
| `GET /api/v1/session` | Người đã đăng nhập | Thêm `isAdmin` |
| `GET /api/v1/workflow` | Người đã đăng nhập | `updatedAt`, số góp ý từng phase, `completed`, 50 góp ý mới nhất kèm 7 phase |
| `GET /api/v1/workflow-phases/{phase}/settings` | Admin; người khác nhận 404 | `syncedAt` (null: chưa nhận config), `settings`; kèm `Cache-Control: no-store` |
| `POST /internal/feedback/{id}/fixes` | Hermes token | 204, Hermes bắt đầu sửa |
| `POST /internal/workflow-snapshots` | Deployer token | 204 |

Bỏ `/api/v1/todos` và `/api/v1/todos/{id}`.

## Snapshot

```json
{
  "settings": [{ "phase": "notified", "name": "SLACK_FEEDBACK_CHANNEL_ID", "value": "C1", "secret": false }],
  "pulls": [{ "feedbackId": 1, "number": 7, "url": "https://github.com/o/r/pull/7", "state": "open", "ci": "running", "build": null }]
}
```

`pulls` là `null` khi không đọc được GitHub.
