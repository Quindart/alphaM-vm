import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { nextDue } from '../src/models/outbox.model.ts';
import { loadRelease } from '../src/release.ts';
import { specRoutes } from './spec.ts';
import { dataOf, start } from './start.ts';

test('mọi API roadmap và góp ý đều cần đăng nhập', async (t) => {
  const { call } = await start(t);
  for (const [method, path] of [
    ['GET', '/api/v1/workflows'], ['POST', '/api/v1/workflows'], ['GET', '/api/v1/workflows/1'],
    ['PATCH', '/api/v1/workflows/1'], ['GET', '/api/v1/workflows/1/roadmap'], ['GET', '/api/v1/workflows/1/phases/fix/settings'],
    ['POST', '/api/v1/feedback'],
  ] as const) {
    assert.equal((await call(method, path, { cookie: 'alpham_vm_sid=sai' })).status, 401, `${method} ${path}`);
  }
});

test('không còn API todo và bảng todos', async (t) => {
  const { app, db } = await start(t);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const { port } = server.address() as AddressInfo;
  const response = await fetch(`http://127.0.0.1:${port}/api/v1/todos`, { headers: { connection: 'close' } });
  assert.equal(response.status, 404);
  assert.deepEqual(db.prepare("SELECT name FROM sqlite_master WHERE name LIKE '%todo%'").all(), []);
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

test('đường dẫn của app trả index.html; API, file tĩnh và lệnh ghi không khớp thì 404', async (t) => {
  const webRoot = mkdtempSync(join(tmpdir(), 'web-'));
  t.after(() => rmSync(webRoot, { recursive: true }));
  writeFileSync(join(webRoot, 'index.html'), '<!doctype html><title>app</title>');
  const { base } = await start(t, { webRoot });
  const request = async (path: string, method = 'GET') => {
    const response = await fetch(base + path, { method, headers: { connection: 'close' } });
    const type = response.headers.get('content-type')?.split(';')[0];
    return { status: response.status, type, body: await response.text() };
  };
  for (const path of ['/workflows', '/workflows/2']) {
    assert.deepEqual(await request(path), { status: 200, type: 'text/html', body: '<!doctype html><title>app</title>' }, path);
  }
  assert.deepEqual(await request('/workflows', 'HEAD'), { status: 200, type: 'text/html', body: '' });
  for (const [path, method] of [
    ['/api/v1/khong-co', 'GET'], ['/api', 'GET'], ['/internal/x', 'GET'], ['/health/x', 'GET'], ['/API/v1/khong-co', 'GET'], ['/Internal/x', 'GET'], ['/assets/cu.js', 'GET'], ['/workflows', 'POST'],
  ] as const) {
    const { status, body } = await request(path, method);
    assert.equal(status, 404, `${method} ${path}`);
    assert.doesNotMatch(body, /<title>app/, `${method} ${path}`);
  }
});

test('body quá lớn bị từ chối', async (t) => {
  const { call, login } = await start(t);
  const body = { message: 'x'.repeat(20_000) };
  assert.equal((await call('POST', '/api/v1/feedback', { cookie: await login(), body })).status, 413);
});
