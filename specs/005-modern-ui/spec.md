# Feature Specification: Sơ đồ workflow kéo thả và giao diện nhất quán

**Feature Branch**: `feat/modern-ui`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Workflow và UI/UX của frontend trình bày không được dễ nhìn lắm, hãy update workflow hiện đại hơn, ngoài ra màu header với màu background không khớp, hãy chỉnh UI/UX đẹp hơn và nhìn chuyên nghiệp hơn". Bổ sung: "giao diện cần linh động và có thể kéo thả móc nối linh hoạt, cấu trúc workflow từng node rõ ràng". Đã chốt: kéo thả và nối dây chỉ đổi cách hiển thị.

**Issue**: Không có (yêu cầu trực tiếp)

**Supersedes**: None

**Superseded by**: None

**Bản mẫu**: [mockup.html](./mockup.html), mở bằng trình duyệt. Bản mẫu là chuẩn về bố cục, màu và cách thao tác; dữ liệu trong đó là ví dụ.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Workflow là sơ đồ gồm các node rõ ràng (Priority: P1)

Người dùng mở app và thấy 7 phase là 7 node nối nhau theo luồng chạy. Mỗi node cho biết nó làm gì, chạy ở đâu và đang có góp ý nào.

**Why this priority**: Đây là nội dung chính của app và là chỗ chủ dự án thấy khó nhìn nhất.

**Independent Test**: Mở app với vài góp ý ở các phase khác nhau, đọc được từ sơ đồ phase nào có việc và phase nào lỗi.

**Acceptance Scenarios**:

1. **Given** mở app lần đầu, **When** xem sơ đồ, **Then** thấy đủ 7 node nối đúng thứ tự luồng chạy thật
2. **Given** một node, **When** nhìn vào, **Then** thấy biểu tượng, tên, loại (Web, Slack, AI, GitHub, Con người, Máy ảo) và số góp ý đang ở đó
3. **Given** một phase có góp ý lỗi, **When** xem sơ đồ, **Then** node đó báo lỗi bằng cả chữ lẫn màu
4. **Given** góp ý chuyển phase, **When** app tự làm mới, **Then** số trên node đổi, vị trí node giữ nguyên

---

### User Story 2 - Kéo thả và nối dây (Priority: P1)

Người dùng kéo node tới chỗ mình muốn, nối hoặc cắt dây để trình bày theo cách dễ hiểu với mình. Cách sắp xếp được nhớ cho lần sau.

**Why this priority**: Chủ dự án yêu cầu trực tiếp.

**Independent Test**: Kéo một node, thêm và cắt một dây, tải lại trang, thấy sơ đồ giữ nguyên; luồng chạy của góp ý không đổi.

**Acceptance Scenarios**:

1. **Given** sơ đồ, **When** kéo một node, **Then** node di chuyển theo, dây nối bám theo
2. **Given** hai node, **When** kéo từ đầu ra của node này tới đầu vào của node kia, **Then** có dây nối mới
3. **Given** một dây, **When** bấm nút cắt trên dây, **Then** dây biến mất
4. **Given** dây nối khác luồng thật, **When** xem sơ đồ, **Then** có thông báo "Dây nối đang khác luồng chạy thật"
5. **Given** đã thay đổi sơ đồ, **When** chọn Hoàn tác, Sắp xếp lại hoặc Về mặc định, **Then** lần lượt lùi một bước, đưa node về vị trí gốc, đưa cả node và dây về gốc
6. **Given** đã sắp xếp, **When** tải lại trang trên cùng trình duyệt, **Then** sơ đồ giữ nguyên, riêng cho từng workflow
7. **Given** nối node vào chính nó hoặc nối trùng, **When** thả dây, **Then** không nối và nêu lý do

---

### User Story 3 - Xem và sửa cấu hình ngay tại node (Priority: P1)

Chọn một node thì phần chi tiết bên cạnh hiện mô tả và cấu hình của riêng node đó. Admin sửa và lưu tại chỗ.

**Why this priority**: Làm rõ key nào thuộc bước nào; form hiện tại gom mọi key vào một chỗ và đẩy sơ đồ xuống dưới.

**Independent Test**: Admin đổi model ở node Hermes, lưu, và thấy workflow chuyển sang "Đang áp dụng".

**Acceptance Scenarios**:

1. **Given** là admin, **When** chọn node Báo Slack hoặc Hermes sửa, **Then** sửa được đúng các ô của node đó; lưu thì app thử key như hiện nay, báo lỗi ở đúng ô
2. **Given** là admin, **When** chọn node dùng cấu hình chung (GitHub, deploy), **Then** thấy giá trị và biết là chỉ xem
3. **Given** không phải admin, **When** chọn node, **Then** thấy mô tả và góp ý của mình ở đó, không thấy cấu hình hay key
4. **Given** có thay đổi chưa lưu, **When** chọn node khác, **Then** được hỏi lại trước khi bỏ thay đổi
5. **Given** là admin, **When** tạo, tắt, bật hoặc đổi tên workflow, **Then** làm được từ màn hình này

