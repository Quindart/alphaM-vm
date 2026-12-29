import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import type { Schemas } from '../src/api.ts';
import { openDb } from '../src/models/db.ts';
import { dataOf, start } from './start.ts';

type Managed = Schemas['ManagedFeedback'];

const EPOCH = '1970-01-01T00:00:00.000Z';
const BINH = { name: 'Bình', email: 'binh@example.com' };
const MAIN = { id: 1, name: 'Góp ý chung' };

async function setup(t: TestContext) {
  const context = await start(t);
  const { call, login, db } = context;
  const admin = await login('an');
  const member = await login('binh');
  const send = (message: string, cookie = member) => call('POST', '/api/v1/feedback', { cookie, body: { message, page: '/users' } });
  const list = async () => (await dataOf(await call('GET', '/api/v1/feedback', { cookie: admin }))) as Managed[];
  const patch = (id: string, body: unknown, cookie = admin) => call('PATCH', `/api/v1/feedback/${id}`, { cookie, body });
  const close = (closeReason = 'Trùng', id = 'FB-1') => patch(id, { closeReason });
  const reopen = (id = 'FB-1') => patch(id, { closeReason: null });
  const item = async (id = 'FB-1') => (await list()).find(({ progress }) => progress.id === id)!;
  const roadmap = async (cookie = member) =>
    (await dataOf(await call('GET', '/api/v1/workflows/1/roadmap', { cookie }))) as Schemas['Roadmap'];
  const pull = (state: Schemas['PullSnapshot']['state'], number = 7) =>
    call('POST', '/internal/workflow-snapshots', {
      token: 'deployer',
      body: { settings: [], pulls: [{ feedbackId: 1, number, url: `https://github.com/o/r/pull/${number}`, state, ci: null, build: null }] },
    });
  const deploy = () => call('POST', '/internal/releases', { token: 'deployer', body: { status: 'success' } });
  const fix = () => call('POST', '/internal/feedback/1/fixes', { token: 'hermes', origin: null });
  const messages = () =>
    (db.prepare('SELECT text FROM outbox WHERE feedback_id = 1 ORDER BY id').all() as { text: string }[]).slice(1).map(({ text }) => text);
  const statuses = async () => (await item()).progress.phases.map(({ status }) => status).join(' ');
  return { ...context, admin, member, send, list, patch, close, reopen, item, roadmap, pull, deploy, fix, messages, statuses };
}

test('danh sách gồm góp ý của mọi workflow, mới nhất đứng đầu, kèm người gửi', async (t) => {
  const { admin, call, db, send } = await setup(t);
  await send('Nút hỏng');
  db.exec("INSERT INTO workflows (id, name, created_at, updated_at) VALUES (2, 'Ý tưởng', 0, 0)");
  db.exec("INSERT INTO feedback (user_id, message, page, app_version, workflow_id, created_at) VALUES (1, 'Thêm tối', '/', 'v1', 2, 60000)");
  db.exec("INSERT INTO feedback (user_id, message, page, app_version, created_at) VALUES (2, 'Cũ', '/cu', 'v0', 0)");
  const response = await call('GET', '/api/v1/feedback', { cookie: admin });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const data = (await dataOf(response)) as Managed[];
  assert.deepEqual(
    data.map(({ progress, workflow, sender }) => [progress.id, workflow, sender.name]),
    [['FB-3', MAIN, 'Bình'], ['FB-2', { id: 2, name: 'Ý tưởng' }, 'An'], ['FB-1', MAIN, 'Bình']],
  );
  const { progress, ...rest } = data[2]!;
  assert.deepEqual(rest, { page: '/users', appVersion: 'v2', workflow: MAIN, sender: BINH, closable: true });
  const { phases, ...summary } = progress;
  assert.deepEqual(summary, { id: 'FB-1', message: 'Nút hỏng', createdAt: EPOCH, prUrl: null, currentPhase: 'notified', closure: null });
  assert.equal(phases.length, 7);
});

test('danh sách không giới hạn số góp ý', async (t) => {
  const { db, list } = await setup(t);
  const insert = db.prepare("INSERT INTO feedback (user_id, message, page, app_version, created_at) VALUES (2, 'x', '/', 'v1', 0)");
  for (let i = 0; i < 60; i++) insert.run();
  assert.equal((await list()).length, 60);
});

test('chỉ admin dùng được, người gửi không lộ ra roadmap, Hermes hay Slack', async (t) => {
  const { admin, call, member, send, patch, close, reopen, db, roadmap } = await setup(t);
  await send('Nút hỏng');
  const body = { closeReason: 'Trùng' };
  assert.equal((await call('GET', '/api/v1/feedback', { cookie: member })).status, 404);
  assert.equal((await patch('FB-1', body, member)).status, 404);
  assert.equal((await call('GET', '/api/v1/feedback')).status, 401);
  assert.equal((await call('PATCH', '/api/v1/feedback/FB-1', { body })).status, 401);
  assert.equal((await call('PATCH', '/api/v1/feedback/FB-1', { cookie: admin, origin: null, body })).status, 403);
  await close();
  await reopen();
  await close();
  const seen = [
    JSON.stringify(await roadmap(admin)),
    await (await call('GET', '/internal/feedback/1', { token: 'hermes' })).text(),
    JSON.stringify(db.prepare('SELECT text FROM outbox').all()),
  ].join();
  assert.doesNotMatch(seen, /example\.com|Bình|sender/);
});

