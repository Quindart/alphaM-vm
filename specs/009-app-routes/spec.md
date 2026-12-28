# Feature Specification: Đường dẫn riêng trong app

**Feature Branch**: `feat/app-routes`

**Created**: 2026-12-28

**Status**: Approved

**Input**: User description: "thay vì hiện modal workflow hãy để nó là một route riêng như một module riêng. Có thể tách pr cho dễ xử lý". Đợt này làm phần nền; module workflow ở đợt sau (010).

**Issue**: Không có (yêu cầu trực tiếp)

**Supersedes**: None

**Superseded by**: None

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Mở app bằng một đường dẫn bất kỳ (Priority: P1)

Người dùng tải lại trang hoặc mở một link của app và vẫn vào được app, thay vì gặp trang lỗi của máy chủ.

**Why this priority**: Module riêng chỉ dùng được khi tải lại trang và nút quay lại của trình duyệt hoạt động.

**Independent Test**: Mở một đường dẫn không có trong app, thấy thông báo của app và về được trang chính.

**Acceptance Scenarios**:

1. **Given** đã đăng nhập, **When** mở đường dẫn không tồn tại, **Then** thấy "Không tìm thấy trang này" và link về trang chính
2. **Given** đang ở trang không tìm thấy, **When** bấm link về trang chính, **Then** trang chính hiện ra mà không tải lại app, nút quay lại của trình duyệt đưa về trang trước
3. **Given** chưa đăng nhập, **When** mở bất kỳ đường dẫn nào của app, **Then** thấy màn hình đăng nhập

### User Story 2 - Không mất thay đổi khi rời trang (Priority: P1)

Người đang sửa dở được hỏi trước khi chuyển sang trang khác trong app.

**Why this priority**: Chuyển trang bằng nút quay lại rất dễ bấm nhầm.

**Independent Test**: Sửa dở cấu hình một bước rồi bấm quay lại, chọn ở lại, nội dung đã gõ còn nguyên.

**Acceptance Scenarios**:

1. **Given** có thay đổi chưa lưu, **When** bấm quay lại hoặc link trong app, **Then** được hỏi trước khi bỏ thay đổi
2. **Given** chọn ở lại, **When** hộp hỏi đóng, **Then** đường dẫn và nội dung đã gõ giữ nguyên

### Edge Cases

- Đường dẫn API hoặc nội bộ không tồn tại → vẫn trả lỗi như trước, không trả trang app, kể cả khi viết hoa.
- File tĩnh không tồn tại → vẫn trả lỗi không tìm thấy.
- Form đang sửa dở bị thu gọn hoặc đóng → không còn gì để hỏi.
- Đổi phần sau dấu `#` trong cùng trang → không hỏi, nút quay lại vẫn đúng.
- Bấm quay lại nhiều lần liên tiếp rồi chọn ở lại → đường dẫn vẫn khớp với trang đang hiện.
- Mở link bằng Ctrl, Cmd hoặc nút giữa chuột → mở tab mới như link thường.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST trả app cho mọi đường dẫn không thuộc API, nội bộ, kiểm tra sức khoẻ hay file tĩnh.
- **FR-002**: System MUST hiện trang "không tìm thấy" có link về trang chính khi đường dẫn không tồn tại trong app.
- **FR-003**: Chuyển trang trong app MUST không tải lại app, và nút quay lại, đi tới của trình duyệt MUST hoạt động.
- **FR-004**: System MUST hỏi trước khi chuyển trang làm mất thay đổi chưa lưu; chọn ở lại thì giữ nguyên đường dẫn và nội dung.
- **FR-005**: System MUST để trình duyệt hỏi trước khi tải lại, đóng tab hoặc rời app khi có thay đổi chưa lưu, và không hỏi khi không có gì để mất.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Tải lại ở bất kỳ đường dẫn nào của app đều vào lại đúng trang đó.
- **SC-002**: Không có trường hợp chuyển trang trong app nào bỏ thay đổi chưa lưu mà không hỏi.

## Assumptions

- Đăng nhập xong vẫn về trang chính, chưa quay lại đường dẫn đã mở trước đó.
- Nội dung câu hỏi khi tải lại hoặc đóng tab do trình duyệt quyết định.