---

### User Story 4 - Màu sắc và bố cục nhất quán (Priority: P2)

Header, nền, nút và trạng thái cùng một bộ màu. Header gọn, danh sách góp ý và form gửi nằm cạnh nhau dưới sơ đồ.

**Why this priority**: Chủ dự án nêu rõ header không khớp nền. Header xanh dương có từ đầu, còn nền xanh lá nhạt đến từ góp ý FB-1.

**Independent Test**: So từng màn hình với bản mẫu ở nền sáng và nền tối.

**Acceptance Scenarios**:

1. **Given** nền xanh lá nhạt của FB-1, **When** mở app, **Then** nền giữ nguyên; header, nút và link không còn xanh dương
2. **Given** góp ý trong danh sách, **When** đọc nhãn, **Then** biết đang chờ gì, ví dụ "Chờ ra lệnh trong Slack", "Chờ người duyệt"; chi tiết thời gian từng phase vẫn mở ra xem được
3. **Given** máy đặt nền tối hoặc đang ở màn hình đăng nhập, **When** mở app, **Then** dùng cùng bộ màu

### Edge Cases

- Màn hình hẹp → node xếp dọc theo đúng luồng thật, không kéo thả; cách sắp xếp trên máy tính không mất.
- Kéo node ra ngoài khung → node dừng ở mép.
- Dữ liệu sắp xếp đã lưu bị hỏng hoặc của bản cũ → dùng sơ đồ mặc định, không báo lỗi.
- Trình duyệt không cho lưu → sơ đồ vẫn dùng được trong lần mở đó.
- Không dùng chuột → di chuyển node bằng phím mũi tên; nối và cắt dây được bằng bàn phím.
- Nhiều workflow, tên hoặc email dài → không vỡ header.
- App tự làm mới lúc đang kéo hoặc đang gõ → không làm mất thao tác.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST hiện mỗi workflow thành sơ đồ gồm đúng 7 node ứng với 7 phase, mặc định nối theo luồng chạy thật.
- **FR-002**: Mỗi node MUST có biểu tượng, tên, loại và tình trạng góp ý; lỗi được thể hiện bằng cả chữ và màu.
- **FR-003**: Users MUST be able to kéo node, nối dây và cắt dây trên màn hình rộng.
- **FR-004**: Kéo thả và nối dây MUST chỉ đổi cách hiển thị, không đổi luồng xử lý, tin Slack hay cấu hình.
- **FR-005**: System MUST báo khi dây nối khác luồng thật.
- **FR-006**: System MUST có Hoàn tác, Sắp xếp lại và Về mặc định.
- **FR-007**: System MUST nhớ cách sắp xếp theo từng workflow trên trình duyệt đang dùng; không chia sẻ cho người khác.
- **FR-008**: Chọn node MUST hiện mô tả và cấu hình của node đó; admin sửa được phần thuộc workflow, phần dùng chung chỉ xem.
- **FR-009**: System MUST hỏi lại khi rời node có thay đổi chưa lưu.
- **FR-010**: Mọi màn hình MUST dùng chung bộ màu xanh lá, giữ màu nền sáng đã chọn ở FB-1; xanh dương chỉ dùng cho trạng thái đang chạy.
- **FR-011**: Danh sách góp ý MUST có nhãn trạng thái bằng lời, thời gian tương đối và chi tiết từng phase.
- **FR-012**: Chữ và thành phần tương tác MUST đạt tương phản WCAG AA ở nền sáng và nền tối, và dùng được bằng bàn phím.
- **FR-013**: Mọi chức năng, quyền và dữ liệu hiện có MUST giữ nguyên.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Trên màn hình 1440×900, cả 7 node hiện đủ mà không cần cuộn.
- **SC-002**: Người mới nhìn sơ đồ chỉ ra được phase đang lỗi trong dưới 5 giây.
- **SC-003**: Tới được cấu hình của phase bất kỳ bằng một lần bấm.
- **SC-004**: 100% cặp màu chữ và nền đạt tương phản tối thiểu 4,5:1.
- **SC-005**: Không có cuộn ngang ngoài ý muốn của trang ở bề rộng từ 320 đến 1920.
- **SC-006**: Thay đổi sơ đồ không tạo ra thay đổi nào ở máy chủ.

## Assumptions

- Sơ đồ chỉ có 7 node thật, không thêm hay xoá node: node không có tác dụng sẽ làm người xem hiểu sai.
- Cách sắp xếp là sở thích cá nhân nên lưu ở trình duyệt, không cần đổi API hay database.
- Không thêm thư viện sơ đồ, giao diện, font hay icon.
- Giữ nền tối theo cài đặt của máy, không thêm nút chuyển.
- Ngoài phạm vi: dây nối làm đổi luồng chạy, thêm loại node, điều kiện rẽ nhánh, Hermes tự sửa khi có góp ý.