test('đóng góp ý ghi lý do đã cắt khoảng trắng, báo một tin đã vô hiệu mention', async (t) => {
  const { clock, send, close, item, messages } = await setup(t);
  await send('Nút hỏng');
  clock.now = 60_000;
  const response = await close('  Trùng <!channel> & <https://x|y>  ');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const closed = (await dataOf(response)) as Managed;
  assert.deepEqual(closed.progress.closure, { at: '1970-01-01T00:01:00.000Z', reason: 'Trùng <!channel> & <https://x|y>' });
  assert.equal(closed.closable, false);
  assert.deepEqual(await item(), closed);
  assert.deepEqual(messages(), ['*FB-1* đã đóng · lý do: Trùng &lt;!channel&gt; &amp; &lt;https://x|y&gt;']);
});

test('mở lại xoá lý do và báo một tin', async (t) => {
  const { send, close, reopen, messages } = await setup(t);
  await send('Nút hỏng');
  await close();
  const opened = (await dataOf(await reopen())) as Managed;
  assert.equal(opened.progress.closure, null);
  assert.equal(opened.closable, true);
  assert.deepEqual(messages(), ['*FB-1* đã đóng · lý do: Trùng', '*FB-1* đã mở lại']);
});

test('đóng hoặc mở lại lặp lại không đổi gì và không báo trùng', async (t) => {
  const { clock, send, close, reopen, messages } = await setup(t);
  await send('Nút hỏng');
  assert.equal((await reopen()).status, 200);
  assert.deepEqual(messages(), []);
  await close('Lý do đầu');
  clock.now = 60_000;
  const again = await close('Lý do sau');
  assert.equal(again.status, 200);
  assert.deepEqual(((await dataOf(again)) as Managed).progress.closure, { at: EPOCH, reason: 'Lý do đầu' });
  await reopen();
  await reopen();
  assert.deepEqual(messages(), ['*FB-1* đã đóng · lý do: Lý do đầu', '*FB-1* đã mở lại']);
});

test('lý do trống, quá 300 ký tự hoặc body sai nhận 400', async (t) => {
  const { send, patch, item, messages } = await setup(t);
  await send('Nút hỏng');
  const bad = [{}, { closeReason: '' }, { closeReason: '   ' }, { closeReason: 'x'.repeat(301) }, { closeReason: 5 }, { closeReason: true }, [], undefined, '{'];
  for (const body of bad) assert.equal((await patch('FB-1', body)).status, 400, JSON.stringify(body));
  assert.deepEqual(await (await patch('FB-1', { closeReason: ' ' })).json(), {
    success: false,
    error: { code: 'INVALID_REQUEST', message: 'Lý do phải có từ 1 đến 300 ký tự' },
  });
  assert.equal((await item()).progress.closure, null);
  assert.deepEqual(messages(), []);
  assert.equal((await patch('FB-1', { closeReason: ` ${'x'.repeat(300)} ` })).status, 200);
});

test('mã sai dạng hoặc không tồn tại nhận 404', async (t) => {
  const { send, patch } = await setup(t);
  await send('Nút hỏng');
  for (const id of ['FB-99', '1', 'fb-1', 'FB-0', 'FB-01', 'FB-1x', 'abc']) {
    assert.equal((await patch(id, { closeReason: 'Trùng' })).status, 404, id);
    assert.equal((await patch(id, { closeReason: null })).status, 404, id);
  }
});

test('không đóng được khi bản sửa đang mở, đã merge hoặc đã deploy', async (t) => {
  const { send, close, item, pull, deploy, messages } = await setup(t);
  await send('Nút hỏng');
  const refused = async (message: string) => {
    const before = messages();
    assert.equal((await item()).closable, false);
    const response = await close();
    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), { success: false, error: { code: 'FEEDBACK_IN_PROGRESS', message } });
    assert.equal((await item()).progress.closure, null);
    assert.deepEqual(messages(), before);
  };
  await pull('open');
  await refused('Góp ý đang có bản sửa mở, hãy đóng pull request trước');
  await pull('merged');
  await refused('Bản sửa đã được merge nên không đóng được góp ý');
  await deploy();
  await refused('Góp ý đã deploy nên không đóng được');
});

