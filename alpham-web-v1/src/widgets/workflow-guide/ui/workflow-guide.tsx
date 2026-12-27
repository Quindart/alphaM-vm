import { PHASE_KEYS, PHASES } from '@/entities/workflow';

interface Props {
  isAdmin: boolean;
}

export function WorkflowGuide({ isAdmin }: Props) {
  return (
    <div className="guide">
      <p>Workflow là đường đi của một góp ý, từ lúc bạn gửi đến lúc app được cập nhật.</p>
      <h3>Cách dùng</h3>
      <ul>
        <li>Có nhiều workflow thì chọn workflow muốn xem ở đầu trang.</li>
        <li>Bấm "Gửi góp ý" để báo lỗi hoặc đề xuất. App cấp một mã, ví dụ FB-12.</li>
        <li>Trong danh sách góp ý, bấm vào nội dung một góp ý để xem nó đang ở bước nào. Bấm "Xem tất cả" để thoát.</li>
        <li>Bấm vào một bước trên sơ đồ để xem việc gì diễn ra, khi nào xong và nếu có trục trặc thì sao.</li>
        <li>Trên màn hình rộng, bạn có thể kéo các bước và nối lại dây. Việc này chỉ đổi cách hiển thị; bấm "Về mặc định" để trả lại.</li>
      </ul>
      <h3 id="guide-steps">Các bước của một góp ý</h3>
      <ol aria-labelledby="guide-steps">
        {PHASE_KEYS.map((key) => (
          <li key={key}>
            <strong>{PHASES[key].name}</strong> ({PHASES[key].actor}): {PHASES[key].summary}.
          </li>
        ))}
      </ol>
      {isAdmin && (
        <>
          <h3>Dành cho chủ dự án</h3>
          <ul>
            <li>Ra lệnh sửa: trong thread Slack của góp ý, nhắc tên Hermes rồi nhắn "fix FB-12" (thay bằng mã của góp ý).</li>
            <li>Duyệt: khi bản sửa qua kiểm tra, bấm "Xem và duyệt" rồi merge trên GitHub.</li>
            <li>Bấm "Tạo workflow" để thêm workflow với channel Slack và Hermes riêng.</li>
            <li>Bấm biểu tượng cài đặt để đổi tên, thay key, tắt hoặc bật workflow đang xem. Workflow mặc định không tắt được.</li>
          </ul>
        </>
      )}
    </div>
  );
}
