# Feature Specification: Quản lý người dùng

**Feature Branch**: `feat/user-management`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "bổ sung thêm chức năng quản lý người dùng". Đã chốt: xem danh sách, khoá và mở khoá; app vẫn mở cho mọi tài khoản Google đã xác minh; admin vẫn chỉ khai báo ở cấu hình máy chủ.

**Issue**: Không có (yêu cầu trực tiếp)

**Supersedes**: None

**Superseded by**: None

## Clarifications

### Session 2026-12-28

- Q: Ngoài danh sách, admin cần làm được gì? → A: Khoá và mở khoá. Không có đăng xuất từ xa riêng, không cấp quyền admin trong app.
- Q: Ai được vào app? → A: Mở như hiện nay, admin khoá từng người khi cần.
- Q: Nguồn quyền admin? → A: Giữ nguyên danh sách trong cấu hình máy chủ. Màn hình chỉ hiện nhãn, admin không bị khoá được.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Admin xem ai đang dùng app (Priority: P1)

Admin mở danh sách người dùng để biết ai đã đăng nhập, lần cuối khi nào và đã gửi bao nhiêu góp ý.

**Why this priority**: Hiện không có cách nào biết ai đang dùng app nếu không vào máy ảo. Khoá cũng cần danh sách này.

**Independent Test**: Hai người đăng nhập, admin mở danh sách và thấy đúng hai người.

**Acceptance Scenarios**:

1. **Given** là admin, **When** mở "Quản lý người dùng", **Then** thấy tên, email, lần đăng nhập cuối, số góp ý của từng người, người đăng nhập gần nhất đứng đầu
2. **Given** một người có email trong danh sách admin, **When** xem danh sách, **Then** người đó có nhãn "Admin"
3. **Given** không phải admin, **When** mở app, **Then** không có lối vào; gọi thẳng chức năng này thì nhận kết quả "không tìm thấy"

### User Story 2 - Admin khoá và mở khoá một người (Priority: P1)

Admin khoá người gửi góp ý phá hoại, và mở khoá khi cần.

**Why this priority**: App mở cho mọi tài khoản Google nên cần cách chặn từng người.

**Independent Test**: Khoá một người đang đăng nhập, thao tác tiếp theo của họ bị đưa về màn hình đăng nhập và họ không vào lại được.

**Acceptance Scenarios**:

1. **Given** một người đang đăng nhập ở nhiều thiết bị, **When** admin khoá họ, **Then** mọi phiên của họ hết hiệu lực ngay và danh sách hiện nhãn "Đã khoá"
2. **Given** người đã bị khoá, **When** đăng nhập lại, **Then** không vào được và thấy thông báo tài khoản đã bị khoá
3. **Given** người đã bị khoá, **When** admin mở khoá, **Then** họ đăng nhập lại được và thấy góp ý cũ của mình
4. **Given** một người là admin, **When** có yêu cầu khoá họ, **Then** hệ thống từ chối kèm lý do
5. **Given** admin bấm khoá, **When** chưa xác nhận, **Then** chưa có gì thay đổi

### Edge Cases

- Khoá người đã khoá hoặc mở khoá người đang hoạt động → kết quả không đổi, không báo lỗi.
- Người bị khoá có góp ý đang xử lý → góp ý vẫn chạy tiếp và admin vẫn thấy.
- Người bị khoá đang ở giữa lượt đăng nhập → lượt đó bị từ chối.
- Người bị khoá thử đăng nhập → lần đăng nhập cuối trong danh sách không đổi.
- Người bị khoá sau đó được thêm vào danh sách admin → vẫn bị khoá cho tới khi một admin khác mở khoá.
- Mất kết nối khi khoá → báo lỗi, trạng thái trong danh sách giữ nguyên.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Admin MUST xem được danh sách mọi tài khoản gồm tên, email, lần đăng nhập cuối, số góp ý, có phải admin và có bị khoá hay không, người đăng nhập gần nhất đứng đầu.
- **FR-002**: Admin MUST khoá và mở khoá được một tài khoản không phải admin.
- **FR-003**: Khi một tài khoản bị khoá, System MUST huỷ mọi phiên của tài khoản đó ngay. Mở khoá không khôi phục phiên cũ.
- **FR-004**: System MUST từ chối đăng nhập của tài khoản bị khoá và nói rõ lý do.
- **FR-005**: System MUST từ chối khoá tài khoản admin và nói rõ lý do.
- **FR-006**: System MUST trả "không tìm thấy" khi người không phải admin dùng chức năng này.
- **FR-007**: Khoá MUST không xoá hay đổi góp ý của tài khoản đó.
- **FR-008**: Giao diện MUST hỏi lại trước khi khoá, và nêu hậu quả.
- **FR-009**: Thông tin tài khoản MUST không xuất hiện trong log, Slack, PR hay dữ liệu gửi cho Hermes.

### Key Entities

- **Tài khoản**: người đã đăng nhập ít nhất một lần; thêm thời điểm bị khoá, trống nếu đang hoạt động.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Admin khoá được một người trong tối đa 3 lần bấm từ màn hình chính.
- **SC-002**: Yêu cầu đầu tiên của người bị khoá sau khi khoá đã bị từ chối.
- **SC-003**: Người không phải admin không đọc được dữ liệu của tài khoản nào khác.

## Assumptions

- Số tài khoản ở mức vài trăm nên danh sách chưa cần tìm kiếm hay phân trang.
- Danh sách góp ý vẫn không hiện người gửi (002-workflow-roadmap FR-010 giữ nguyên).
- Ngoài phạm vi: xoá tài khoản, mời hoặc duyệt người mới, nhật ký khoá, cấp quyền admin trong app.
- Người bị khoá vẫn có thể tạo tài khoản Google khác để vào, vì app mở cho mọi người.
