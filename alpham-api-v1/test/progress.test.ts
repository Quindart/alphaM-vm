import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Schemas } from '../src/api.ts';
import { openDb } from '../src/models/db.ts';
import { markSent, nextDue } from '../src/models/outbox.model.ts';
import { findProgress } from '../src/models/progress.model.ts';
import { upsertUser } from '../src/models/user.model.ts';
import { completeFeedback, createFeedback, reportFailedDeploy } from '../src/services/feedback.service.ts';
import { applyPull, currentPhase, phasesOf, startFix } from '../src/services/progress.service.ts';

type Pull = Schemas['PullSnapshot'];

function setup() {
  const db = openDb(':memory:');
  upsertUser(db, { sub: 's', email: 'khach@example.com', name: 'Khách' }, 0);
  createFeedback(db, { message: 'Hỏng', userId: 1, page: '/', appVersion: 'v1' }, 0);
  let clock = 0;
  const flush = () => {
    const sent: string[] = [];
    for (let item = nextDue(db, clock); item; item = nextDue(db, clock)) {
      markSent(db, item, `${item.id}.0`, clock);
      sent.push(item.text);
    }
    return sent;
  };
  const statuses = () => phasesOf(findProgress(db)[0]!).map(({ status }) => status).join(' ');
  const current = () => currentPhase(phasesOf(findProgress(db)[0]!));
  const pull = (changes: Partial<Pull> = {}) => {
    clock += 1000;
    const number = changes.number ?? 7;
    applyPull(db, { feedbackId: 1, number, url: `https://github.com/o/r/pull/${number}`, state: 'open', ci: null, build: null, ...changes }, clock);
  };
  return { db, flush, statuses, current, pull };
}

test('góp ý đi qua đủ 7 phase theo sự kiện thật', () => {
  const { db, flush, statuses, current, pull } = setup();
  assert.equal(statuses(), 'done running waiting waiting waiting waiting waiting');
  assert.equal(current(), 'notified');
  flush();
  assert.equal(statuses(), 'done done waiting waiting waiting waiting waiting');
  assert.equal(current(), 'fix');
  assert.equal(startFix(db, 1, 5), true);
  assert.equal(statuses(), 'done done running waiting waiting waiting waiting');
  pull();
  assert.equal(statuses(), 'done done done running waiting waiting waiting');
  pull({ ci: 'failure' });
  assert.equal(statuses(), 'done done done failed waiting waiting waiting');
  assert.equal(current(), 'checks');
  pull({ ci: 'success' });
  assert.equal(statuses(), 'done done done done running waiting waiting');
  assert.equal(current(), 'review');
  pull({ state: 'merged', ci: 'success', build: 'running' });
  assert.equal(statuses(), 'done done done done done running waiting');
  flush();
  completeFeedback(db, [1], 'v2', 0);
  assert.equal(statuses(), 'done done done done done done running');
  assert.equal(current(), 'result');
  flush();
  assert.equal(statuses(), 'done done done done done done done');
  assert.equal(current(), null);
});

test('mỗi phase có thời điểm đạt mốc', () => {
  const { db, flush, pull } = setup();
  flush();
  startFix(db, 1, 500);
  pull({ ci: 'success' });
  assert.deepEqual(phasesOf(findProgress(db)[0]!).slice(0, 5).map(({ at }) => at), [
    '1970-01-01T00:00:00.000Z', '1970-01-01T00:00:00.000Z', '1970-01-01T00:00:01.000Z',
    '1970-01-01T00:00:01.000Z', '1970-01-01T00:00:01.000Z',
  ]);
});

test('không lùi phase khi dữ liệu thiếu, đến trễ hoặc PR đã merge', () => {
  const { statuses, flush, pull } = setup();
  flush();
  pull({ ci: 'success' });
  pull({ ci: null });
  assert.equal(statuses(), 'done done done done running waiting waiting');
  pull({ number: 3, state: 'closed' });
  assert.equal(statuses(), 'done done done done running waiting waiting');
  pull({ state: 'merged' });
  pull({ state: 'open', ci: 'failure' });
  assert.equal(statuses(), 'done done done done done running waiting');
});

