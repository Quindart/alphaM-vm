# Feature Specification: Roadmap workflow góp ý và quyền admin

**Feature Branch**: `feat/workflow-roadmap`

**Created**: 2026-12-27

**Status**: Approved

**Input**: User description: "Bỏ toàn bộ flow todo, thay bằng flow cấu hình workflow. Xem được config và API key ở mỗi phase, key hiện nguyên giá trị. Hiển thị roadmap toàn bộ phase, gửi thông báo Slack, phase tự cập nhật. Tài khoản của chủ dự án là admin."

**Issue**: Không có (yêu cầu trực tiếp)

**Supersedes**: 001-todolist-google-login (FR-005, FR-006, FR-007)

**Superseded by**: 003-multi-workflow (FR-003, FR-012, FR-014), 004-architecture-cleanup (FR-001)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Theo dõi góp ý trên roadmap (Priority: P1)

Người đã đăng nhập mở app và thấy roadmap 7 phase thay cho danh sách việc. Họ gửi góp ý rồi theo dõi góp ý đó đi qua từng phase mà không phải hỏi ai. Admin theo dõi được mọi góp ý.

Bảy phase theo thứ tự: Nhận góp ý, Báo Slack, Hermes sửa, PR và CI, Duyệt merge, Build và deploy, Báo kết quả.

**Why this priority**: Đây là màn hình chính mới của sản phẩm; hai story còn lại dựa vào nó.

**Independent Test**: Gửi một góp ý, giả lập từng mốc của luồng và thấy góp ý chuyển đúng phase trên roadmap.

**Acceptance Scenarios**:

1. **Given** đã đăng nhập, **When** mở app, **Then** thấy đủ 7 phase đúng thứ tự, form góp ý, và không còn chức năng todo nào
2. **Given** vừa gửi góp ý, **When** Slack nhận được tin, **Then** góp ý chuyển sang chờ ở phase Hermes sửa
3. **Given** PR của góp ý đang mở, **When** CI thất bại, **Then** phase PR và CI hiện trạng thái lỗi; CI chạy lại thành công thì góp ý chuyển sang chờ duyệt merge
4. **Given** PR đã được merge, **When** bản mới deploy xong và tin kết quả đã gửi, **Then** cả 7 phase hiện là xong
5. **Given** hai người dùng thường đều có góp ý, **When** mỗi người mở roadmap, **Then** mỗi người chỉ thấy góp ý và số đếm của mình
6. **Given** admin mở roadmap, **When** có góp ý của nhiều người, **Then** admin thấy tất cả nhưng không thấy thông tin tài khoản người gửi

---

### User Story 2 - Nhận thông báo từng mốc trong Slack (Priority: P2)

Chủ dự án theo dõi tiến độ ngay trong thread Slack của góp ý, không cần mở app.

**Why this priority**: Giúp chủ dự án biết lúc nào cần duyệt hoặc xử lý lỗi; roadmap vẫn dùng được khi chưa có phần này.

**Independent Test**: Giả lập lần lượt từng mốc với Slack giả, thấy mỗi mốc có đúng một tin trong đúng thread.

**Acceptance Scenarios**:

1. **Given** góp ý đã có tin trong Slack, **When** Hermes bắt đầu sửa, PR được mở, CI thất bại, PR chờ duyệt, PR được merge hoặc bị đóng, **Then** thread của góp ý có một tin cho mốc đó
2. **Given** một mốc đã được báo, **When** hệ thống đọc lại cùng trạng thái, **Then** không có tin trùng
3. **Given** Slack đang lỗi, **When** góp ý đạt mốc mới, **Then** roadmap vẫn cập nhật và tin được gửi lại sau

---

### User Story 3 - Admin xem config và key từng phase (Priority: P2)

Admin chọn một phase trên roadmap và xem config cùng API key mà phase đó đang dùng, nguyên giá trị, có thể sao chép.

**Why this priority**: Giúp admin kiểm tra cấu hình mà không phải vào máy ảo; là nền cho việc sửa cấu hình ở đợt sau.

**Independent Test**: Đăng nhập bằng tài khoản admin và tài khoản thường, chỉ admin xem được config.

**Acceptance Scenarios**:

1. **Given** là admin, **When** chọn một phase, **Then** thấy tên và giá trị đầy đủ của từng config và key phase đó đang dùng
2. **Given** là admin, **When** chọn phase không có config, **Then** thấy thông báo phase này không cần cấu hình
3. **Given** không phải admin, **When** mở roadmap, **Then** không có lối vào config; gọi thẳng tới nó thì nhận kết quả "không tìm thấy"
4. **Given** app vừa khởi động lại, **When** admin mở chi tiết phase, **Then** thấy thông báo đang chờ cấu hình, và giá trị hiện ra trong tối đa 2 phút

### Edge Cases

