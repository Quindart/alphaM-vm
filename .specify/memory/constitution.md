# AlphaM VM Constitution

Constitution là gate cho các skill `speckit-*` (`plan`, `analyze`, `implement`). Core Principles chỉ tóm tắt và trỏ về rule gốc, không chép nội dung. Constitution là nguồn chuẩn duy nhất cho Spec Conventions và Governance.

## Core Principles

### I. Simplicity & Surgical Changes

Lượng code tối thiểu giải quyết đúng yêu cầu; không abstraction hay cấu hình phỏng đoán; chỉ chạm những gì feature cần. Chi tiết: [`docs/rules/coding-guidelines.md`](../../docs/rules/coding-guidelines.md) mục 2–3.

### II. No Hardcode

Dùng config, constant, design token sẵn có; không rải giá trị cứng trong code. Chi tiết: [`AGENTS.md`](../../AGENTS.md) mục "Nguyên tắc code".

### III. Generated Files Are Untouchable

Không sửa tay file generate, gồm cả file do Specify CLI quản lý. Danh sách: [`AGENTS.md`](../../AGENTS.md) mục "Nguyên tắc code".

### IV. No New Comments in Code

Không viết comment mới trong code; giải thích đặt trong `spec.md`, `plan.md`, `research.md` hoặc PR. Chi tiết: [`AGENTS.md`](../../AGENTS.md) mục "Nguyên tắc code".

### V. Project Rules Win

`plan.md` và `tasks.md` tách section theo dự án; mỗi section phải tuân theo `AGENTS.md` (L1) và `docs/rules/` của dự án đó:
[`alpham-api-v1`](../../alpham-api-v1/AGENTS.md), [`alpham-web-v1`](../../alpham-web-v1/AGENTS.md).

### VI. Test-First (NON-NEGOTIABLE)

TDD bắt buộc cho mọi FR: test viết trước và fail trước khi implement. Chi tiết: [`docs/rules/coding-guidelines.md`](../../docs/rules/coding-guidelines.md) mục 4.

### VII. Verification Before Done

Chỉ đánh dấu task xong sau khi chạy đủ lệnh kiểm tra mà `AGENTS.md` (L1) của dự án liệt kê và thấy kết quả đúng.

## Spec Conventions

- Heading, ID và trường cấu trúc giữ tiếng Anh (`## Functional Requirements`, `FR-001`, `SC-001`, `Supersedes:`); nội dung viết tiếng Việt, giữ thuật ngữ kỹ thuật tiếng Anh.
- `specs/` đặt ở root monorepo, đánh số tuần tự dùng chung cho cả 2 dự án; tên git branch vẫn theo `AGENTS.md` (`feat/...`), độc lập với tên thư mục spec.
- Mỗi `specs/NNN-*/` là một đợt thay đổi và được giữ làm lịch sử.
- Feature mới thay đổi hành vi đã có: spec mới ghi `Supersedes: NNN-* (FR-…)`, spec cũ ghi `Superseded by: MMM-* (FR-…)`. Quan hệ thay thế quản lý theo từng FR, không theo cả file; FR không được liệt kê vẫn còn hiệu lực.
- Khi triển khai hoặc sửa lỗi, căn cứ vào FR mới nhất còn hiệu lực. Mâu thuẫn chưa rõ thì làm rõ trước khi sửa code.
- Spec ghi sai so với ý định ban đầu → sửa trực tiếp (đính chính). Hành vi mong muốn thay đổi → tạo spec mới với `Supersedes`.
- Quyết định kỹ thuật ghi trong `research.md` của feature. Quyết định quy trình dùng chung ghi vào mục Governance của file này.

## Governance

- Rule code nằm ở `AGENTS.md` và `docs/rules/`; Core Principles chỉ trỏ tới. Khi mâu thuẫn, sửa rule gốc rồi cập nhật liên kết ở đây.
- Cổng kiểm soát workflow là CI `spec-check` (`scripts/spec-check.sh`) cộng branch protection trên `main`, áp như nhau cho dev và agent; không dùng hook riêng cho agent. Việc cập nhật tài liệu khác dựa vào vòng đời task trong `AGENTS.md` và checklist trong PR template. (2026-12-23)
- PR `fix/FB-<số>` do Hermes mở được miễn spec; lệnh `fb pr` tự ghi dòng `Spec:`. Người duyệt đóng PR nếu góp ý đòi thay đổi lớn. (2026-12-23)
- Nâng phiên bản Specify CLI chỉ trong PR `chore` riêng: đổi phiên bản trong `scripts/setup.sh`, chạy `specify integration upgrade`.
- Sửa constitution qua PR; tăng Version theo semver (MAJOR: bỏ/đổi nghĩa nguyên tắc, MINOR: thêm nguyên tắc, PATCH: diễn đạt).

**Version**: 1.0.0 | **Ratified**: 2026-12-23 | **Last Amended**: 2026-12-23
