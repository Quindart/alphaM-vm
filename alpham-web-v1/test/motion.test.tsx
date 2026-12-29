import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { FeedbackProgress, PhaseKey, PhaseProgress, Roadmap } from '@/entities/workflow';
import { followReducedMotion } from '@/shared/lib';
import { FeedbackList } from '@/widgets/feedback-list';
import { WorkflowCanvas } from '@/widgets/workflow-canvas';
import { movedFeedback } from '@/widgets/workflow-canvas/model/movement.ts';
import { setReducedMotion } from './browser.ts';

const KEYS: PhaseKey[] = ['received', 'notified', 'fix', 'checks', 'review', 'deploy', 'result'];
const item = (id: number, currentPhase: PhaseKey | null, status: PhaseProgress['status'] = 'running'): FeedbackProgress => ({
  id: `FB-${id}`, message: `Góp ý ${id}`, createdAt: '2026-12-27T00:00:00Z', prUrl: null, currentPhase,
  phases: KEYS.map((key) => ({ key, status: key === currentPhase ? status : currentPhase ? 'waiting' : 'done', at: null })),
  closure: null,
});
const roadmap = (...feedback: FeedbackProgress[]): Roadmap => ({
  updatedAt: null, feedback, closed: 0, completed: feedback.filter(({ currentPhase }) => currentPhase === null).length,
  phases: KEYS.map((key) => ({ key, count: feedback.filter(({ currentPhase }) => currentPhase === key).length })),
});

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  setReducedMotion(true);
});

test('animation tắt và bật theo cài đặt giảm chuyển động của máy', () => {
  const stop = followReducedMotion();
  expect(MotionGlobalConfig.skipAnimations).toBe(true);
  setReducedMotion(false);
  expect(MotionGlobalConfig.skipAnimations).toBe(false);
  setReducedMotion(true);
  expect(MotionGlobalConfig.skipAnimations).toBe(true);
  stop();
});

test('biết góp ý nào vừa chuyển bước, bỏ qua lần tải đầu, góp ý mới và góp ý đã xong', () => {
  const before = roadmap(item(1, 'fix'), item(2, 'checks'), item(3, 'result'));
  const after = roadmap(item(4, 'notified'), item(1, 'checks'), item(2, 'checks'), item(3, null));
  expect(movedFeedback(before, after)).toEqual([{ id: 'FB-1', from: 'fix', to: 'checks' }]);
  expect(movedFeedback(null, after)).toEqual([]);
  expect(movedFeedback(after, after)).toEqual([]);
});

test('góp ý đã đóng không chạy chấm chuyển bước', () => {
  const closedItem = { ...item(1, 'review', 'stopped'), closure: { at: '2026-12-27T00:00:00Z', reason: 'Trùng' } };
  expect(movedFeedback(roadmap(item(1, 'fix')), roadmap(closedItem))).toEqual([]);
});

const draw = (data: Roadmap | null) => <WorkflowCanvas workflowId={1} roadmap={data} selected={null} run={null} onSelect={() => {}} />;
const card = (name: string) => screen.getByRole('group', { name }).querySelector<HTMLElement>('.node-card')!;

test('bật animation: các bước hiện dần rồi dừng ở trạng thái rõ hoàn toàn', async () => {
  setReducedMotion(false);
  const stop = followReducedMotion();
  render(draw(roadmap(item(1, 'fix'))));
  expect(Number(getComputedStyle(card('Báo kết quả')).opacity)).toBeLessThan(1);
  await waitFor(() => expect(getComputedStyle(card('Báo kết quả')).opacity).toBe('1'), { timeout: 3000 });
  stop();
});

test('sắp xếp lại có animation vẫn dừng đúng vị trí gốc', async () => {
  setReducedMotion(false);
  const stop = followReducedMotion();
  render(draw(null));
  const node = screen.getByRole('group', { name: 'Hermes sửa' });
  const original = node.getAttribute('style');
  act(() => within(node).getByRole('button', { name: /^Hermes sửa/ }).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })));
  expect(node.getAttribute('style')).not.toBe(original);
  act(() => screen.getByRole('button', { name: 'Sắp xếp lại' }).click());
  await waitFor(() => expect(node.getAttribute('style')).toBe(original), { timeout: 3000 });
  stop();
});