test('PR đóng thì dừng, PR mới thì chạy lại từ phase PR và CI', () => {
  const { statuses, current, flush, pull } = setup();
  flush();
  pull({ ci: 'success' });
  pull({ state: 'closed' });
  assert.equal(statuses(), 'done done done done stopped waiting waiting');
  pull({ number: 8 });
  assert.equal(statuses(), 'done done done running waiting waiting waiting');
  assert.equal(current(), 'checks');
  pull({ number: 8, state: 'closed' });
  assert.equal(statuses(), 'done done done stopped stopped waiting waiting');
});

test('build hoặc deploy lỗi hiện ở phase deploy, bản sau thành công thì xong', () => {
  const { db, statuses, flush, pull } = setup();
  flush();
  pull({ state: 'merged', build: 'failure' });
  assert.equal(statuses(), 'done done done done done failed waiting');
  pull({ state: 'merged', build: 'running' });
  assert.equal(statuses(), 'done done done done done running waiting');
  reportFailedDeploy(db, 'v3', 'v2', 0);
  pull({ state: 'merged', build: 'success' });
  assert.equal(statuses(), 'done done done done done failed waiting');
  completeFeedback(db, [1], 'v4', 0);
  flush();
  assert.equal(statuses(), 'done done done done done done done');
});

test('góp ý đã deploy trước đợt này được tính là xong cả 7 phase', () => {
  const { db, flush, statuses, pull } = setup();
  flush();
  db.prepare("UPDATE feedback SET status = 'done'").run();
  assert.equal(statuses(), 'done done done done done done done');
  pull({ state: 'closed' });
  assert.equal(statuses(), 'done done done done done done done');
  assert.deepEqual(flush(), []);
});

test('bỏ qua góp ý không tồn tại', () => {
  const { db, pull } = setup();
  assert.equal(startFix(db, 9, 0), false);
  pull({ feedbackId: 9 });
  assert.equal(findProgress(db).length, 1);
});

test('mỗi mốc báo đúng một tin vào thread, đọc lại không báo trùng', () => {
  const { db, flush, pull } = setup();
  assert.equal(flush().length, 1);
  const link = '<https://github.com/o/r/pull/7|PR #7>';
  const steps: [() => void, string[]][] = [
    [() => startFix(db, 1, 0), ['*FB-1* · Hermes bắt đầu sửa']],
    [() => pull({ ci: 'running' }), [`*FB-1* · đã mở ${link}`]],
    [() => pull({ ci: 'failure' }), [`*FB-1* · CI thất bại ở ${link}`]],
    [() => pull({ ci: 'success' }), [`*FB-1* · CI đã xanh, ${link} chờ người duyệt merge`]],
    [() => pull({ state: 'closed' }), [`*FB-1* · ${link} đã đóng, tạm dừng góp ý này`]],
    [() => pull({ state: 'merged', build: 'running' }), [`*FB-1* · ${link} đã merge, đang build và deploy`]],
    [() => pull({ state: 'merged', build: 'failure' }), ['*FB-1* · build hoặc deploy lỗi']],
  ];
  for (const [step, expected] of steps) {
    step();
    step();
    assert.equal(nextDue(db, 1e9)?.threadTs, '1.0');
    assert.deepEqual(flush(), expected);
  }
});

test('deploy lỗi chỉ báo cho góp ý đã merge mà chưa deploy', () => {
  const { db, flush, pull } = setup();
  createFeedback(db, { message: 'Khác', userId: 1, page: '/', appVersion: 'v1' }, 0);
  pull({ state: 'merged' });
  flush();
  reportFailedDeploy(db, 'v3', 'v2', 0);
  assert.deepEqual(flush(), ['Deploy bản v3 thất bại. Đang chạy lại bản v2.', '*FB-1* · build hoặc deploy lỗi']);
});
