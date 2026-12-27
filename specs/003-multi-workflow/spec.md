# Feature Specification: Tạo và cấu hình nhiều workflow từ UI

**Feature Branch**: `feat/multi-workflow`

**Created**: 2026-12-27

**Status**: Approved

**Input**: User description: "Bổ sung chức năng tạo workflow mới, chỉ cần nhập các API key vào UI thì Slack tự động nhận được message, tự động ăn Hermes. Lưu key vào database và có mã hoá, env chứa key mã hoá."

**Issue**: Không có (yêu cầu trực tiếp)

**Supersedes**: 002-workflow-roadmap (FR-003, FR-012, FR-014)

**Superseded by**: 006-parallel-fixes (FR-016)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tạo workflow bằng cách nhập key (Priority: P1)

Admin nhập tên, Slack channel và hai token Hermes, bấm lưu. App thử key, máy ảo tự cấu hình Hermes, workflow sẵn sàng mà admin không phải vào máy ảo.

**Why this priority**: Đây là yêu cầu chính của đợt này.

**Independent Test**: Tạo workflow với Slack giả, thấy tin chào ở đúng channel, cấu hình Hermes được sinh ra và trạng thái chuyển sang Sẵn sàng.

**Acceptance Scenarios**:

1. **Given** là admin và nhập key đúng, **When** bấm lưu, **Then** channel nhận một tin chào, workflow hiện "Đang áp dụng", rồi "Sẵn sàng" trong tối đa 3 phút
2. **Given** một key sai, **When** bấm lưu, **Then** thấy lỗi ở đúng ô đó và không có gì được lưu
3. **Given** bot chưa được mời vào channel, **When** bấm lưu, **Then** thấy hướng dẫn mời đúng bot
4. **Given** để trống các ô dùng chung, **When** lưu, **Then** workflow dùng giá trị của workflow mặc định
5. **Given** token Hermes hoặc channel đã thuộc workflow khác, **When** lưu, **Then** bị từ chối kèm tên workflow đang dùng
6. **Given** không phải admin, **When** gọi thẳng chức năng này, **Then** nhận kết quả "không tìm thấy"

---

### User Story 2 - Góp ý vào đúng workflow (Priority: P1)

Người gửi chọn loại góp ý. Góp ý vào đúng Slack channel, Hermes của channel đó nhận lệnh, và tiến độ hiện ở roadmap của workflow đó.

**Why this priority**: Workflow mới chỉ có ích khi nhận được góp ý.

**Independent Test**: Bật hai workflow, gửi mỗi loại một góp ý, thấy tin ở hai channel khác nhau và hai roadmap riêng.

**Acceptance Scenarios**:

1. **Given** có hai workflow đang bật, **When** gửi góp ý loại thứ hai, **Then** mọi tin của góp ý đó vào channel của workflow thứ hai
2. **Given** chỉ có một workflow đang bật, **When** mở form, **Then** không thấy ô chọn loại
3. **Given** có góp ý từ trước đợt này, **When** mở roadmap, **Then** chúng thuộc workflow mặc định
4. **Given** một channel đang lỗi, **When** góp ý vào workflow khác, **Then** tin của workflow khác vẫn được gửi

---

### User Story 3 - Sửa, tắt và bật lại workflow (Priority: P2)

Admin thay key hoặc model, tắt workflow không dùng và bật lại sau.

**Why this priority**: Key hết hạn hoặc bị lộ thì phải thay được ngay trên UI.

**Independent Test**: Thay token, thấy cấu hình Hermes đổi theo; tắt workflow, thấy Hermes của nó ngừng nhận lệnh.

**Acceptance Scenarios**:

1. **Given** workflow đang chạy, **When** admin đổi key hợp lệ, **Then** Hermes dùng key mới trong tối đa 3 phút, workflow khác không bị gián đoạn
2. **Given** admin tắt workflow, **When** áp dụng xong, **Then** không nhận góp ý mới và Hermes của nó không nhận lệnh; góp ý đang chạy vẫn được theo dõi
3. **Given** workflow mặc định, **When** admin mở cấu hình, **Then** sửa được key nhưng không tắt được

### Edge Cases