test('chấm nhấp nháy chỉ có ở bước đang chạy', () => {
  render(draw(roadmap(item(1, 'fix', 'waiting'), item(2, 'deploy'), item(3, 'checks', 'failed'), item(4, 'review'))));
  expect([...document.querySelectorAll('.live')].map((dot) => dot.closest('[role=group]')!.getAttribute('aria-label'))).toEqual(['Cập nhật app']);
});

test('góp ý vừa xong ở lại một lúc để thấy kết quả rồi mới chuyển xuống mục hoàn thành', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const stop = followReducedMotion();
  const { rerender } = render(<FeedbackList roadmap={roadmap(item(1, 'result'), item(2, 'fix'))} error="" isAdmin={false} selectedId={null} onSelect={() => {}} />);
  rerender(<FeedbackList roadmap={roadmap(item(1, null), item(2, 'fix'))} error="" isAdmin={false} selectedId={null} onSelect={() => {}} />);
  expect(within(screen.getByRole('article', { name: 'FB-1' })).getByText('Hoàn thành')).toBeTruthy();
  await act(() => vi.advanceTimersByTimeAsync(2_500));
  await waitFor(() => expect(screen.queryByRole('article', { name: 'FB-1' })).toBeNull());
  expect(screen.getByRole('article', { name: 'FB-2' })).toBeTruthy();
  stop();
});

test('chỉ góp ý xuất hiện sau lần tải đầu mới được tô nổi', () => {
  const { rerender } = render(<FeedbackList roadmap={null} error="" isAdmin={false} selectedId={null} onSelect={() => {}} />);
  rerender(<FeedbackList roadmap={roadmap(item(1, 'fix'))} error="" isAdmin={false} selectedId={null} onSelect={() => {}} />);
  expect(document.querySelectorAll('[data-new=true]')).toHaveLength(0);
  rerender(<FeedbackList roadmap={roadmap(item(2, 'notified'), item(1, 'fix'))} error="" isAdmin={false} selectedId={null} onSelect={() => {}} />);
  expect([...document.querySelectorAll('[data-new=true]')].map((row) => row.getAttribute('aria-label'))).toEqual(['FB-2']);
});

test('dòng góp ý trượt vào xong thì không còn cắt phần tràn, để tooltip hiện đủ', async () => {
  setReducedMotion(false);
  const stop = followReducedMotion();
  const { rerender } = render(<FeedbackList roadmap={roadmap(item(1, 'fix'))} error="" isAdmin={false} selectedId={null} onSelect={() => {}} />);
  rerender(<FeedbackList roadmap={roadmap(item(2, 'notified'), item(1, 'fix'))} error="" isAdmin={false} selectedId={null} onSelect={() => {}} />);
  const row = screen.getByRole('article', { name: 'FB-2' });
  expect(row.style.overflow).toBe('hidden');
  await waitFor(() => expect(row.style.overflow).toBe('visible'), { timeout: 3000 });
  expect(screen.getByRole('article', { name: 'FB-1' }).style.overflow).toBe('visible');
  stop();
});

declare global {
  interface SVGElement {
    getTotalLength(): number;
    getPointAtLength(distance: number): DOMPoint;
  }
}

test('chọn góp ý thì chạy lại từng bước rồi dừng đúng bước hiện tại', async () => {
  SVGElement.prototype.getTotalLength = () => 100;
  SVGElement.prototype.getPointAtLength = () => ({ x: 0, y: 0 }) as DOMPoint;
  setReducedMotion(false);
  const stop = followReducedMotion();
  const target: FeedbackProgress = { ...item(1, 'checks', 'failed'), phases: KEYS.map((key, i) => ({ key, status: i < 3 ? 'done' : i === 3 ? 'failed' : 'waiting', at: null })) };
  render(<WorkflowCanvas workflowId={1} roadmap={roadmap(target)} selected={null} run={target} onSelect={() => {}} />);
  const tones = () => screen.getAllByRole('group').map((node) => node.dataset.run).join();
  expect(tones()).toBe('done,waiting,waiting,waiting,waiting,waiting,waiting');
  await waitFor(() => expect(tones()).toBe('done,done,done,failed,waiting,waiting,waiting'), { timeout: 4000 });
  stop();
});
