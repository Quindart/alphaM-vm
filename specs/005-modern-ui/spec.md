# Feature Specification: Sơ đồ workflow kéo thả và giao diện nhất quán

**Feature Branch**: `feat/modern-ui`

**Created**: 2026-12-27

**Status**: Approved

**Input**: User description: "Workflow và UI/UX của frontend trình bày không được dễ nhìn lắm, hãy update workflow hiện đại hơn, ngoài ra màu header với màu background không khớp, hãy chỉnh UI/UX đẹp hơn và nhìn chuyên nghiệp hơn". Bổ sung: "giao diện cần linh động và có thể kéo thả móc nối linh hoạt, cấu trúc workflow từng node rõ ràng". Đã chốt: kéo thả và nối dây chỉ đổi cách hiển thị; nền trắng; nút có tooltip; mô tả từng phase rõ hơn; đổi tên "Tiến độ góp ý"; bố cục bớt rườm rà.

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
2. **Given** một node, **When** nhìn vào, **Then** thấy biểu tượng, tên, ai thực hiện (người dùng, tự động, AI, cần người duyệt), một câu mô tả việc diễn ra, và số góp ý đang ở đó nếu có
3. **Given** một phase có góp ý lỗi, **When** xem sơ đồ, **Then** node đó báo lỗi bằng cả chữ lẫn màu
4. **Given** chọn một node, **When** đọc phần chi tiết, **Then** biết việc gì diễn ra, xong khi nào và chuyện gì xảy ra nếu có trục trặc, không cần biết kỹ thuật
5. **Given** góp ý chuyển phase, **When** app tự làm mới, **Then** số trên node đổi, vị trí node giữ nguyên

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

Chọn một node thì phần chi tiết mở ra bên cạnh, gồm mô tả và cấu hình của riêng node đó; không chọn node nào thì phần này không hiện. Admin sửa và lưu tại chỗ.

**Why this priority**: Làm rõ key nào thuộc bước nào; form hiện tại gom mọi key vào một chỗ và đẩy sơ đồ xuống dưới.

**Independent Test**: Admin đổi model ở node Hermes, lưu, và thấy workflow chuyển sang "Đang áp dụng".

**Acceptance Scenarios**:

1. **Given** là admin, **When** chọn node Báo Slack hoặc Hermes sửa, **Then** sửa được đúng các ô của node đó; lưu thì app thử key như hiện nay, báo lỗi ở đúng ô
2. **Given** là admin, **When** chọn node dùng cấu hình chung (GitHub, deploy), **Then** thấy giá trị và biết là chỉ xem
3. **Given** không phải admin, **When** chọn node, **Then** thấy mô tả và góp ý của mình ở đó, không thấy cấu hình hay key
4. **Given** có thay đổi chưa lưu, **When** chọn node khác, **Then** được hỏi lại trước khi bỏ thay đổi
5. **Given** là admin, **When** tạo, tắt, bật hoặc đổi tên workflow, **Then** làm được từ màn hình này

---

### User Story 4 - Màn hình gọn, dễ dùng (Priority: P1)

Màn hình chỉ có sơ đồ và danh sách góp ý. Form gửi và cấu hình mở ra khi cần. Nền trắng, header, nút và trạng thái cùng một bộ màu.

**Why this priority**: Chủ dự án nêu rõ bố cục rườm rà, khó dùng và màu không khớp.

**Independent Test**: So từng màn hình với bản mẫu ở nền sáng và nền tối; người mới tìm được chỗ gửi góp ý mà không cần chỉ dẫn.

**Acceptance Scenarios**:

1. **Given** mở app, **When** xem màn hình, **Then** nền trắng, có đúng một nút nổi bật là "Gửi góp ý"; không còn header xanh dương và nền xanh lá
2. **Given** bấm "Gửi góp ý", **When** gửi xong, **Then** hộp thoại đóng, thấy mã góp ý và góp ý mới ở đầu danh sách
3. **Given** một nút bất kỳ, **When** rê chuột hoặc đưa con trỏ bàn phím tới, **Then** có tooltip nói nút đó làm gì, trừ nút mà chữ trên nút đã nói đủ
4. **Given** danh sách "Góp ý đang xử lý", **When** xem, **Then** mỗi góp ý một dòng, nhãn nói rõ đang chờ gì; góp ý đã xong nằm trong mục "Đã hoàn thành" thu gọn
5. **Given** một góp ý, **When** bấm vào, **Then** xem được thời điểm của từng phase trên sơ đồ (User Story 5)
6. **Given** máy đặt nền tối hoặc đang ở màn hình đăng nhập, **When** mở app, **Then** dùng cùng bộ màu