- Người tự mở PR cho góp ý mà không qua Hermes → phase Hermes sửa được tính là xong.
- PR bị đóng không merge → phase Duyệt merge hiện "đã dừng"; mở lại PR hoặc mở PR mới cho cùng góp ý thì quay về phase PR và CI.
- Deploy thất bại → góp ý đã merge nhưng chưa deploy hiện lỗi ở phase Build và deploy; lần deploy thành công sau đó làm chúng hoàn thành.
- PR từ fork của người lạ dùng tên nhánh `fix/FB-<số>` → không được tính.
- Dữ liệu trạng thái đến trễ hoặc sai thứ tự → góp ý không lùi phase.
- Không đọc được trạng thái từ GitHub → giữ trạng thái cũ và hiện thời điểm cập nhật cuối.
- Email bị gỡ khỏi danh sách admin → mất quyền sau khi app nhận cấu hình mới, không cần đăng xuất.
- Chưa cấu hình admin nào → app vẫn chạy, không ai xem được config.
- Chưa có góp ý nào → roadmap vẫn hiện 7 phase, kèm trạng thái trống.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST bỏ mọi chức năng todo khỏi giao diện và API; dữ liệu todo cũ được giữ nguyên trong nơi lưu trữ.
- **FR-002**: System MUST yêu cầu đăng nhập để xem roadmap, gửi và theo dõi góp ý.
- **FR-003**: System MUST hiện 7 phase đúng thứ tự, kèm số góp ý đang ở từng phase trong phạm vi người xem được phép thấy.
- **FR-004**: System MUST hiện cho mỗi góp ý mã FB, nội dung, trạng thái từng phase (chờ, đang chạy, xong, lỗi, đã dừng), thời điểm đạt mốc và link PR nếu có.
- **FR-005**: System MUST tự cập nhật trạng thái phase theo sự kiện thật của Slack, Hermes, GitHub và deployer; không cần thao tác tay.
- **FR-006**: System MUST không để góp ý lùi phase, trừ khi PR đã đóng được mở lại hoặc thay bằng PR mới, hoặc CI chạy lại trên PR đang mở.
- **FR-007**: System MUST tự làm mới roadmap đang mở và hiện thời điểm cập nhật cuối.
- **FR-008**: System MUST gửi đúng một tin vào thread Slack của góp ý cho mỗi mốc: Hermes bắt đầu, PR mở, CI thất bại, chờ duyệt, đã merge, PR bị đóng, deploy lỗi. Tin "đã deploy" tiếp tục theo 001 FR-011.
- **FR-009**: Người dùng thường MUST chỉ thấy góp ý của mình và không biết được sự tồn tại của góp ý khác.
- **FR-010**: Admin MUST thấy mọi góp ý, không kèm thông tin tài khoản người gửi.
- **FR-011**: System MUST xác định admin theo danh sách email trong cấu hình máy chủ, so với email Google đã xác minh, và kiểm tra lại ở mỗi yêu cầu.
- **FR-012**: Admin MUST xem và sao chép được config và API key của từng phase ở nguyên giá trị; đợt này không sửa được.
- **FR-013**: System MUST trả "không tìm thấy" khi người không phải admin yêu cầu config.
- **FR-014**: System MUST không lưu lâu dài config và key nhận về, không ghi chúng vào log, và không đưa chúng vào Slack, PR, Hermes hay câu trả lời cho người không phải admin.
- **FR-015**: System MUST không cho Hermes đọc config hoặc tự báo các mốc PR, CI, merge và deploy.
- **FR-016**: System MUST tính góp ý đã deploy trước đợt này là xong cả 7 phase; góp ý cũ khác được đặt vào phase đúng với trạng thái hiện có.

### Key Entities

- **Phase**: một trong 7 bước cố định của workflow; có thứ tự, tên và các config liên quan.
- **Tiến độ góp ý**: trạng thái và thời điểm của từng phase, thuộc một Feedback; có thể kèm link PR.
- **Config của phase**: tên, giá trị và việc nó có phải key hay không; chỉ admin xem được.
- **Admin**: User có email nằm trong danh sách admin.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Khi các dịch vụ hoạt động bình thường, mốc mới hiện trên roadmap trong tối đa 2 phút.
- **SC-002**: Một góp ý đi hết 7 phase mà không ai phải cập nhật trạng thái bằng tay.
- **SC-003**: 100% mốc được báo đúng một lần, kể cả khi trạng thái được đọc lại nhiều lần.
- **SC-004**: Admin xem được config của phase bất kỳ trong tối đa 2 lần bấm từ roadmap.
- **SC-005**: Không giá trị key nào xuất hiện trong log hoặc trong dữ liệu gửi cho người không phải admin.

## Assumptions

- Có đúng một workflow, là luồng góp ý hiện tại của AlphaM VM.
- Hermes vẫn chỉ bắt đầu khi người được phép ra lệnh trong Slack; con người vẫn là bên merge (001 FR-012).
- PR của góp ý dùng nhánh `fix/FB-<số>` như hiện tại.
- Chủ dự án chấp nhận rủi ro khi hiện key nguyên giá trị: ai chiếm được session admin sẽ đọc được key.
- Chủ dự án khai báo email admin trong cấu hình máy chủ và chạy lại script dựng máy ảo sau khi merge.
- Ngoài phạm vi, thuộc spec 003: tạo nhiều workflow từ UI, sửa key, tự áp dụng cấu hình cho Slack và Hermes, chọn "Loại góp ý".