test('bản sửa đã đóng thì đóng được góp ý, mở lại vẫn giữ tiến độ bản sửa', async (t) => {
  const { send, fix, pull, close, reopen, item, statuses } = await setup(t);
  await send('Nút hỏng');
  await fix();
  await pull('open');
  await pull('closed');
  assert.equal((await item()).closable, true);
  const before = await statuses();
  assert.equal((await close()).status, 200);
  await pull('closed');
  assert.equal((await item()).progress.closure?.reason, 'Trùng');
  await reopen();
  assert.equal(await statuses(), before);
  assert.equal((await item()).progress.prUrl, 'https://github.com/o/r/pull/7');
});

test('góp ý đã đóng không tính vào số ở từng bước và số hoàn thành, người gửi thấy lý do', async (t) => {
  const { send, close, roadmap } = await setup(t);
  await send('Nút hỏng');
  await send('Chữ nhỏ');
  await close();
  const { phases, completed, closed, feedback } = await roadmap();
  assert.deepEqual(phases.filter(({ count }) => count > 0), [{ key: 'notified', count: 1 }]);
  assert.equal(completed, 0);
  assert.equal(closed, 1);
  assert.deepEqual(feedback.map(({ id, closure }) => [id, closure]), [['FB-2', null], ['FB-1', { at: EPOCH, reason: 'Trùng' }]]);
});

test('số đã đóng tính trên tất cả, không chỉ 50 góp ý mới nhất', async (t) => {
  const { db, roadmap } = await setup(t);
  const insert = db.prepare("INSERT INTO feedback (user_id, message, page, app_version, created_at, closed_at, close_reason) VALUES (2, 'x', '/', 'v1', 0, 0, 'x')");
  for (let i = 0; i < 60; i++) insert.run();
  const { closed, feedback, phases } = await roadmap();
  assert.equal(closed, 60);
  assert.equal(feedback.length, 50);
  assert.deepEqual(phases.filter(({ count }) => count > 0), []);
});

test('Hermes không bắt đầu sửa góp ý đã đóng', async (t) => {
  const { send, close, fix, messages, statuses } = await setup(t);
  await send('Nút hỏng');
  await close();
  const response = await fix();
  assert.equal(response.status, 409);
  assert.deepEqual(await response.json(), { error: 'Góp ý đã đóng, mở lại trong app trước khi sửa' });
  assert.deepEqual(messages(), ['*FB-1* đã đóng · lý do: Trùng']);
  assert.equal(await statuses(), 'done running waiting waiting waiting waiting waiting');
});

test('mở lại góp ý Hermes từng bắt đầu mà chưa có bản sửa thì về chờ ra lệnh', async (t) => {
  const { send, fix, close, reopen, messages, statuses } = await setup(t);
  await send('Nút hỏng');
  await fix();
  await close();
  await reopen();
  assert.equal(await statuses(), 'done running waiting waiting waiting waiting waiting');
  assert.equal((await fix()).status, 204);
  assert.equal(await statuses(), 'done running running waiting waiting waiting waiting');
  assert.equal(messages().filter((text) => text === '*FB-1* · Hermes bắt đầu sửa').length, 2);
});

for (const state of ['open', 'merged'] as const) {
  test(`bản sửa ${state} thì góp ý đã đóng tự mở lại`, async (t) => {
    const { send, close, pull, item, messages } = await setup(t);
    await send('Nút hỏng');
    await close();
    await pull(state);
    assert.equal((await item()).progress.closure, null);
    assert.equal(messages().includes('*FB-1* đã mở lại'), false);
  });
}

test('bản sửa đã đóng không làm góp ý tự mở lại', async (t) => {
  const { send, close, pull, item } = await setup(t);
  await send('Nút hỏng');
  await close();
  await pull('closed');
  assert.equal((await item()).progress.closure?.reason, 'Trùng');
});

test('deploy góp ý đã đóng thì tự mở lại và hoàn thành', async (t) => {
  const { send, close, deploy, roadmap, item } = await setup(t);
  await send('Nút hỏng');
  await close();
  await deploy();
  assert.equal((await item()).progress.closure, null);
  assert.equal((await roadmap()).closed, 0);
});

test('nâng cấp database cũ: góp ý sẵn có là đang mở', () => {
  const dir = mkdtempSync(join(tmpdir(), 'closure-'));
  const path = join(dir, 'app.db');
  const old = openDb(path);
  old.exec(`INSERT INTO users (google_sub, email, name, created_at, last_login_at) VALUES ('s', 'a@b.c', 'A', 0, 0);
    INSERT INTO feedback (user_id, message, page, app_version, created_at) VALUES (1, 'Cũ', '/', 'v1', 0);
    ALTER TABLE feedback DROP COLUMN closed_at;
    ALTER TABLE feedback DROP COLUMN close_reason;
    PRAGMA user_version = 5;`);
  old.close();
  const upgraded = openDb(path);
  assert.deepEqual({ ...upgraded.prepare('SELECT message, closed_at, close_reason FROM feedback').get() }, { message: 'Cũ', closed_at: null, close_reason: null });
  upgraded.close();
  rmSync(dir, { recursive: true });
});
