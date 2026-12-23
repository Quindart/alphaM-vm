import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { nextDue } from '../src/models/outbox.model.ts';
import { loadRelease } from '../src/release.ts';
import { specRoutes } from './spec.ts';
import { dataOf, start } from './start.ts';

test('thêm, đánh dấu và xoá đúng việc được chọn', async (t) => {
  const { call, login } = await start(t);
  const cookie = await login();
  for (const title of ['A', ' B ', 'C']) assert.equal((await call('POST', '/api/v1/todos', { cookie, body: { title } })).status, 201);
  const updated = await call('PATCH', '/api/v1/todos/3', { cookie, body: { done: true } });
  assert.deepEqual(await dataOf(updated), { id: 3, title: 'C', done: true });
  assert.equal((await call('DELETE', '/api/v1/todos/2', { cookie })).status, 204);
  assert.deepEqual(await dataOf(await call('GET', '/api/v1/todos', { cookie })), [
    { id: 1, title: 'A', done: false },
    { id: 3, title: 'C', done: true },
  ]);
});

test('mọi API việc và góp ý đều cần đăng nhập', async (t) => {
  const { call } = await start(t);
  for (const [method, path] of [
    ['GET', '/api/v1/todos'], ['POST', '/api/v1/todos'], ['PATCH', '/api/v1/todos/1'],
    ['DELETE', '/api/v1/todos/1'], ['POST', '/api/v1/feedback'],
  ] as const) {
    assert.equal((await call(method, path, { cookie: 'alpham_vm_sid=sai' })).status, 401, `${method} ${path}`);
  }
});

test('không thấy, sửa hay xoá được việc của người khác', async (t) => {
  const { call, login } = await start(t);
  const an = await login('an');
  const binh = await login('binh');
  await call('POST', '/api/v1/todos', { cookie: an, body: { title: 'Của An' } });
  assert.deepEqual(await dataOf(await call('GET', '/api/v1/todos', { cookie: binh })), []);
  assert.equal((await call('PATCH', '/api/v1/todos/1', { cookie: binh, body: { title: 'Chiếm' } })).status, 404);
  assert.equal((await call('DELETE', '/api/v1/todos/1', { cookie: binh })).status, 404);
  assert.deepEqual(await dataOf(await call('GET', '/api/v1/todos', { cookie: an })), [{ id: 1, title: 'Của An', done: false }]);
});

test('từ chối dữ liệu việc sai', async (t) => {
  const { call, login } = await start(t);
  const cookie = await login();
  assert.equal((await call('POST', '/api/v1/todos', { cookie, body: { title: ' ' } })).status, 400);
  assert.equal((await call('POST', '/api/v1/todos', { cookie, body: '{sai json' })).status, 400);
  assert.equal((await call('POST', '/api/v1/todos', { cookie })).status, 400);
  assert.equal((await call('PATCH', '/api/v1/todos/1', { cookie, body: { done: 'yes' } })).status, 400);
  assert.equal((await call('DELETE', '/api/v1/todos/1', { cookie })).status, 404);
  assert.equal((await call('DELETE', '/api/v1/todos/abc', { cookie })).status, 404);
});

test('sửa tên việc, giữ nguyên trạng thái và việc khác', async (t) => {
  const { call, login } = await start(t);
  const cookie = await login();
  for (const title of ['A', 'B']) await call('POST', '/api/v1/todos', { cookie, body: { title } });
  await call('PATCH', '/api/v1/todos/2', { cookie, body: { done: true } });
  const response = await call('PATCH', '/api/v1/todos/2', { cookie, body: { title: ' B mới ' } });
  assert.deepEqual(await dataOf(response), { id: 2, title: 'B mới', done: true });
  assert.deepEqual(await dataOf(await call('GET', '/api/v1/todos', { cookie })), [
    { id: 1, title: 'A', done: false },
    { id: 2, title: 'B mới', done: true },
  ]);
});

test('từ chối sửa với dữ liệu sai', async (t) => {
  const { call, login } = await start(t);
  const cookie = await login();
  await call('POST', '/api/v1/todos', { cookie, body: { title: 'A' } });
  for (const body of [{}, { title: ' ' }, { title: 'x'.repeat(201) }, { title: 5 }, { title: 'B', done: 'yes' }]) {
    assert.equal((await call('PATCH', '/api/v1/todos/1', { cookie, body })).status, 400);
  }
  assert.equal((await call('PATCH', '/api/v1/todos/9', { cookie, body: { title: 'B' } })).status, 404);
  assert.deepEqual(await dataOf(await call('GET', '/api/v1/todos', { cookie })), [{ id: 1, title: 'A', done: false }]);
});

