# Feature Specification: Giao diện workflow hiện đại, dễ nhìn và nhất quán

**Feature Branch**: `feat/modern-ui`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Workflow và UI/UX của frontend trình bày không được dễ nhìn lắm, hãy update workflow hiện đại hơn, ngoài ra màu header với màu background không khớp, hãy chỉnh UI/UX đẹp hơn và nhìn chuyên nghiệp hơn"

**Issue**: Không có (yêu cầu trực tiếp)

**Supersedes**: None

**Superseded by**: None

**Bản mẫu**: [mockup.html](./mockup.html), mở bằng trình duyệt. Bản mẫu là chuẩn về bố cục, màu và cách nhấn mạnh; dữ liệu trong đó là ví dụ.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Nhìn là biết việc đang ở đâu (Priority: P1)

Người dùng mở app và thấy 7 phase như một quy trình nối liền. Phase đang có góp ý và phase đang lỗi nổi bật; phase trống lùi về sau.

**Why this priority**: Đây là nội dung chính của app và là điều chủ dự án thấy khó nhìn nhất. Hiện 7 phase là 7 ô rời giống nhau, "0 góp ý" lặp lại nhiều lần.

**Independent Test**: Cho người chưa dùng app xem màn hình có một phase lỗi, họ chỉ đúng phase đó ngay.

**Acceptance Scenarios**:

1. **Given** có góp ý ở vài phase, **When** mở app, **Then** 7 phase hiện thành một đường nối liền theo thứ tự, phase có góp ý được tô nổi kèm số lượng
2. **Given** một phase có góp ý lỗi, **When** xem quy trình, **Then** phase đó có màu và chữ báo lỗi, khác với phase đang chạy
3. **Given** phase không có góp ý, **When** xem quy trình, **Then** không có chữ "0 góp ý", nhưng trình đọc màn hình vẫn đọc được số lượng
4. **Given** dùng điện thoại, **When** mở app, **Then** quy trình xếp dọc, vẫn nối liền

---

### User Story 2 - Màu sắc và bố cục nhất quán (Priority: P1)

Header, nền, nút và trạng thái cùng một bộ màu. Header gọn, nhường chỗ cho nội dung.

**Why this priority**: Chủ dự án nêu rõ header không khớp nền. Header xanh dương có từ đầu, còn nền xanh lá nhạt đến từ góp ý FB-1.

**Independent Test**: So từng màn hình với bản mẫu ở nền sáng và nền tối.

**Acceptance Scenarios**:

1. **Given** nền xanh lá nhạt của FB-1, **When** mở app, **Then** nền giữ nguyên, header và màu nhấn chuyển sang bộ xanh lá, không còn xanh dương ở header, nút hay link
2. **Given** màn hình máy tính, **When** mở app, **Then** thấy quy trình, danh sách góp ý và form gửi góp ý mà không phải cuộn qua header lớn
3. **Given** máy đặt nền tối, **When** mở app, **Then** mọi phần dùng bộ màu tối tương ứng
4. **Given** màn hình đăng nhập, **When** mở app, **Then** dùng cùng bộ màu, khung đăng nhập gọn ở giữa

---

### User Story 3 - Đọc tiến độ nhanh (Priority: P2)

Mỗi góp ý có nhãn trạng thái bằng lời dễ hiểu, thời gian tương đối và thanh tiến độ. Góp ý đã xong thu gọn.

**Why this priority**: Danh sách sẽ dài dần; người dùng cần lướt nhanh để thấy việc nào cần mình.

**Independent Test**: Với năm góp ý ở năm trạng thái, mỗi trạng thái phân biệt được bằng chữ, không chỉ bằng màu.

**Acceptance Scenarios**:

1. **Given** góp ý đang chờ người, **When** xem danh sách, **Then** nhãn nói rõ đang chờ gì, ví dụ "Chờ ra lệnh trong Slack", "Chờ người duyệt"
2. **Given** góp ý đã xong, **When** xem danh sách, **Then** hiện "Hoàn thành", không còn thanh tiến độ
3. **Given** cần thời điểm chính xác của từng phase, **When** mở chi tiết, **Then** vẫn xem được như hiện nay

---

### User Story 4 - Cấu hình không che mất việc đang xem (Priority: P2)

Admin mở cấu hình workflow hoặc config của phase trong một panel bên cạnh, đóng lại là về đúng chỗ cũ.

