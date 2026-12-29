# Feature Specification: Trang quản lý góp ý

**Feature Branch**: `feat/feedback-management`

**Created**: 2026-12-29

**Status**: Draft

**Input**: User description: "xây dựng trang quản lý feedback của dự án"

**Issue**: Không có (yêu cầu trực tiếp)

**Supersedes**: None (002-workflow-roadmap FR-010 giữ nguyên cho trang chủ)

**Superseded by**: None

## Clarifications

### Session 2026-12-29

Yêu cầu gốc không nêu chi tiết. Các mục dưới là mặc định do agent chọn, người duyệt PR xác nhận hoặc sửa.

- Q: Quản lý gồm những thao tác nào? → A: Xem, tìm, lọc, đóng và mở lại. Không xoá, không chuyển workflow.
- Q: Ai dùng được? → A: Chỉ admin, giống trang người dùng và trang workflow.
- Q: Người gửi có biết góp ý bị đóng không? → A: Có, thấy "Đã đóng" kèm lý do ở trang chủ.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Admin xem và tìm mọi góp ý (Priority: P1)

Admin mở một trang chứa góp ý của mọi workflow, biết ai gửi, đang ở bước nào, và tìm nhanh một góp ý.

**Why this priority**: Trang chủ chỉ hiện 50 góp ý mới nhất của một workflow, không có người gửi và không tìm được.

**Independent Test**: Hai người gửi góp ý vào hai workflow, admin mở trang và thấy đủ, lọc còn đúng góp ý cần tìm.

**Acceptance Scenarios**:

1. **Given** là admin, **When** mở "Quản lý góp ý", **Then** thấy mọi góp ý, mới nhất đứng đầu, kèm mã, nội dung, người gửi, workflow, trang, phiên bản app, thời điểm gửi và trạng thái
2. **Given** đang ở trang này, **When** gõ mã, một phần nội dung, tên hoặc email người gửi, **Then** danh sách chỉ còn góp ý khớp, không phân biệt hoa thường và dấu
3. **Given** đang ở trang này, **When** chọn trạng thái hoặc workflow, **Then** danh sách chỉ còn góp ý thoả mọi điều kiện đang chọn
4. **Given** không phải admin, **When** mở trang này, **Then** thấy "Không tìm thấy"

### User Story 2 - Admin đóng và mở lại góp ý (Priority: P1)

Admin đóng góp ý không làm để danh sách đang xử lý chỉ còn việc thật.

**Why this priority**: Góp ý không sửa hiện nằm mãi ở "Chờ ra lệnh".

**Independent Test**: Đóng một góp ý kèm lý do, người gửi thấy "Đã đóng" và lý do; mở lại thì góp ý trở về đang xử lý.

**Acceptance Scenarios**:

1. **Given** góp ý chưa có bản sửa đang mở, **When** admin nhập lý do và đóng, **Then** góp ý thành "Đã đóng", thread Slack có tin báo kèm lý do
2. **Given** góp ý có bản sửa đang mở, đã merge, hoặc đã deploy, **When** xem danh sách, **Then** không có nút đóng; gọi thẳng thì bị từ chối kèm lý do
3. **Given** góp ý đã đóng, **When** người gửi mở trang chủ, **Then** thấy góp ý trong nhóm "Đã đóng" kèm lý do, không tính vào số đang xử lý hay hoàn thành
4. **Given** góp ý đã đóng, **When** ra lệnh cho Hermes sửa, **Then** Hermes không bắt đầu và nói góp ý đã đóng
5. **Given** góp ý đã đóng, **When** admin mở lại, **Then** góp ý trở về đang xử lý và thread Slack có tin báo

### Edge Cases

- Đóng góp ý đã đóng hoặc mở lại góp ý đang mở → không đổi gì, không báo Slack lần hai, lý do cũ giữ nguyên.
- Lý do trống hoặc dài hơn 300 ký tự → báo lỗi, không đóng.
- Hermes đang sửa mà chưa mở bản sửa thì admin đóng → đóng được. Nếu bản sửa vẫn được mở, merge hoặc deploy sau đó, góp ý tự mở lại vì có việc thật đang chạy.
- Mở lại góp ý Hermes từng bắt đầu nhưng chưa có bản sửa → trở về "Chờ ra lệnh".
- Lý do chứa mention hoặc link Slack → hiện thành chữ thường.
- Mất kết nối khi đóng → báo lỗi, lý do đã gõ vẫn còn.
- Không có góp ý nào, hoặc không có góp ý khớp bộ lọc → hai thông báo khác nhau.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Admin MUST xem được mọi góp ý của mọi workflow, mới nhất đứng đầu, kèm nội dung, trạng thái, người gửi (tên, email), workflow, trang, phiên bản app và thời điểm gửi.
- **FR-002**: Admin MUST tìm được theo mã, nội dung, tên và email người gửi, không phân biệt hoa thường và dấu; và lọc được theo trạng thái, workflow. Các điều kiện kết hợp với nhau.
- **FR-003**: Admin MUST đóng được góp ý chưa deploy và không có bản sửa đang mở hay đã merge, kèm lý do từ 1 đến 300 ký tự. Trường hợp khác System MUST từ chối và nói rõ lý do.
- **FR-004**: Admin MUST mở lại được góp ý đã đóng.
- **FR-005**: Đóng và mở lại MUST báo một tin vào thread Slack của góp ý. Lặp lại thao tác MUST không báo trùng.
- **FR-006**: Người gửi MUST thấy góp ý của mình đã đóng kèm lý do. Góp ý đã đóng MUST không tính vào số đang xử lý ở từng bước và số hoàn thành.
- **FR-007**: Hermes MUST không bắt đầu sửa góp ý đã đóng.
- **FR-008**: System MUST tự mở lại góp ý đã đóng khi bản sửa của nó đang mở, được merge hoặc được deploy.
- **FR-009**: System MUST trả "không tìm thấy" khi người không phải admin dùng chức năng này.
- **FR-010**: Thông tin người gửi MUST không xuất hiện ở trang chủ, log, Slack, PR hay dữ liệu gửi cho Hermes.

### Key Entities

- **Góp ý**: thêm việc đóng gồm thời điểm và lý do, trống khi góp ý đang mở. Góp ý đã đóng không bao giờ có bản sửa đang mở, đã merge hay đã deploy.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Admin tìm được một góp ý bất kỳ theo mã trong một lần gõ, không cần đổi workflow.
- **SC-002**: Đóng một góp ý trong tối đa 2 lần bấm và một lần nhập lý do, tính từ trang quản lý.
- **SC-003**: Người không phải admin không đọc được góp ý hay thông tin của người khác.

## Assumptions

- Số góp ý ở mức vài trăm nên tải hết một lần và lọc ngay trên trình duyệt, chưa cần phân trang.
- Hermes cần chạy lại cài đặt trên máy ảo để nhận lệnh `fb` mới. Trước đó Hermes vẫn có thể sửa góp ý đã đóng, và FR-008 giữ trạng thái đúng.
- Ngoài phạm vi: xoá, sửa nội dung, chuyển workflow, gán người xử lý, nhật ký ai đã đóng.
