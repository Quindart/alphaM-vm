import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { openDb } from '../src/models/db.ts';
import { upsertUser } from '../src/models/user.model.ts';
import { completeFeedback, createFeedback, getFeedback, parseFeedback } from '../src/services/feedback.service.ts';
import { markFailed, markSent, nextDue, retryDelay } from '../src/models/outbox.model.ts';

const openWithUser = (path = ':memory:') => {
  const db = openDb(path);
  upsertUser(db, { sub: 's', email: 'khach@example.com', name: 'Khách' }, 0);
  return db;
};

const input = { message: 'Nút xoá hỏng', userId: 1, page: '/todos', appVersion: 'abc' };

test('mở lại database giữ nguyên dữ liệu', () => {
  const dir = mkdtempSync(join(tmpdir(), 'feedback-'));
  const path = join(dir, 'sub', 'app.db');
  const first = openWithUser(path);
  createFeedback(first, input, 1);
  first.close();
  const second = openDb(path);
  assert.equal(getFeedback(second, 1)?.message, 'Nút xoá hỏng');
  second.close();
  rmSync(dir, { recursive: true });
});

test('nâng cấp database cũ: xoá bảng todos, giữ nguyên tài khoản và góp ý', () => {
  const dir = mkdtempSync(join(tmpdir(), 'feedback-'));
  const path = join(dir, 'app.db');
  const old = openWithUser(path);
  createFeedback(old, input, 1);
  old.exec(`CREATE TABLE todos (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, title TEXT NOT NULL,
      CONSTRAINT todos_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id));
    CREATE INDEX todos_user_id_idx ON todos (user_id);
    ALTER TABLE users DROP COLUMN blocked_at;
    ALTER TABLE feedback DROP COLUMN closed_at;
    ALTER TABLE feedback DROP COLUMN close_reason;
    INSERT INTO todos (user_id, title) VALUES (1, 'Mua sữa');
    PRAGMA user_version = 3;`);
  old.close();
  const upgraded = openDb(path);
  assert.deepEqual(upgraded.prepare("SELECT name FROM sqlite_master WHERE name LIKE '%todo%'").all(), []);
  assert.equal(getFeedback(upgraded, 1)?.message, 'Nút xoá hỏng');
  assert.equal(upgraded.prepare('SELECT count(*) AS total FROM users').get()?.total, 1);
  assert.deepEqual(upgraded.prepare('PRAGMA foreign_key_check').all(), []);
  upgraded.close();
  rmSync(dir, { recursive: true });
});

test('kiểm tra dữ liệu người dùng gửi', () => {
  for (const body of [undefined, { message: '   ' }, { message: 'x'.repeat(2001) }, { message: 5 }]) {
    assert.throws(() => parseFeedback(body), /từ 1 đến 2000 ký tự/);
  }
  assert.deepEqual(parseFeedback({ message: ' ok ' }), { message: 'ok', page: '/' });
  assert.equal(parseFeedback({ message: 'ok', page: 'x'.repeat(300) }).page.length, 200);
});

test('tạo feedback kèm tin Slack đã vô hiệu mention', () => {
  const db = openWithUser();
  const id = createFeedback(db, { ...input, message: '<!channel> a\nb' }, 100);
  assert.equal(getFeedback(db, id)?.status, 'pending');
  const item = nextDue(db, 100);
  assert.match(item!.text, /^\*FB-1\* · feedback mới\n> &lt;!channel&gt; a\n> b\n/);
  assert.doesNotMatch(item!.text, /khach@example\.com/);
});

test('không trả thông tin tài khoản cho Hermes', () => {
  const db = openWithUser();
  createFeedback(db, input, 0);
  assert.deepEqual(getFeedback(db, 1), {
    id: 'FB-1', message: 'Nút xoá hỏng', page: '/todos', appVersion: 'abc',
    status: 'pending', createdAt: '1970-01-01T00:00:00.000Z',
  });
  assert.equal(getFeedback(db, 99), undefined);
});

test('gửi xong thì chuyển sang notified và lưu thread', () => {
  const db = openWithUser();
  createFeedback(db, input, 0);
  markSent(db, nextDue(db, 0)!, '111.1', 5);
  assert.equal(getFeedback(db, 1)?.status, 'notified');
  assert.equal(nextDue(db, 10), undefined);
  assert.deepEqual(completeFeedback(db, [1, 99], 'v2', 10), ['FB-1']);
  assert.equal(nextDue(db, 10)?.threadTs, '111.1');
});

test('tin báo deploy chờ tin đầu tiên gửi xong', () => {
  const db = openWithUser();
  createFeedback(db, input, 0);
  markFailed(db, nextDue(db, 0)!, 0);
  completeFeedback(db, [1], 'v2', 0);
  assert.equal(nextDue(db, 0), undefined);
  const first = nextDue(db, 5_000)!;
  assert.match(first.text, /feedback mới/);
  markSent(db, first, '111.1', 5_000);
  assert.equal(getFeedback(db, 1)?.status, 'done');
  assert.match(nextDue(db, 5_000)!.text, /đã deploy/);
});

test('báo deploy lặp lại không tạo tin trùng', () => {
  const db = openWithUser();
  createFeedback(db, input, 0);
  assert.deepEqual(completeFeedback(db, [1], 'v2', 0), ['FB-1']);
  assert.deepEqual(completeFeedback(db, [1], 'v2', 0), []);
});

test('thời gian chờ giãn dần tới 15 phút và tôn trọng Retry-After', () => {
  assert.equal(retryDelay(0), 5_000);
  assert.equal(retryDelay(1), 10_000);
  assert.equal(retryDelay(50), 900_000);
  assert.equal(retryDelay(0, 30_000), 30_000);
});
