# Data Model

## `workflows` (bảng mới)

| Cột | Ý nghĩa |
|---|---|
| `id` | Dòng 1 là workflow mặc định, do migration tạo |
| `name` | 1–40 ký tự, không trùng |
| `enabled` | Mặc định luôn là 1 với dòng 1 |
| `config` | Khối mã hoá; NULL khi workflow mặc định chưa được nhập |
| `applied_revision`, `apply_error` | Máy ảo báo lại |
| `created_at`, `updated_at` | mili giây |

`feedback.workflow_id` (cột mới, NULL): NULL là workflow mặc định, gồm góp ý cũ và góp ý do bản app cũ ghi.

## Cấu hình trong khối mã hoá

| Trường | Dạng hợp lệ | Để trống |
|---|---|---|
| `channelId` | `^[CG][A-Z0-9]+$` | không |
| `hermesBotToken` | `^xoxb-\S+$` | không |
| `hermesAppToken` | `^xapp-\S+$` | không |
| `feedbackBotToken` | `^xoxb-\S+$`, khác `hermesBotToken` | kế thừa |
| `allowedUsers` | `^[UW][A-Z0-9]+(,[UW][A-Z0-9]+)*$` | kế thừa |
| `provider`, `model`, `apiKey` | `anthropic`, `openrouter`, `openai`; `^[\w./:-]+$`; `^\S+$` | kế thừa cả nhóm |

Workflow mặc định không được để trống ô nào.

## Trạng thái áp dụng

`disabled` nếu đang tắt; `pending` nếu `applied_revision` khác revision hiện tại; `failed` nếu có `apply_error`; còn lại là `ready`. Không giải mã được: `failed`.
