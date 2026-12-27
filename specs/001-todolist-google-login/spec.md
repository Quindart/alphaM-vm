# Feature Specification: Todolist có đăng nhập Google và góp ý tự động thành bản sửa

**Feature Branch**: `main` (đợt dựng repo đầu tiên)

**Created**: 2026-12-23

**Status**: Approved

**Input**: User description: "Copy toàn bộ workflow của vm-slack, giữ mọi chức năng, kiến trúc theo threadly-wiki, stack React FSD và Node.js/Express MVC, lấy flow đăng nhập Google từ alphaM."

**Issue**: Không có (yêu cầu trực tiếp)

**Supersedes**: None

**Superseded by**: 002-workflow-roadmap (FR-005, FR-006, FR-007)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Đăng nhập bằng Google (Priority: P1)

Người dùng mở app, bấm "Tiếp tục với Google", chọn tài khoản và quay lại app với danh sách việc của mình.

**Why this priority**: Mọi chức năng khác đều gắn với tài khoản.

**Independent Test**: Đăng nhập, thấy email của mình, đăng xuất và quay lại màn hình đăng nhập.

**Acceptance Scenarios**:

1. **Given** chưa đăng nhập, **When** mở app, **Then** chỉ thấy màn hình đăng nhập
2. **Given** vừa xác thực ở Google, **When** quay lại app, **Then** thấy danh sách việc và email của mình
3. **Given** đã đăng nhập, **When** đăng xuất, **Then** session cũ không dùng lại được

---

### User Story 2 - Quản lý việc của mình (Priority: P1)

Người dùng thêm, đổi tên, đánh dấu xong và xoá việc trong danh sách riêng.

**Why this priority**: Chức năng chính của sản phẩm.

**Independent Test**: Hai tài khoản tạo việc, mỗi bên chỉ thấy việc của mình.

**Acceptance Scenarios**:

1. **Given** có vài việc, **When** xoá một việc, **Then** đúng việc đó biến mất
2. **Given** việc của người khác, **When** sửa hoặc xoá bằng mã của nó, **Then** nhận kết quả "không tìm thấy" và việc giữ nguyên

---

### User Story 3 - Góp ý thành bản sửa đã deploy (Priority: P1)

Người dùng gửi góp ý. Góp ý hiện ở Slack, người được phép ra lệnh cho Hermes sửa, Hermes mở PR, người duyệt merge, máy ảo tự deploy và Slack báo kết quả.

**Why this priority**: Đây là workflow cần giữ từ vm-slack.

**Independent Test**: Gửi góp ý với Slack giả, thấy tin có mã FB; báo deploy xong, thấy tin trong cùng thread.

**Acceptance Scenarios**:

1. **Given** đã đăng nhập, **When** gửi góp ý, **Then** nhận mã `FB-<số>` và kênh Slack có tin
2. **Given** Slack đang lỗi, **When** gửi góp ý, **Then** góp ý vẫn được nhận và tin được gửi lại sau
3. **Given** bản mới không khoẻ, **When** máy ảo deploy, **Then** app quay về bản cũ và kênh Slack có tin báo

### Edge Cases

- Người dùng huỷ ở màn hình Google → quay lại màn hình đăng nhập kèm thông báo.
- Link callback bị gửi cho người khác hoặc dùng lại → bị từ chối.
- Session hết hạn khi đang dùng → quay lại màn hình đăng nhập.
- Nội dung góp ý chứa mention Slack hoặc câu lệnh cho agent → chỉ hiện như văn bản, agent coi là dữ liệu.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST cho đăng nhập bằng tài khoản Google và chỉ nhận email đã xác minh.
- **FR-002**: System MUST gắn mỗi lượt đăng nhập với đúng trình duyệt đã bắt đầu; mỗi lượt dùng một lần và hết hạn sau 10 phút.
- **FR-003**: System MUST giữ session 30 ngày kể từ lần dùng gần nhất, tối đa 90 ngày, và huỷ được một session hoặc mọi session của tài khoản.
- **FR-004**: System MUST từ chối mọi thao tác ghi đến từ trang web khác.
- **FR-005**: System MUST yêu cầu đăng nhập cho việc và góp ý.
- **FR-006**: Users MUST be able to thêm, đổi tên, đánh dấu xong và xoá việc của mình; tên từ 1 đến 200 ký tự.
- **FR-007**: System MUST không cho tài khoản này xem, sửa, xoá hay biết sự tồn tại của việc thuộc tài khoản khác.
- **FR-008**: Users MUST be able to gửi góp ý từ 1 đến 2000 ký tự, tối đa 5 lần mỗi phút mỗi tài khoản, và nhận mã FB.
- **FR-009**: System MUST lưu góp ý và tin Slack cùng lúc, thử lại khi Slack lỗi với thời gian chờ giãn dần tới 15 phút.
- **FR-010**: System MUST cho Hermes đọc góp ý mà không kèm thông tin tài khoản của người gửi.
- **FR-011**: System MUST tự deploy bản mới, quay về bản cũ khi bản mới không khoẻ, và báo kết quả lên Slack đúng một lần cho mỗi góp ý.
- **FR-012**: Hermes MUST không tự merge được PR.

### Key Entities

- **User**: tài khoản Google đã đăng nhập; định danh bằng mã Google, có email và tên.
- **Session**: một lượt đăng nhập trên một trình duyệt, thuộc một User.
- **Todo**: việc cần làm, thuộc một User.
- **Feedback**: góp ý, thuộc một User; trạng thái `pending` → `notified` → `done`.
- **Outbox**: tin Slack đang chờ gửi, có thể gắn với một Feedback.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Người đã có tài khoản Google đăng nhập xong trong tối đa 3 lần bấm.
- **SC-002**: Mọi chức năng của vm-slack có mặt và có test tự động.
- **SC-003**: Một góp ý đi hết luồng tới bản đã deploy mà con người chỉ gửi góp ý, ra lệnh và duyệt PR.

## Assumptions

- Chạy song song với vm-slack, dùng Slack app, kênh, repo và máy ảo riêng.
- Chưa có tên miền: app trong máy ảo mở qua `http://localhost:5173` trên máy của chủ dự án.
- Không chuyển dữ liệu cũ của vm-slack.
- Không có vai trò admin và nhật ký thao tác như alphaM, vì chưa có màn hình nào dùng tới.
