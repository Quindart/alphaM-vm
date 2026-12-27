import { expect, test } from 'vitest';
import { feedbackStatus, phaseActivity, type FeedbackProgress, type PhaseKey, type PhaseProgress } from '@/entities/workflow';

const KEYS: PhaseKey[] = ['received', 'notified', 'fix', 'checks', 'review', 'deploy', 'result'];
const item = (currentPhase: PhaseKey | null, status: PhaseProgress['status'] = 'done'): FeedbackProgress => ({
  id: 'FB-1', message: 'x', createdAt: '2026-12-27T00:00:00Z', prUrl: null, currentPhase,
  phases: KEYS.map((key) => ({ key, status: key === currentPhase ? status : 'waiting', at: null })),
});

test.each([
  ['notified', 'running', 'Đang báo Slack', 'running'],
  ['fix', 'waiting', 'Chờ ra lệnh trong Slack', 'waiting'],
  ['fix', 'running', 'Hermes đang sửa', 'running'],
  ['checks', 'running', 'Đang kiểm tra', 'running'],
  ['checks', 'failed', 'Kiểm tra thất bại', 'failed'],
  ['review', 'running', 'Chờ người duyệt', 'running'],
  ['review', 'stopped', 'Đã dừng', 'stopped'],
  ['deploy', 'running', 'Đang cập nhật app', 'running'],
  ['deploy', 'failed', 'Cập nhật thất bại', 'failed'],
  ['result', 'running', 'Đang báo kết quả', 'running'],
] as const)('góp ý ở %s %s hiện "%s"', (phase, status, text, tone) => {
  expect(feedbackStatus(item(phase, status))).toEqual({ text, tone });
});

test('góp ý đã xong hiện Hoàn thành', () => {
  expect(feedbackStatus(item(null))).toEqual({ text: 'Hoàn thành', tone: 'done' });
});

test('tình trạng của một bước gom theo trạng thái, lỗi đứng đầu', () => {
  const all = [item('fix', 'running'), item('fix', 'waiting'), item('fix', 'waiting'), item('checks', 'failed'), item('checks', 'running')];
  expect(phaseActivity('fix', 3, all)).toEqual({ text: '1 đang sửa, 2 chờ lệnh', failed: false, running: true });
  expect(phaseActivity('checks', 2, all)).toEqual({ text: '1 bị lỗi, 1 đang chạy', failed: true, running: true });
  expect(phaseActivity('deploy', 0, all)).toBeNull();
  expect(phaseActivity('fix', 70, all)).toEqual({ text: '70 góp ý', failed: false, running: true });
});
