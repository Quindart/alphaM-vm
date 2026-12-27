import type { IconName } from '@/shared/ui';
import type { FeedbackProgress, PhaseKey, PhaseProgress, Workflow } from './types.ts';

export interface PhaseInfo {
  name: string;
  icon: IconName;
  actor: string;
  summary: string;
  happens: string;
  doneWhen: string;
  onTrouble: string;
}

export const PHASE_KEYS: readonly PhaseKey[] = ['received', 'notified', 'fix', 'checks', 'review', 'deploy', 'result'];

export const PHASES: Record<PhaseKey, PhaseInfo> = {
  received: {
    name: 'Nhận góp ý',
    icon: 'message',
    actor: 'Người dùng',
    summary: 'Người dùng gửi góp ý, app cấp mã FB',
    happens: 'Người dùng viết góp ý trên web. App lưu lại và cấp một mã, ví dụ FB-12, để theo dõi đến cuối.',
    doneWhen: 'Góp ý đã có mã.',
    onTrouble: 'Người gửi thấy lỗi ngay trên form, nội dung đã gõ vẫn còn.',
  },
  notified: {
    name: 'Báo Slack',
    icon: 'bell',
    actor: 'Tự động',
    summary: 'Bot đăng góp ý vào channel Slack',
    happens: 'Bot góp ý đăng nội dung vào channel. Mọi tin về sau của góp ý này nằm trong cùng một thread.',
    doneWhen: 'Slack đã nhận tin.',
    onTrouble: 'App giữ tin lại và tự gửi lại cho tới khi được.',
  },
  fix: {
    name: 'Hermes sửa',
    icon: 'code',
    actor: 'AI, chờ ra lệnh',
    summary: 'Chủ dự án ra lệnh trong Slack, AI sửa code',
    happens: 'Chủ dự án nhắn Hermes trong thread, ví dụ "fix FB-12". Hermes đọc góp ý, tìm nguyên nhân, viết test và sửa code.',
    doneWhen: 'Hermes đã mở pull request.',
    onTrouble: 'Góp ý chưa rõ thì Hermes hỏi lại trong thread. Đang bận sửa góp ý khác thì Hermes báo để nhắn lại sau.',
  },
  checks: {
    name: 'Kiểm tra tự động',
    icon: 'check',
    actor: 'Tự động',
    summary: 'GitHub chạy test trên bản sửa',
    happens: 'GitHub kiểm tra code, chạy test và build thử trên pull request của Hermes.',
    doneWhen: 'Mọi kiểm tra đều đạt.',
    onTrouble: 'Hermes tự sửa tối đa 2 lần, sau đó báo chủ dự án trong Slack.',
  },
  review: {
    name: 'Duyệt bản sửa',
    icon: 'person',
    actor: 'Cần người duyệt',
    summary: 'Chủ dự án xem thay đổi rồi merge',
    happens: 'Chủ dự án mở pull request trên GitHub, xem thay đổi rồi merge. AI không tự merge được.',
    doneWhen: 'Pull request đã merge.',
    onTrouble: 'Đóng pull request thì góp ý tạm dừng, mở lại thì chạy tiếp.',
  },
  deploy: {
    name: 'Cập nhật app',
    icon: 'upload',
    actor: 'Tự động',
    summary: 'Máy ảo cài bản mới và chạy thử',
    happens: 'GitHub đóng gói bản mới. Máy ảo tải về, khởi động lại app và kiểm tra app còn chạy tốt.',
    doneWhen: 'App đang chạy bản mới.',
    onTrouble: 'Máy ảo tự quay về bản cũ và báo Slack.',
  },
  result: {
    name: 'Báo kết quả',
    icon: 'bell',
    actor: 'Tự động',
    summary: 'Bot báo đã xong trong thread',
    happens: 'Bot báo "đã deploy" vào đúng thread của góp ý, kèm mã phiên bản.',
    doneWhen: 'Slack đã nhận tin, góp ý hoàn thành.',
    onTrouble: 'App giữ tin lại và tự gửi lại cho tới khi được.',
  },
};

export const WORKFLOW_STATUS_NAMES: Record<NonNullable<Workflow['status']>, string> = {
  pending: 'Đang áp dụng',
  ready: 'Sẵn sàng',
  failed: 'Lỗi',
  disabled: 'Đã tắt',
};

type Status = PhaseProgress['status'];

const STATUS_NAMES: Record<Status, string> = {
  waiting: 'Chờ',
  running: 'Đang chạy',
  done: 'Xong',
  failed: 'Lỗi',
  stopped: 'Đã dừng',
};

const FEEDBACK_TEXTS: Record<PhaseKey, Partial<Record<Status, string>>> = {
  received: {},
  notified: { waiting: 'Đang báo Slack', running: 'Đang báo Slack' },
  fix: { waiting: 'Chờ ra lệnh trong Slack', running: 'Hermes đang sửa' },
  checks: { waiting: 'Chờ kiểm tra', running: 'Đang kiểm tra', failed: 'Kiểm tra thất bại' },
  review: { waiting: 'Chờ người duyệt', running: 'Chờ người duyệt' },
  deploy: { waiting: 'Chờ cập nhật app', running: 'Đang cập nhật app', failed: 'Cập nhật thất bại' },
  result: { waiting: 'Đang báo kết quả', running: 'Đang báo kết quả' },
};

const ACTIVITY_ORDER: readonly Status[] = ['failed', 'running', 'waiting', 'stopped'];
const ACTIVITY_TEXTS: Record<Status, string> = {
  failed: 'bị lỗi',
  running: 'đang chạy',
  waiting: 'đang chờ',
  stopped: 'đã dừng',
  done: 'đã xong',
};
const OWN_ACTIVITY_TEXTS: Partial<Record<PhaseKey, Partial<Record<Status, string>>>> = {
  fix: { running: 'đang sửa', waiting: 'chờ lệnh' },
  review: { running: 'chờ duyệt' },
};

export const statusName = ({ status }: PhaseProgress): string => STATUS_NAMES[status];

const statusAt = ({ phases }: FeedbackProgress, key: PhaseKey): Status => phases.find((phase) => phase.key === key)?.status ?? 'waiting';

export function feedbackStatus(item: FeedbackProgress): { text: string; tone: Status } {
  if (item.currentPhase === null) return { text: 'Hoàn thành', tone: 'done' };
  const tone = statusAt(item, item.currentPhase);
  return { text: FEEDBACK_TEXTS[item.currentPhase][tone] ?? STATUS_NAMES[tone], tone };
}

export interface PhaseActivity {
  text: string;
  failed: boolean;
  running: boolean;
}

export function phaseActivity(key: PhaseKey, count: number, feedback: FeedbackProgress[]): PhaseActivity | null {
  if (count === 0) return null;
  const statuses = feedback.filter((item) => item.currentPhase === key).map((item) => statusAt(item, key));
  const failed = statuses.includes('failed');
  const running = statuses.includes('running');
  if (statuses.length !== count) return { text: `${count} góp ý`, failed, running };
  const parts = ACTIVITY_ORDER.flatMap((status) => {
    const total = statuses.filter((value) => value === status).length;
    return total > 0 ? [`${total} ${OWN_ACTIVITY_TEXTS[key]?.[status] ?? ACTIVITY_TEXTS[status]}`] : [];
  });
  return { text: parts.join(', '), failed, running };
}
