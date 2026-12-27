# Implementation Plan: Hermes sửa nhiều góp ý cùng lúc

**Branch**: `feat/parallel-fixes` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Đổi `max_concurrent_sessions` từ 1 lên 3 và tăng máy ảo lên 8 GB RAM, 4 CPU. Mỗi lượt đã có sandbox và bản clone riêng nên không cần đổi gì thêm.

## Constitution Check

Đạt: một giá trị cấu hình, không thêm thành phần. Test sửa trước trong `alpham-api-v1/test/workflow-sync.test.ts`.

## Tool

- `hermes/config.yaml`: `max_concurrent_sessions: 3`. `workflow_sync` ghi giá trị này vào mọi profile; Hermes đọc ở profile mặc định.
- `deploy/vm-up.sh`: máy ảo mới có 8 GB RAM, 4 CPU. Máy ảo đang có: `multipass stop`, `multipass set local.alpham-vm.memory=8G` và `local.alpham-vm.cpus=4`, `multipass start`.

## alpham-web-v1

- `src/entities/workflow/model/labels.ts`: sửa câu báo bận ở bước Hermes sửa.

## Phương án bị loại

| Phương án | Lý do |
|---|---|
| Giữ máy ảo 4 GB | Ba lượt dùng hết mức cần 6 GB; máy ảo không có swap nên app có thể bị tắt |
| Bỏ giới hạn | Không chặn được trường hợp hết bộ nhớ hoặc tốn credit ngoài ý muốn |
