# Implementation Plan: Đưa kiến trúc frontend, backend và tool về đúng rule

**Branch**: `refactor/architecture-cleanup` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md) | **Audit**: [audit.md](./audit.md)

## Summary

Nối lại backend để controller và route chỉ biết service, tách service cấu hình workflow, thêm `check-layers` cho backend. Frontend sửa ba điểm nhỏ. Tool có rule riêng, được kiểm tra trong CI, và tách script đồng bộ theo việc.

## Technical Context

**Language/Version**: TypeScript trên Node.js 24, Python 3, Bash

**Primary Dependencies**: không thêm vào hai dự án; CI dùng `shellcheck`

**Storage**: không đổi

**Testing**: `node --test`, Vitest; test hiện có là lưới an toàn

**Target Platform**: như 003

**Project Type**: web app và script hạ tầng

**Performance Goals**: không đổi

**Constraints**: không đổi hành vi; `npm run lint` phải chạy được trong sandbox của Hermes, nơi không có `shellcheck`

**Scale/Scope**: 16 mục trong audit.md

## Constitution Check

| Nguyên tắc | Kết quả |
|---|---|
| I. Simplicity | Đạt: chỉ tách file làm nhiều việc; không thêm tầng mới |
| II. No Hardcode | Đạt: T3, T5 bỏ giá trị lặp |
| III. Generated Files | Đạt: không đổi `api.spec.yaml` |
| IV. No New Comments | Đạt |
| V. Project Rules Win | Đạt: mục tiêu của đợt này |
| VI. Test-First | Đạt: test của kiểm tra tầng viết trước; phần dọn dẹp dựa vào test sẵn có |
| VII. Verification | Đạt: lint, test, build, `lint:tools`, chạy thử trên máy ảo |

## alpham-api-v1

```text
scripts/check-layers.ts                  kiểm tra tầng, chạy trong npm run lint          B6
src/cookies.ts                           chuyển từ middlewares/, dùng chung với controller
src/app.ts                               tạo service rồi truyền vào route               B2, B4
src/server.ts                            tạo service cấu hình một lần, dùng chung        B4
src/routes/routes.ts                     chỉ nhận service
src/controllers/{internal,feedback}.controller.ts   nhận service, không nhận Db         B1, B2
src/services/feedback-text.ts            mã FB và câu chữ Slack dùng chung
src/services/feedback.service.ts         thêm createFeedbackService                     B1, B2
src/services/workflow-fields.ts          dạng hợp lệ, đọc input, kế thừa, đọc từ env    B3
src/services/workflow-keys.ts            thử key với Slack và nhà cung cấp AI           B3
src/services/workflow-config.service.ts  lưu, mã hoá, trạng thái                        B3
src/integrations/google.ts               tự khai báo kiểu trả về                        B5
docs/rules/architecture.md                                                              B7
```

## alpham-web-v1

```text
src/entities/feedback/                   hàm gửi góp ý                                  F1
src/app/style.css                        biến --text, --shadow                          F2
test/check-layers.test.ts                                                               F3
```

## Tool

```text
docs/rules/tooling.md                    rule của deploy/, hermes/, scripts/, CI        T1
scripts/lint-tools.sh                    shellcheck và biên dịch Python                 T2
.github/workflows/ci.yml                 chạy lint-tools trong job test bắt buộc        T2
vm.sh                                    đọc GITHUB_REPO từ env                         T3
deploy/workflow_sync/                    common, github, hermes, __main__               T4
deploy/vm-up.sh                          một danh sách ENV_FILES                        T5
```

**Structure Decision**: giữ nguyên MVC, FSD và cách chia thư mục gốc.