### User Story 5 - Theo dõi riêng một góp ý (Priority: P1)

Bấm vào một góp ý thì sơ đồ chạy lại đường đi của riêng góp ý đó, dừng ở bước hiện tại. Trạng thái và hành động khác nhau tuỳ góp ý đang ở đâu.

**Why this priority**: Chủ dự án yêu cầu trực tiếp khi xem bản chạy thử; mỗi góp ý ở một tình trạng khác nhau nên không thể nhìn chung một sơ đồ.

**Independent Test**: Với ba góp ý ở ba tình trạng, bấm lần lượt và thấy ba đường đi, ba trạng thái và ba nút hành động khác nhau.

**Acceptance Scenarios**:

1. **Given** một góp ý, **When** bấm vào dòng của nó, **Then** sơ đồ chạy từ bước đầu đến bước hiện tại; bước đã qua ghi "Xong" kèm thời điểm, bước chưa tới ghi "Chưa tới"
2. **Given** đang xem một góp ý, **When** nhìn phía trên sơ đồ, **Then** thấy nội dung, trạng thái và câu giải thích cần làm gì tiếp
3. **Given** các góp ý ở tình trạng khác nhau, **When** nhìn nút hành động, **Then** chờ lệnh có "Sao chép lệnh", đang kiểm tra có "Xem tiến trình", lỗi có "Xem lỗi", chờ duyệt có "Xem và duyệt", đã xong có "Xem bản sửa"
4. **Given** không phải admin, **When** góp ý chờ lệnh hoặc chờ duyệt, **Then** không có nút ra lệnh hay duyệt, chỉ có lời giải thích đang chờ chủ dự án
5. **Given** đang xem một góp ý, **When** nó chuyển bước, **Then** sơ đồ chạy tiếp theo; bấm "Chạy lại" để xem lại, "Xem tất cả" để quay về

### Edge Cases

