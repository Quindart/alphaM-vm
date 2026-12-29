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
    onTrouble: 'Góp ý chưa rõ thì Hermes hỏi lại trong thread. Hermes đang sửa đủ số góp ý cho phép thì báo để nhắn lại sau.',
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

const statusAt = ({ phases }: FeedbackProgress, key: PhaseKey): Status => phases.find((phase) => phase.key === key)?.status ?? 'waiting';

export type Tone = Status | 'needs';

const NEEDS_PERSON: Partial<Record<PhaseKey, Status>> = { fix: 'waiting', review: 'running' };
const toneOf = (key: PhaseKey, status: Status): Tone => (NEEDS_PERSON[key] === status ? 'needs' : status);

export function feedbackStatus(item: FeedbackProgress): { text: string; tone: Tone } {
  if (item.closure) return { text: 'Đã đóng', tone: 'stopped' };
  if (item.currentPhase === null) return { text: 'Hoàn thành', tone: 'done' };
  const status = statusAt(item, item.currentPhase);
  return { text: FEEDBACK_TEXTS[item.currentPhase][status] ?? STATUS_NAMES[status], tone: toneOf(item.currentPhase, status) };
}

export type FeedbackAction = { kind: 'link'; label: string; href: string } | { kind: 'copy'; label: string; value: string };

export function feedbackGuide(item: FeedbackProgress, isAdmin: boolean): { text: string; action?: FeedbackAction } {
  const link = (label: string, path = ''): { action?: FeedbackAction } =>
    item.prUrl ? { action: { kind: 'link', label, href: item.prUrl + path } } : {};
  if (item.closure) return { text: `Góp ý đã đóng: ${item.closure.reason}` };
  if (item.currentPhase === null) return { text: 'Góp ý đã được sửa và app đang chạy bản mới.', ...link('Xem bản sửa') };
  const status = statusAt(item, item.currentPhase);
  switch (item.currentPhase) {
    case 'received':
    case 'notified':
      return { text: 'App đang gửi góp ý vào Slack. Slack lỗi thì app tự gửi lại.' };
    case 'fix':
      if (status === 'running') return { text: 'Hermes đang đọc góp ý và sửa code, thường mất vài phút.' };
      if (!isAdmin) return { text: 'Đang chờ chủ dự án ra lệnh sửa.' };
      return {
        text: 'Trong thread Slack của góp ý này, nhắc tên Hermes rồi dán lệnh để bắt đầu sửa.',
        action: { kind: 'copy', label: 'Sao chép lệnh', value: `fix ${item.id}` },
      };
    case 'checks':
      if (status === 'failed') {
        return { text: 'Bản sửa chưa qua kiểm tra. Hermes tự sửa tối đa 2 lần, sau đó cần chủ dự án xem lại.', ...link('Xem lỗi', '/checks') };
      }
      return { text: 'GitHub đang kiểm tra bản sửa của Hermes.', ...link('Xem tiến trình', '/checks') };
    case 'review':
      if (status === 'stopped') return { text: 'Bản sửa đã bị đóng nên góp ý tạm dừng. Mở lại thì chạy tiếp.', ...link('Xem bản đã đóng') };
      return isAdmin
        ? { text: 'Bản sửa đã qua kiểm tra, đang chờ bạn xem và merge.', ...link('Xem và duyệt') }
        : { text: 'Bản sửa đã qua kiểm tra, đang chờ chủ dự án duyệt.', ...link('Xem bản sửa') };
    case 'deploy':
      return status === 'failed'
        ? { text: 'Bản mới không chạy được, app đã quay về bản cũ. Cần chủ dự án xem lại.', ...link('Xem bản sửa') }
        : { text: 'Bản sửa đã được duyệt, app đang được cập nhật.', ...link('Xem bản sửa') };
    case 'result':
      return { text: 'App đã chạy bản mới, đang báo kết quả vào Slack.', ...link('Xem bản sửa') };
  }
}

export interface RunStep {
  text: string;
  tone: Tone;
  at: string | null;
}

export const lastStepOf = ({ currentPhase }: FeedbackProgress): number =>
  currentPhase === null ? PHASE_KEYS.length - 1 : PHASE_KEYS.indexOf(currentPhase);

export function runSteps(item: FeedbackProgress, reached: number): RunStep[] {
  const last = lastStepOf(item);
  return PHASE_KEYS.map((key, index) => {
    if (index > Math.min(reached, last)) return { text: 'Chưa tới', tone: 'waiting', at: null };
    const at = item.phases.find((phase) => phase.key === key)?.at ?? null;
    if (index < last || item.currentPhase === null) return { text: 'Xong', tone: 'done', at };
    return { ...feedbackStatus(item), at };
  });
}

export interface PhaseActivity {
  text: string;
  failed: boolean;
  running: boolean;
  needs: boolean;
}

export function phaseActivity(key: PhaseKey, count: number, feedback: FeedbackProgress[]): PhaseActivity | null {
  if (count === 0) return null;
  const statuses = feedback.filter((item) => !item.closure && item.currentPhase === key).map((item) => statusAt(item, key));
  const failed = statuses.includes('failed');
  const needs = statuses.some((status) => toneOf(key, status) === 'needs');
  const running = statuses.some((status) => toneOf(key, status) === 'running');
  if (statuses.length !== count) return { text: `${count} góp ý`, failed, running, needs };
  const parts = ACTIVITY_ORDER.flatMap((status) => {
    const total = statuses.filter((value) => value === status).length;
    return total > 0 ? [`${total} ${OWN_ACTIVITY_TEXTS[key]?.[status] ?? ACTIVITY_TEXTS[status]}`] : [];
  });
  return { text: parts.join(', '), failed, running, needs };
}
