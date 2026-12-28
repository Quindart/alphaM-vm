# Feature Specification: Module workflow có đường dẫn riêng

**Feature Branch**: `feat/workflow-module`

**Created**: 2026-12-28

**Status**: Approved

**Input**: User description: "thay vì hiện modal workflow hãy để nó là một route riêng như một module riêng. Bổ sung sidebar left nếu cần thiết."

**Issue**: Không có (yêu cầu trực tiếp)

**Supersedes**: None (các FR của 008-workflow-management giữ nguyên, chỉ đổi hộp thoại thành trang)

**Superseded by**: None

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Quản lý workflow ở trang riêng (Priority: P1)

Admin mở trang Workflow từ thanh bên trái, xem danh sách, tạo và sửa trong các trang có đường dẫn riêng.

**Why this priority**: Đây là yêu cầu chính của đợt này.

**Independent Test**: Mở thẳng `/workflows`, sửa một workflow, tải lại giữa chừng vẫn ở đúng trang sửa.

**Acceptance Scenarios**:

1. **Given** là admin, **When** bấm "Workflow" ở thanh bên, **Then** thấy danh sách như 008 tại `/workflows`, mục đó được đánh dấu là trang hiện tại
2. **Given** đang ở danh sách, **When** bấm sửa một workflow, **Then** vào `/workflows/<mã>`; lưu xong về lại danh sách
3. **Given** đang ở danh sách, **When** bấm tạo workflow, **Then** vào `/workflows/new`; lưu xong thì trang chính hiện sơ đồ workflow mới
4. **Given** đang ở danh sách, **When** bấm tên một workflow, **Then** trang chính hiện sơ đồ của workflow đó
5. **Given** đang ở trang chính, **When** bấm "Tạo workflow" hoặc "Cài đặt workflow", **Then** vào đúng trang tạo hoặc trang sửa của workflow đang xem
6. **Given** đang sửa dở, **When** chuyển sang trang khác trong app, **Then** được hỏi trước khi bỏ thay đổi

### User Story 2 - Người không phải admin (Priority: P2)

Người không phải admin thấy app như trước.

**Why this priority**: Họ chỉ có một trang nên thanh bên không có ích.

**Independent Test**: Đăng nhập bằng tài khoản thường, không thấy thanh bên; mở `/workflows` thì thấy trang không tìm thấy.

**Acceptance Scenarios**:

1. **Given** không phải admin, **When** mở app, **Then** không có thanh bên
2. **Given** không phải admin, **When** mở `/workflows` hoặc trang con, **Then** thấy "Không tìm thấy trang này"

### Edge Cases

- Mã workflow không tồn tại hoặc sai dạng → trang không tìm thấy.
- Không tải được danh sách → báo lỗi trong trang, thanh bên vẫn dùng được.
- Đang xem workflow thứ hai, sang trang Workflow rồi về trang chính → vẫn là workflow thứ hai.
- Màn hình hẹp → thanh bên thành một hàng ở trên cùng.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Danh sách, tạo và sửa workflow MUST là các trang có đường dẫn riêng, thay cho hộp thoại.
- **FR-002**: Admin MUST có thanh bên để chuyển giữa trang chính và trang Workflow, có đánh dấu trang hiện tại.
- **FR-003**: Người không phải admin MUST không thấy thanh bên và nhận trang không tìm thấy ở các đường dẫn này.
- **FR-004**: Workflow đang xem ở trang chính MUST được giữ khi chuyển qua lại giữa các trang.
- **FR-005**: Đường dẫn có mã workflow không tồn tại MUST hiện trang không tìm thấy.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Admin vào danh sách workflow sau 1 lần bấm từ trang chính.
- **SC-002**: Tải lại ở trang danh sách, tạo hoặc sửa đều vào lại đúng trang đó.

## Assumptions

- Gửi góp ý, hướng dẫn và quản lý người dùng vẫn là hộp thoại ở trang chính.
- Tải lại trang chính thì về workflow mặc định, giống hiện nay.