- Lần đầu lên bản này → key hiện có được nhập từ `env/` vào workflow mặc định đúng một lần; sau đó `env/` không ghi đè giá trị sửa trên UI.
- Thiếu hoặc sai khoá mã hoá → app vẫn chạy và báo rõ; admin nhập lại key, không ghi đè dữ liệu mã hoá cũ một cách âm thầm.
- Đổi giá trị ở workflow mặc định → workflow để trống ô đó dùng giá trị mới.
- Workflow bị tắt lúc người dùng đang mở form → gửi bị từ chối kèm lý do, nội dung đã gõ còn nguyên.
- Máy ảo chưa áp dụng được cấu hình → workflow hiện lỗi cụ thể, không lộ key.
- Hai góp ý được ra lệnh sửa cùng lúc → Hermes từ chối lệnh thứ hai và báo đang bận, để máy ảo không hết bộ nhớ.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Admin MUST tạo được workflow với tên, Slack channel, bot token và app token của Hermes.
- **FR-002**: System MUST cho để trống token bot góp ý, người được ra lệnh, nhà cung cấp AI, model và key AI; ô trống dùng giá trị của workflow mặc định.
- **FR-003**: System MUST thử key với Slack và nhà cung cấp AI trước khi lưu, báo lỗi theo từng ô, và không lưu khi có lỗi.
- **FR-004**: System MUST từ chối token Hermes hoặc channel đã thuộc workflow khác.
- **FR-005**: System MUST tự cấu hình Hermes sau khi lưu và hiện trạng thái: đang áp dụng, sẵn sàng, lỗi, đã tắt.
- **FR-006**: Áp dụng cấu hình một workflow MUST không làm gián đoạn workflow khác.
- **FR-007**: Admin MUST sửa, tắt và bật lại được workflow. Workflow mặc định không tắt được. Không có chức năng xoá.
- **FR-008**: System MUST lưu mọi key của workflow ở dạng mã hoá; khoá mã hoá chỉ nằm trong cấu hình máy chủ, không nằm trong nơi lưu trữ.
- **FR-009**: System MUST nhập key hiện có vào workflow mặc định đúng một lần.
- **FR-010**: Key GitHub và deploy MUST tiếp tục nằm trong cấu hình máy chủ, dùng chung và chỉ xem.
- **FR-011**: System MUST cho người gửi chọn loại góp ý theo tên workflow đang bật, và ẩn ô chọn khi chỉ có một.
- **FR-012**: System MUST gửi mọi tin của một góp ý vào channel của workflow chứa nó; lỗi ở một channel không chặn channel khác.
- **FR-013**: System MUST hiện roadmap, số đếm và tiến độ riêng cho từng workflow, theo quyền xem của 002 FR-009 và FR-010.
- **FR-014**: Chỉ admin MUST xem được key; System MUST không ghi key vào log, Slack, PR hay câu trả lời cho người khác.
- **FR-015**: System MUST cho sẵn manifest để admin tạo Slack app Hermes.
- **FR-016**: System MUST chỉ để một lượt sửa của Hermes chạy tại một thời điểm.

### Key Entities

- **Workflow**: tên, trạng thái bật, trạng thái áp dụng; có đúng một workflow mặc định.
- **Cấu hình workflow**: channel, người được ra lệnh, model và các key; giá trị trống nghĩa là dùng của workflow mặc định.
- **Feedback**: thuộc đúng một Workflow, không đổi sau khi gửi.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Khi đã có token, admin tạo xong workflow trong dưới 2 phút thao tác và không cần vào máy ảo.
- **SC-002**: Workflow mới hoặc vừa sửa sẵn sàng trong tối đa 3 phút.
- **SC-003**: 100% tin của góp ý vào đúng channel của workflow chứa nó.
- **SC-004**: Bản sao nơi lưu trữ không chứa key nào ở dạng đọc được.
- **SC-005**: Workflow hiện tại chạy liên tục qua lần nâng cấp, không cần nhập lại key.

## Assumptions

- Mọi workflow sửa cùng một repo, dùng chung GitHub App và luồng deploy.
- Admin tự tạo Slack app Hermes và mời bot vào channel; Slack không cho app làm thay.
- Hermes vẫn chỉ sửa khi người được phép ra lệnh, con người vẫn là bên merge.
- Mất khoá mã hoá thì phải nhập lại key; không có cách khôi phục.
