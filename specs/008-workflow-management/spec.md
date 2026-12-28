# Feature Specification: Quản lý danh sách workflow

**Feature Branch**: `feat/workflow-management`

**Created**: 2026-12-28

**Status**: Approved

**Input**: User description: "bổ sung thêm chức năng quản lý danh sách workflow". Đã chốt: một danh sách cho admin để xem, tạo, sửa, bật và tắt; không xoá, không sắp xếp lại.

**Issue**: Không có (yêu cầu trực tiếp)

**Supersedes**: None

**Superseded by**: None

## Clarifications

### Session 2026-12-28

- Q: Có thêm chức năng xoá workflow không? → A: Không. 003-multi-workflow FR-007 giữ nguyên, workflow không dùng thì tắt.
- Q: Có cần đổi thứ tự workflow không? → A: Không. Giữ thứ tự tạo, workflow mặc định đứng đầu.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Admin xem mọi workflow ở một chỗ (Priority: P1)

Admin mở danh sách để biết workflow nào đang chạy, đang lỗi, đã tắt và nhận bao nhiêu góp ý.

**Why this priority**: Hiện phải mở từng tab mới thấy lỗi, và không biết tab nào nhiều hay ít góp ý.

**Independent Test**: Có ba workflow ở ba trạng thái khác nhau, admin mở danh sách và thấy đủ cả ba.

**Acceptance Scenarios**:

1. **Given** là admin, **When** mở "Quản lý workflow", **Then** mỗi workflow có tên, trạng thái và số góp ý, workflow mặc định có nhãn "Mặc định" và đứng đầu
2. **Given** một workflow đang lỗi, **When** xem danh sách, **Then** thấy nội dung lỗi ngay ở dòng đó
3. **Given** đang xem danh sách, **When** bấm tên một workflow, **Then** danh sách đóng lại và sơ đồ của workflow đó hiện ra
4. **Given** không phải admin, **When** mở app, **Then** không có lối vào danh sách và không nhận được số góp ý của workflow

---

### User Story 2 - Quản lý ngay trong danh sách (Priority: P1)

Admin tạo, sửa, bật hoặc tắt bất kỳ workflow nào mà không phải chuyển sang tab của nó trước.

**Why this priority**: Đây là phần quản lý; chỉ xem thì chưa đủ.

**Independent Test**: Đang xem workflow thứ nhất, sửa và tắt workflow thứ hai từ danh sách, sơ đồ vẫn ở workflow thứ nhất.

**Acceptance Scenarios**:

1. **Given** một workflow đang bật, **When** bấm tắt ở dòng của nó, **Then** trạng thái dòng đó đổi thành "Đã tắt" và danh sách vẫn mở
2. **Given** workflow mặc định, **When** xem dòng của nó, **Then** không có nút tắt
3. **Given** bấm sửa một workflow, **When** lưu xong hoặc đóng phần sửa, **Then** quay lại danh sách, workflow đang xem không đổi
4. **Given** đang sửa dở, **When** đóng phần sửa, **Then** được hỏi trước khi bỏ thay đổi
5. **Given** bấm tạo workflow trong danh sách, **When** lưu xong, **Then** app chuyển sang workflow mới như hiện nay

### Edge Cases

- Bật hoặc tắt bị lỗi → báo lỗi ở đúng dòng đó, trạng thái giữ nguyên.
- Góp ý có từ trước khi có nhiều workflow → tính vào workflow mặc định.
- Workflow chưa có góp ý → hiện 0 góp ý.
- Tên dài hoặc màn hình hẹp → dòng tự xuống hàng, các nút vẫn bấm được.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Admin MUST xem được danh sách mọi workflow, kể cả đã tắt, gồm tên, nhãn mặc định, trạng thái, lỗi nếu có và số góp ý.
- **FR-002**: Số góp ý MUST tính mọi góp ý của workflow; góp ý không gắn workflow thuộc workflow mặc định.
- **FR-003**: Admin MUST bật và tắt được từng workflow không mặc định ngay trong danh sách.
- **FR-004**: Admin MUST mở được phần sửa của bất kỳ workflow nào từ danh sách, và quay lại danh sách khi lưu hoặc đóng.
- **FR-005**: Admin MUST mở được phần tạo workflow từ danh sách.
- **FR-006**: Admin MUST chuyển được sang xem một workflow từ danh sách.
- **FR-007**: System MUST không đưa lối vào danh sách và số góp ý của workflow cho người không phải admin.

### Key Entities

- **Workflow**: thêm số góp ý, tính lúc xem, không lưu riêng.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Admin tắt được bất kỳ workflow nào trong tối đa 2 lần bấm từ màn hình chính.
- **SC-002**: Admin thấy mọi workflow đang lỗi sau 1 lần bấm.

## Assumptions

- Số workflow ở mức vài chục nên danh sách chưa cần tìm kiếm hay phân trang.
- Nút "Tạo workflow" và "Cài đặt workflow" trên đầu trang giữ nguyên.
- Ngoài phạm vi: xoá, lưu trữ, sắp xếp, nhân bản workflow, thao tác hàng loạt.
