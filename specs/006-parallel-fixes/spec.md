# Feature Specification: Hermes sửa nhiều góp ý cùng lúc

**Feature Branch**: `feat/parallel-fixes`

**Created**: 2026-12-27

**Status**: Approved

**Input**: User description: "Hiện tại Hermes chỉ active limit 1 session thôi hả, không nhiều session được sao". Đã chốt: 3 lượt cùng lúc, tăng máy ảo lên 8 GB RAM và 4 CPU.

**Issue**: Không có (yêu cầu trực tiếp)

**Supersedes**: 003-multi-workflow (FR-016)

**Superseded by**: None

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ra lệnh sửa nhiều góp ý mà không phải chờ (Priority: P1)

Chủ dự án ra lệnh sửa vài góp ý liên tiếp. Hermes nhận tới 3 lượt cùng lúc, tính chung mọi workflow.

**Why this priority**: Giới hạn 1 lượt làm chủ dự án bị từ chối ngay khi Hermes còn đang trả lời một lệnh khác.

**Independent Test**: Ra lệnh cho ba góp ý trong vòng một phút, cả ba đều được nhận.

**Acceptance Scenarios**:

1. **Given** Hermes đang sửa hai góp ý, **When** ra lệnh sửa góp ý thứ ba, **Then** Hermes nhận và cả ba chạy song song
2. **Given** Hermes đang chạy đủ 3 lượt, **When** ra lệnh thêm, **Then** Hermes báo đã đủ lượt, không nhận và không xếp hàng
3. **Given** ba lượt đang chạy, **When** mở app, **Then** app và Slack vẫn phản hồi bình thường

### Edge Cases

- Hai góp ý sửa cùng một chỗ → mỗi góp ý vẫn có PR riêng; PR merge sau có thể xung đột, người duyệt nhờ Hermes sửa tiếp.
- Ra lệnh hai lần cho cùng một góp ý khi chưa có PR → ngoài phạm vi, người ra lệnh tự tránh.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST cho tối đa 3 lượt của Hermes chạy cùng lúc, tính chung mọi workflow.
- **FR-002**: Hermes MUST báo cho người ra lệnh khi đã đủ lượt.
- **FR-003**: Máy ảo MUST đủ bộ nhớ cho 3 lượt dùng hết mức cho phép cùng với app và Hermes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Ba lệnh sửa gửi trong một phút đều được nhận.
- **SC-002**: Máy ảo còn ít nhất 1 GB bộ nhớ trống khi ba lượt đang chạy.

## Assumptions

- Mỗi lượt được dùng tối đa 2 GB; đo thật ngày 2026-12-27 là khoảng 0,4–0,55 GB.
- Máy ảo có 8 GB RAM và 4 CPU; máy Mac có 24 GB và 10 CPU.
- Xếp hàng khi đủ lượt nằm ngoài phạm vi.