test('nhận góp ý, từ chối nội dung trống và chặn từ lần thứ 6 của từng tài khoản', async (t) => {
  const { call, login } = await start(t);
  const cookie = await login('an');
  const send = (message: string, as = cookie) => call('POST', '/api/v1/feedback', { cookie: as, body: { message, page: '/' } });
  const first = await send('Hỏng');
  assert.equal(first.status, 201);
  assert.deepEqual(await dataOf(first), { id: 'FB-1' });
  assert.equal((await send('')).status, 400);
  for (let i = 0; i < 3; i++) assert.equal((await send('x')).status, 201);
  assert.equal((await send('x')).status, 429);
  assert.equal((await send('x', await login('binh'))).status, 201);
});

test('mỗi token nội bộ chỉ dùng được endpoint của mình', async (t) => {
  const { call, login } = await start(t);
  const cookie = await login('an');
  await call('POST', '/api/v1/feedback', { cookie, body: { message: 'Hỏng' } });
  assert.equal((await call('GET', '/internal/feedback/1', { cookie })).status, 401);
  assert.equal((await call('GET', '/internal/feedback/1', { token: 'deployer' })).status, 401);
  assert.equal((await call('POST', '/internal/releases', { body: { status: 'success' }, token: 'hermes' })).status, 401);
  const response = await call('GET', '/internal/feedback/1', { token: 'hermes' });
  assert.equal(response.status, 200);
  assert.doesNotMatch(await response.text(), /an@example\.com|user/i);
  assert.equal((await call('GET', '/internal/feedback/9', { token: 'hermes' })).status, 404);
});

test('báo deploy thành công một lần duy nhất', async (t) => {
  const { call, login } = await start(t);
  await call('POST', '/api/v1/feedback', { cookie: await login(), body: { message: 'Hỏng' } });
  const report = async () =>
    (await call('POST', '/internal/releases', { body: { status: 'success' }, token: 'deployer', origin: null })).json();
  assert.deepEqual(await report(), { completed: ['FB-1'] });
  assert.deepEqual(await report(), { completed: [] });
});

test('báo deploy thất bại vào kênh', async (t) => {
  const { db, call } = await start(t);
  const report = (body: unknown) => call('POST', '/internal/releases', { body, token: 'deployer' });
  assert.equal((await report({ status: 'failed' })).status, 400);
  assert.equal((await report({ status: 'failed', version: 'v3' })).status, 200);
  const item = nextDue(db, 0)!;
  assert.equal(item.feedbackId, null);
  assert.equal(item.text, 'Deploy bản v3 thất bại. Đang chạy lại bản v2.');
});

test('health trả phiên bản, và trả 500 khi database hỏng', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { db, call } = await start(t);
  assert.deepEqual(await (await call('GET', '/health')).json(), { status: 'ok', version: 'v2' });
  db.close();
  assert.equal((await call('GET', '/health')).status, 500);
});

test('đọc release.json', () => {
  const dir = mkdtempSync(join(tmpdir(), 'release-'));
  const path = join(dir, 'release.json');
  assert.deepEqual(loadRelease(path), { version: 'dev', feedbackIds: [] });
  writeFileSync(path, '{"version":"abc","feedbackIds":[1,12]}');
  assert.deepEqual(loadRelease(path), { version: 'abc', feedbackIds: [1, 12] });
  writeFileSync(path, '{"version":"abc","feedbackIds":["1"]}');
  assert.throws(() => loadRelease(path), /sai định dạng/);
  rmSync(dir, { recursive: true });
});

test('server và api.spec.yaml có cùng danh sách endpoint', async (t) => {
  const { app } = await start(t);
  interface Layer { route?: { path: string; stack: { method: string }[] }; handle: { stack?: Layer[] } }
  const flatten = (layers: Layer[]): Layer[] => layers.flatMap((layer) => [layer, ...flatten(layer.handle.stack ?? [])]);
  const routes = flatten(app.router.stack as unknown as Layer[]).flatMap(({ route }) =>
    route ? [...new Set(route.stack.map(({ method }) => `${method.toUpperCase()} ${route.path.replace(/:(\w+)/g, '{$1}')}`))] : [],
  );
  assert.deepEqual(routes.sort(), specRoutes());
});

test('body quá lớn bị từ chối', async (t) => {
  const { call, login } = await start(t);
  const body = { title: 'x'.repeat(20_000) };
  assert.equal((await call('POST', '/api/v1/todos', { cookie: await login(), body })).status, 413);
});
