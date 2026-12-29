import { expect, test } from 'vitest';
import { feedbackGuide, feedbackStatus, phaseActivity, runSteps, type FeedbackProgress, type PhaseKey, type PhaseProgress } from '@/entities/workflow';

const KEYS: PhaseKey[] = ['received', 'notified', 'fix', 'checks', 'review', 'deploy', 'result'];
const item = (currentPhase: PhaseKey | null, status: PhaseProgress['status'] = 'done'): FeedbackProgress => ({
  id: 'FB-1', message: 'x', createdAt: '2026-12-27T00:00:00Z', prUrl: 'https://github.com/o/r/pull/7', currentPhase,
  phases: KEYS.map((key) => ({ key, status: key === currentPhase ? status : 'waiting', at: null })),
  closure: null,
});

test.each([
  ['notified', 'running', 'Đang báo Slack', 'running'],
  ['fix', 'waiting', 'Chờ ra lệnh trong Slack', 'needs'],
  ['fix', 'running', 'Hermes đang sửa', 'running'],
  ['checks', 'running', 'Đang kiểm tra', 'running'],
  ['checks', 'failed', 'Kiểm tra thất bại', 'failed'],
  ['review', 'running', 'Chờ người duyệt', 'needs'],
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
  expect(phaseActivity('fix', 3, all)).toEqual({ text: '1 đang sửa, 2 chờ lệnh', failed: false, running: true, needs: true });
  expect(phaseActivity('checks', 2, all)).toEqual({ text: '1 bị lỗi, 1 đang chạy', failed: true, running: true, needs: false });
  expect(phaseActivity('deploy', 0, all)).toBeNull();
  expect(phaseActivity('fix', 70, all)).toEqual({ text: '70 góp ý', failed: false, running: true, needs: true });
});

const actionOf = (phase: PhaseKey | null, status?: PhaseProgress['status'], isAdmin = true) => feedbackGuide(item(phase, status), isAdmin).action;

test('hành động khác nhau theo trạng thái của góp ý', () => {
  expect(actionOf('fix', 'waiting')).toEqual({ kind: 'copy', label: 'Sao chép lệnh', value: 'fix FB-1' });
  expect(actionOf('fix', 'running')).toBeUndefined();
  expect(actionOf('checks', 'running')).toEqual({ kind: 'link', label: 'Xem tiến trình', href: 'https://github.com/o/r/pull/7/checks' });
  expect(actionOf('checks', 'failed')).toEqual({ kind: 'link', label: 'Xem lỗi', href: 'https://github.com/o/r/pull/7/checks' });
  expect(actionOf('review', 'running')).toEqual({ kind: 'link', label: 'Xem và duyệt', href: 'https://github.com/o/r/pull/7' });
  expect(actionOf('review', 'stopped')).toEqual({ kind: 'link', label: 'Xem bản đã đóng', href: 'https://github.com/o/r/pull/7' });
  expect(actionOf(null)).toEqual({ kind: 'link', label: 'Xem bản sửa', href: 'https://github.com/o/r/pull/7' });
});

test('người thường không được mời ra lệnh hay duyệt', () => {
  expect(actionOf('fix', 'waiting', false)).toBeUndefined();
  expect(actionOf('review', 'running', false)).toMatchObject({ label: 'Xem bản sửa' });
  expect(feedbackGuide(item('fix', 'waiting'), false).text).toMatch(/chủ dự án/);
});

test('mỗi trạng thái có lời giải thích riêng', () => {
  const states = [['notified', 'running'], ['fix', 'waiting'], ['fix', 'running'], ['checks', 'running'], ['checks', 'failed'], ['review', 'running'], ['review', 'stopped'], ['deploy', 'running'], ['deploy', 'failed'], ['result', 'running']] as const;
  const texts = [...states.map(([phase, status]) => feedbackGuide(item(phase, status), true).text), feedbackGuide(item(null), true).text];
  expect(new Set(texts).size).toBe(texts.length);
});

test('các bước của riêng một góp ý, chưa chạy tới đâu thì ghi chưa tới', () => {
  const failed: FeedbackProgress = { ...item('checks', 'failed'), phases: KEYS.map((key, i) => ({ key, status: i < 3 ? 'done' : i === 3 ? 'failed' : 'waiting', at: i < 4 ? '2026-12-27T00:00:00Z' : null })) };
  expect(runSteps(failed, 6).map(({ text, tone }) => `${text}:${tone}`)).toEqual([
    'Xong:done', 'Xong:done', 'Xong:done', 'Kiểm tra thất bại:failed', 'Chưa tới:waiting', 'Chưa tới:waiting', 'Chưa tới:waiting',
  ]);
  expect(runSteps(failed, 1).map(({ tone }) => tone)).toEqual(['done', 'done', 'waiting', 'waiting', 'waiting', 'waiting', 'waiting']);
  expect(runSteps(failed, 6)[0]!.at).toBe('2026-12-27T00:00:00Z');
});

const closed = (phase: PhaseKey, status: PhaseProgress['status']): FeedbackProgress => ({
  ...item(phase, status), closure: { at: '2026-12-28T00:00:00Z', reason: 'Trùng' },
});

test('góp ý đã đóng hiện Đã đóng kèm lý do, không có hành động', () => {
  expect(feedbackStatus(closed('fix', 'waiting'))).toEqual({ text: 'Đã đóng', tone: 'stopped' });
  expect(feedbackStatus(closed('review', 'stopped'))).toEqual({ text: 'Đã đóng', tone: 'stopped' });
  expect(feedbackGuide(closed('fix', 'waiting'), true)).toEqual({ text: 'Góp ý đã đóng: Trùng' });
  expect(feedbackGuide(closed('review', 'stopped'), true)).toEqual({ text: 'Góp ý đã đóng: Trùng' });
});

test('góp ý đã đóng không được báo là xong bước đang dừng', () => {
  const steps = runSteps(closed('fix', 'waiting'), 6).map(({ text, tone }) => `${text}:${tone}`);
  expect(steps.slice(2)).toEqual(['Đã đóng:stopped', 'Chưa tới:waiting', 'Chưa tới:waiting', 'Chưa tới:waiting', 'Chưa tới:waiting']);
});

test('tình trạng của một bước bỏ qua góp ý đã đóng', () => {
  const all = [item('fix', 'waiting'), closed('fix', 'running')];
  expect(phaseActivity('fix', 1, all)).toEqual({ text: '1 chờ lệnh', failed: false, running: false, needs: true });
});
