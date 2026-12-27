# Implementation Plan: Sơ đồ workflow kéo thả và giao diện nhất quán

**Branch**: `feat/modern-ui` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md) | **Bản mẫu**: [mockup.html](./mockup.html)

## Summary

Chỉ đổi `alpham-web-v1`. Sơ đồ tự viết bằng SVG và pointer event, vị trí và dây nối lưu ở `localStorage`. Làm phần tĩnh trước, thêm animation bằng `motion` sau khi duyệt bản xem thử.

## Technical Context

**Language/Version**: TypeScript, React 19

**Primary Dependencies**: thêm `motion` (đã duyệt), chỉ khi làm phần animation

**Storage**: `localStorage`, khoá theo workflow

**Testing**: Vitest, Testing Library; kéo thả và bố cục kiểm bằng Chrome thật

**Constraints**: không đổi API; dùng được bằng bàn phím; nền sáng và tối

## Constitution Check

| Nguyên tắc | Kết quả |
|---|---|
| I. Simplicity | Đạt: 7 node cố định, không cần thư viện sơ đồ |
| II. No Hardcode | Đạt: màu dùng biến CSS |
| III. Generated Files | Đạt: không đụng |
| IV. No New Comments | Đạt |
| V. Project Rules Win | Đạt: FSD; thư viện mới đã được duyệt |
| VI. Test-First | Đạt: xem `tasks.md` |
| VII. Verification | Đạt: lint, test, build, chạy thử trên Chrome |

## Project Structure

```text
src/shared/ui/                    Dialog, Icon, tip()
src/shared/lib/                   thời gian tương đối
src/entities/workflow/model/      mô tả 7 phase, nhãn trạng thái
src/widgets/workflow-canvas/      sơ đồ: model/diagram.ts (thuần), use-diagram.ts, ui/
src/widgets/phase-details/        mô tả và cấu hình, thay phase-settings
src/widgets/feedback-list/        danh sách góp ý, thay workflow-roadmap
src/widgets/page-header/          header một hàng, menu tài khoản
src/features/edit-workflow/       form dùng chung cho tạo, sửa và từng node
src/pages/home/                   tải dữ liệu, ghép các khối
```

Xoá `widgets/workflow-roadmap`, `widgets/phase-settings`, `widgets/workflow-switcher`, `widgets/page-footer`.

**Structure Decision**: roadmap được tải ở trang rồi truyền xuống, vì sơ đồ và danh sách dùng chung một dữ liệu.
