# Feature Specification: Đưa kiến trúc frontend, backend và tool về đúng rule

**Feature Branch**: `refactor/architecture-cleanup`

**Created**: 2026-12-27

**Status**: Approved

**Input**: User description: "Kiểm tra kiến trúc frontend, backend và tool đang đúng chưa, chỉnh sửa lại cho đúng". Bổ sung khi duyệt: "xoá toàn bộ bảng todolist"

**Issue**: Không có (yêu cầu trực tiếp)

**Supersedes**: 002-workflow-roadmap (FR-001)

**Superseded by**: None

## User Scenarios & Testing *(mandatory)*

Người dùng của đợt này là người bảo trì repo: chủ dự án và các agent sửa code (Claude Code, Hermes). Kết quả kiểm tra kèm bằng chứng nằm ở [audit.md](./audit.md).

### User Story 1 - Code hiện có đúng rule kiến trúc (Priority: P1)

Người bảo trì mở một phần bất kỳ của backend hoặc frontend và thấy nó theo đúng rule đã viết, không có ngoại lệ ngầm.

**Why this priority**: Đây là yêu cầu chính. Agent học theo code có sẵn, nên mỗi chỗ sai sẽ được chép tiếp.

**Independent Test**: Đối chiếu từng mục trong audit.md với code sau khi sửa; app chạy như trước.

**Acceptance Scenarios**:

1. **Given** các mục sai trong audit.md, **When** đợt này hoàn thành, **Then** mỗi mục đã được sửa hoặc có lý do giữ lại được ghi rõ
2. **Given** người dùng đang dùng app, **When** nâng lên bản đã dọn, **Then** không có màn hình, tin Slack, API hay dữ liệu nào thay đổi
3. **Given** một phần xử lý nhiều việc cùng lúc, **When** người bảo trì cần sửa một việc, **Then** việc đó nằm ở một chỗ riêng, có test riêng

---

### User Story 2 - Sai kiến trúc bị chặn tự động (Priority: P1)

Khi người hoặc Hermes viết code sai rule, bước kiểm tra báo lỗi trước khi merge, nêu đúng file và rule bị vi phạm.

**Why this priority**: Không có bước chặn thì code sẽ lệch lại. Frontend đã có, backend và tool thì chưa.

**Independent Test**: Cố ý tạo từng loại vi phạm, thấy lệnh kiểm tra thất bại với thông báo đúng.

**Acceptance Scenarios**:

1. **Given** backend có một tầng gọi tắt qua tầng khác, **When** chạy kiểm tra, **Then** thất bại, nêu file và rule
2. **Given** script vận hành có lỗi mà công cụ kiểm tra script phát hiện được, **When** mở PR, **Then** CI thất bại
3. **Given** code đúng rule, **When** chạy kiểm tra, **Then** đạt mà không cần khai báo ngoại lệ

---

### User Story 3 - Tool có rule rõ ràng (Priority: P2)

Người bảo trì cần sửa phần triển khai, Hermes hoặc script vận hành biết phần nào làm gì, giá trị cấu hình lấy ở đâu, và khi nào phải áp dụng lại lên máy ảo.

**Why this priority**: Phần này chưa có rule nào, trong khi sai sót ở đây làm dừng cả hệ thống.

**Independent Test**: Một người chưa biết dự án trả lời được ba câu hỏi trên chỉ bằng cách đọc tài liệu.

**Acceptance Scenarios**:

1. **Given** cần sửa phần triển khai, **When** đọc chỉ dẫn ở root, **Then** được dẫn tới rule của tool
2. **Given** một giá trị đã có trong cấu hình, **When** script cần nó, **Then** script đọc từ cấu hình, không chép lại

### Edge Cases

- Sửa cho đúng rule mà làm đổi hành vi → không sửa trong đợt này, ghi lại để quyết định riêng.
- Rule trong tài liệu sai so với thực tế hợp lý → sửa tài liệu, không bẻ code theo.
- Bảng `todos` không còn code nào dùng từ 002 và đang trống → xoá; bản app liền trước vẫn chạy được với dữ liệu mới.
- PR của Hermes đang mở → bước kiểm tra mới không được làm nó thất bại nếu code đúng rule.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Mọi mục "Cần sửa" trong audit.md MUST được xử lý hoặc có lý do giữ lại.
- **FR-002**: Đợt này MUST không đổi hành vi người dùng thấy, API, tin Slack hay file cấu hình của người vận hành. Cấu trúc dữ liệu chỉ đổi theo FR-010.
- **FR-003**: Backend MUST có kiểm tra tự động cho quy tắc giữa các tầng, tương đương mức frontend đang có.
- **FR-004**: Script vận hành và triển khai MUST được kiểm tra tự động ở mỗi PR.
- **FR-005**: Thông báo của các kiểm tra MUST nêu file và rule bị vi phạm.
- **FR-006**: Tool MUST có tài liệu rule, được dẫn tới từ chỉ dẫn ở root.
- **FR-007**: Tài liệu kiến trúc MUST khớp với code sau khi sửa.
- **FR-008**: Mỗi giá trị cấu hình của tool MUST có đúng một nguồn.
- **FR-009**: Test hiện có MUST tiếp tục đạt mà không nới lỏng kiểm tra nào; chỉ được sửa cách gọi khi cấu trúc bên trong thay đổi.

- **FR-010**: System MUST không còn chức năng và nơi lưu trữ todo; tài khoản, góp ý và workflow giữ nguyên.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% mục "Cần sửa" trong audit.md được đóng.
- **SC-002**: Mỗi rule giữa các tầng backend có ít nhất một ví dụ vi phạm bị kiểm tra chặn lại.
- **SC-003**: Không có thay đổi nào trong hợp đồng API; cấu trúc dữ liệu chỉ bớt bảng `todos`.
- **SC-004**: Số test đạt không giảm so với trước đợt này.
- **SC-005**: Một góp ý thật đi hết 7 phase sau khi áp dụng.

## Assumptions

- "Tool" là phần triển khai, Hermes, script vận hành và CI (`deploy/`, `hermes/`, `scripts/`, `vm.sh`, `.github/workflows/`).
- "Đúng" nghĩa là đúng rule đã có trong repo. Đợt này không đổi sang kiến trúc khác (MVC và FSD giữ nguyên).
- Không thêm dependency vào hai dự án.
- Không tách file chỉ vì dài; chỉ tách khi một file làm nhiều việc không liên quan.
- Ngoài phạm vi: hàng đợi sửa, tự động sửa, workflow cho repo khác.
