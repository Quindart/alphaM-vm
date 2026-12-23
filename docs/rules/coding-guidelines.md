# Nguyên tắc code

Các chỉ dẫn hành vi nhằm giảm những lỗi lập trình thường gặp của LLM. Hãy gộp với chỉ dẫn riêng của dự án khi cần.

**Đánh đổi:** Các chỉ dẫn này thiên về thận trọng hơn là tốc độ. Với những tác vụ vặt, hãy tự cân nhắc.

## 1. Suy nghĩ trước khi code

**Đừng giả định. Đừng che giấu sự bối rối. Hãy nêu rõ các đánh đổi.**

Trước khi triển khai:
- Nêu rõ ràng các giả định của bạn. Nếu không chắc, hãy hỏi.
- Nếu có nhiều cách hiểu, hãy trình bày chúng - đừng âm thầm tự chọn.
- Nếu có cách tiếp cận đơn giản hơn, hãy nói ra. Phản biện khi có cơ sở.
- Nếu có điều gì không rõ, hãy dừng lại. Gọi tên điều đang gây khó hiểu. Hỏi.

## 2. Ưu tiên sự đơn giản

**Lượng code tối thiểu giải quyết được vấn đề. Không có gì mang tính phỏng đoán.**

- Không thêm tính năng ngoài những gì được yêu cầu.
- Không tạo abstraction cho code chỉ dùng một lần.
- Không thêm "tính linh hoạt" hay "khả năng cấu hình" khi không được yêu cầu.
- Không xử lý lỗi cho những tình huống không thể xảy ra.
- Nếu bạn viết 200 dòng mà lẽ ra chỉ cần 50, hãy viết lại.

Tự hỏi: "Một kỹ sư senior có cho rằng cái này quá phức tạp không?" Nếu có, hãy đơn giản hóa.

## 3. Thay đổi chính xác như phẫu thuật

**Chỉ chạm vào những gì bắt buộc. Chỉ dọn dẹp mớ bừa bộn của chính mình.**

Khi sửa code hiện có:
- Đừng "cải thiện" code, comment hay định dạng ở xung quanh.
- Đừng refactor những thứ không hỏng.
- Theo đúng phong cách hiện có, kể cả khi bạn sẽ làm khác đi.
- Nếu bạn nhận thấy code chết không liên quan, hãy đề cập - đừng xóa nó.

Khi thay đổi của bạn tạo ra phần mồ côi:
- Xóa các import/biến/hàm mà thay đổi CỦA BẠN khiến chúng không còn được dùng.
- Đừng xóa code chết có từ trước trừ khi được yêu cầu.

Phép thử: Mỗi dòng được thay đổi phải truy ngược trực tiếp được về yêu cầu của người dùng.

## 4. Thực thi theo mục tiêu

**Xác định tiêu chí thành công. Lặp lại cho đến khi được xác minh.**

Biến tác vụ thành các mục tiêu kiểm chứng được:
- "Thêm validation" → "Viết test cho các đầu vào không hợp lệ, rồi làm cho chúng pass"
- "Sửa bug" → "Viết một test tái hiện được bug, rồi làm cho nó pass"
- "Refactor X" → "Đảm bảo test pass cả trước và sau"

**Test-First (bắt buộc với task đi qua spec-kit):** với mỗi requirement (FR) trong `spec.md`, viết test tự động trước, chạy thấy fail, rồi mới implement cho pass (Red → Green → Refactor). Không làm yếu assertion để test pass. Trong `tasks.md` của spec-kit, task viết test đặt trước task implement tương ứng. Task không có spec theo các ví dụ ở trên.

Với tác vụ nhiều bước, nêu một kế hoạch ngắn gọn:
```
  1. [Bước] → xác minh: [kiểm tra]
  2. [Bước] → xác minh: [kiểm tra]
  3. [Bước] → xác minh: [kiểm tra]
```

Tiêu chí thành công rõ ràng giúp bạn tự lặp một cách độc lập. Tiêu chí yếu ("làm cho nó chạy được") đòi hỏi phải liên tục hỏi lại cho rõ.

---

**Các chỉ dẫn này đang phát huy tác dụng nếu:** ít thay đổi không cần thiết hơn trong diff, ít phải viết lại do làm quá phức tạp, và các câu hỏi làm rõ xuất hiện trước khi triển khai thay vì sau khi đã mắc lỗi.