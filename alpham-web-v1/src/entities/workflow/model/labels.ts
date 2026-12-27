import type { FeedbackProgress, PhaseKey, PhaseProgress } from './types.ts';

export const PHASE_NAMES: Record<PhaseKey, string> = {
  received: 'Nhận góp ý',
  notified: 'Báo Slack',
  fix: 'Hermes sửa',
  checks: 'PR và CI',
  review: 'Duyệt merge',
  deploy: 'Build và deploy',
  result: 'Báo kết quả',
};

const STATUS_NAMES: Record<PhaseProgress['status'], string> = {
  waiting: 'Chờ',
  running: 'Đang chạy',
  done: 'Xong',
  failed: 'Lỗi',
  stopped: 'Đã dừng',
};

export const statusName = ({ key, status }: PhaseProgress): string =>
  key === 'review' && status === 'running' ? 'Chờ người duyệt' : STATUS_NAMES[status];

export function summaryOf({ currentPhase, phases }: FeedbackProgress): string {
  const phase = phases.find(({ key }) => key === currentPhase);
  return phase ? `${PHASE_NAMES[phase.key]}: ${statusName(phase)}` : 'Hoàn thành';
}