**Why this priority**: Hiện form đẩy toàn bộ roadmap xuống dưới. Nút "Sửa", "Tắt", "Tạo" nằm ngang hàng nên khó biết nút nào quan trọng.

**Independent Test**: Mở và đóng panel bằng chuột và bằng bàn phím; vị trí trang và nội dung đang gõ không mất ngoài ý muốn.

**Acceptance Scenarios**:

1. **Given** là admin, **When** bấm Cấu hình, Tạo workflow hoặc một phase, **Then** panel mở bên phải, trang phía sau giữ nguyên
2. **Given** panel đang mở, **When** bấm Đóng hoặc phím Escape, **Then** panel đóng, con trỏ bàn phím về nút đã mở nó
3. **Given** đã sửa mà chưa lưu, **When** đóng panel, **Then** được hỏi lại trước khi bỏ thay đổi
4. **Given** form cấu hình, **When** xem, **Then** các ô chia nhóm Slack, Hermes, AI; việc tắt workflow nằm trong panel, tách khỏi nút lưu
5. **Given** dùng điện thoại, **When** mở panel, **Then** panel chiếm toàn màn hình

### Edge Cases

- Nhiều workflow hoặc tên dài → thanh workflow cuộn ngang, không vỡ header.
- Email dài → rút gọn, vẫn xem được đủ trong menu tài khoản.
- Góp ý dài hoặc có nhiều dòng → không tràn khung.
- Đang tải, chưa có góp ý, mất kết nối → có trạng thái riêng cùng phong cách.
- Người dùng bật giảm chuyển động → không có hiệu ứng trượt.
- Panel đang mở mà session hết hạn → về màn hình đăng nhập, panel đóng.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST hiện 7 phase thành một quy trình nối liền; ngang trên màn hình rộng, dọc trên màn hình hẹp.
- **FR-002**: System MUST phân biệt phase trống, đang có góp ý và đang có lỗi bằng cả chữ lẫn màu.
- **FR-003**: Mọi màn hình MUST dùng chung một bộ màu xanh lá, giữ màu nền sáng đã chọn ở FB-1; xanh dương chỉ dùng cho trạng thái đang chạy.
- **FR-004**: Header MUST gọn một hàng trên màn hình rộng, gồm tên app, các workflow và menu tài khoản.
- **FR-005**: Danh sách góp ý và form gửi MUST nằm cạnh nhau trên màn hình rộng, xếp dọc trên màn hình hẹp.
- **FR-006**: Mỗi góp ý MUST có nhãn trạng thái bằng lời, thời gian tương đối, và chi tiết từng phase khi mở ra.
- **FR-007**: Cấu hình workflow và config phase MUST mở trong panel bên cạnh, đóng được bằng nút và bàn phím.
- **FR-008**: System MUST hỏi lại khi đóng panel có thay đổi chưa lưu.
- **FR-009**: Mỗi màn hình MUST có tối đa một nút chính nổi bật.
- **FR-010**: Chữ và thành phần tương tác MUST đạt độ tương phản WCAG AA ở cả nền sáng và nền tối, và dùng được hoàn toàn bằng bàn phím.
- **FR-011**: Mọi chức năng, quyền và dữ liệu hiện có MUST giữ nguyên.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Trên màn hình 1240×900, quy trình, ít nhất ba góp ý và toàn bộ form gửi hiện ra mà không cần cuộn.
- **SC-002**: Người mới nhìn vào chỉ ra được phase đang lỗi trong dưới 5 giây.
- **SC-003**: 100% cặp màu chữ và nền đạt tương phản tối thiểu 4,5:1.
- **SC-004**: Không có cuộn ngang ngoài ý muốn ở bề rộng từ 320 đến 1920.
- **SC-005**: Mọi việc làm được trước đợt này vẫn làm được, với số lần bấm không nhiều hơn quá một lần.

## Assumptions

- "Workflow" trong yêu cầu là phần trình bày roadmap và quản lý workflow; 7 phase và luồng xử lý không đổi.
- Giữ nền xanh lá nhạt vì chủ dự án vừa chọn ở FB-1; phần cần đổi là header.
- Giữ nền tối theo cài đặt của máy, không thêm nút chuyển.
- Không thêm thư viện giao diện, font hay icon từ bên ngoài.
- Không đổi API, nội dung tin Slack hay phần máy ảo.