- Màn hình hẹp → node xếp dọc theo đúng luồng thật, không kéo thả; cách sắp xếp trên máy tính không mất.
- Kéo node ra ngoài khung → node dừng ở mép.
- Dữ liệu sắp xếp đã lưu bị hỏng hoặc của bản cũ → dùng sơ đồ mặc định, không báo lỗi.
- Trình duyệt không cho lưu → sơ đồ vẫn dùng được trong lần mở đó.
- Không dùng chuột → di chuyển node bằng phím mũi tên; nối và cắt dây được bằng bàn phím.
- Thiết bị cảm ứng → không có rê chuột, nên mọi nút chỉ có biểu tượng vẫn phải có tên đọc được, và chức năng chính luôn có chữ.
- Nhiều workflow, tên hoặc email dài → không vỡ header.
- App tự làm mới lúc đang kéo hoặc đang gõ → không làm mất thao tác.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST hiện mỗi workflow thành sơ đồ gồm đúng 7 node ứng với 7 phase, mặc định nối theo luồng chạy thật.
- **FR-002**: Mỗi node MUST có biểu tượng, tên, người hoặc hệ thống thực hiện, một câu mô tả và tình trạng góp ý; lỗi được thể hiện bằng cả chữ và màu.
- **FR-003**: Users MUST be able to kéo node, nối dây và cắt dây trên màn hình rộng.
- **FR-004**: Kéo thả và nối dây MUST chỉ đổi cách hiển thị, không đổi luồng xử lý, tin Slack hay cấu hình.
- **FR-005**: System MUST báo khi dây nối khác luồng thật.
- **FR-006**: System MUST có Hoàn tác, Sắp xếp lại và Về mặc định.
- **FR-007**: System MUST nhớ cách sắp xếp theo từng workflow trên trình duyệt đang dùng; không chia sẻ cho người khác.
- **FR-008**: Chọn node MUST mở phần chi tiết gồm: việc diễn ra, xong khi nào, nếu có trục trặc thì sao, và cấu hình của node đó; admin sửa được phần thuộc workflow, phần dùng chung chỉ xem.
- **FR-021**: Trên màn hình rộng, phần chi tiết MUST chiếm hết chiều cao bên phải, cạnh cả sơ đồ lẫn danh sách, và đứng yên khi cuộn trang; trên màn hình hẹp thì phủ toàn màn hình.
- **FR-009**: System MUST hỏi lại khi rời node có thay đổi chưa lưu.
- **FR-010**: Mọi màn hình MUST dùng nền trắng và một màu nhấn xanh lá; xanh dương chỉ dùng cho trạng thái đang chạy. Nền trắng thay màu nền của FB-1.
- **FR-011**: Danh sách MUST tên là "Góp ý đang xử lý", tách mục "Đã hoàn thành" thu gọn, có nhãn trạng thái bằng lời, thời gian tương đối và chi tiết từng phase.
- **FR-012**: Chữ và thành phần tương tác MUST đạt tương phản WCAG AA ở nền sáng và nền tối, và dùng được bằng bàn phím.
- **FR-013**: Form gửi góp ý và form tạo workflow MUST mở trong hộp thoại; mỗi màn hình có tối đa một nút nổi bật.
- **FR-014**: Nút chỉ có biểu tượng hoặc có tác dụng không hiển nhiên MUST có tooltip, hiện khi rê chuột và khi nhận con trỏ bàn phím, không bị cắt ở mép màn hình.
- **FR-015**: Tên và mô tả phase MUST dùng lời dễ hiểu với người không làm kỹ thuật.
- **FR-016**: Animation MUST giúp hiểu trạng thái hoặc thao tác, không làm chậm việc đang làm, và tắt khi người dùng đặt giảm chuyển động.
- **FR-017**: Mọi chức năng, quyền và dữ liệu hiện có MUST giữ nguyên.

- **FR-018**: Chọn một góp ý MUST hiện đường đi, trạng thái và thời điểm từng bước của riêng góp ý đó trên sơ đồ.
- **FR-019**: System MUST phân biệt bằng chữ và màu: cần người làm, đang chạy, lỗi, xong, đã dừng, chưa tới.
- **FR-020**: Hành động đưa ra cho mỗi góp ý MUST phù hợp với trạng thái và quyền của người xem.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Trên màn hình 1440×900, cả 7 node hiện đủ mà không cần cuộn.
- **SC-002**: Người mới nhìn sơ đồ chỉ ra được phase đang lỗi trong dưới 5 giây.
- **SC-003**: Tới được cấu hình của phase bất kỳ trong tối đa hai lần bấm.
- **SC-004**: 100% cặp màu chữ và nền đạt tương phản tối thiểu 4,5:1.
- **SC-005**: Không có cuộn ngang ngoài ý muốn của trang ở bề rộng từ 320 đến 1920.
- **SC-006**: Gửi được góp ý trong tối đa 2 lần bấm kể từ lúc mở app, không tính chọn loại.
- **SC-007**: Thay đổi sơ đồ không tạo ra thay đổi nào ở máy chủ.

## Assumptions

- Sơ đồ chỉ có 7 node thật, không thêm hay xoá node: node không có tác dụng sẽ làm người xem hiểu sai.
- Cách sắp xếp là sở thích cá nhân nên lưu ở trình duyệt, không cần đổi API hay database.
- Chỉ thêm một thư viện là `motion` (Framer Motion) cho animation, đã được chủ dự án duyệt; không thêm thư viện sơ đồ, giao diện, font hay icon.
- Animation được duyệt riêng qua bản xem thử trước khi đưa vào app.
- Giữ nền tối theo cài đặt của máy, không thêm nút chuyển.
- Ngoài phạm vi: dây nối làm đổi luồng chạy, thêm loại node, điều kiện rẽ nhánh, Hermes tự sửa khi có góp ý.
