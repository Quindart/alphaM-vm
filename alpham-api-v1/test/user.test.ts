import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dataOf, start } from './start.ts';

const EPOCH = '1970-01-01T00:00:00.000Z';
const AN = { id: 1, name: 'An', email: 'an@example.com', isAdmin: true, blocked: false };
const BINH = { id: 2, name: 'Bình', email: 'binh@example.com', isAdmin: false, blocked: false };

async function setup(t: Parameters<typeof start>[0], options?: Parameters<typeof start>[1]) {
  const app = await start(t, options);
  const admin = await app.login('an');
  const member = await app.login('binh');
  const list = async () => dataOf(await app.call('GET', '/api/v1/users', { cookie: admin }));
  const setBlocked = (id: number | string, blocked: boolean) =>
    app.call('PATCH', `/api/v1/users/${id}`, { cookie: admin, body: { blocked } });
  const status = async (cookie: string) => (await app.call('GET', '/api/v1/session', { cookie })).status;
  const tryLogin = async (person: string) => {
    const { stateCookie, callback } = await app.beginLogin(person);
    return app.call('GET', callback, { cookie: stateCookie });
  };
  return { ...app, admin, member, list, setBlocked, status, tryLogin };
}

test('danh sách xếp người đăng nhập gần nhất lên đầu, kèm số góp ý và nhãn admin', async (t) => {
  const { call, clock, login, member, list } = await setup(t);
  for (const message of ['Một', 'Hai']) await call('POST', '/api/v1/feedback', { cookie: member, body: { message } });
  assert.deepEqual(await list(), [
    { ...BINH, lastLoginAt: EPOCH, feedbackCount: 2 },
    { ...AN, lastLoginAt: EPOCH, feedbackCount: 0 },
  ]);
  clock.now = 60_000;
  await login('an');
  assert.deepEqual(await list(), [
    { ...AN, lastLoginAt: '1970-01-01T00:01:00.000Z', feedbackCount: 0 },
    { ...BINH, lastLoginAt: EPOCH, feedbackCount: 2 },
  ]);
});

test('người thường nhận 404, chưa đăng nhập nhận 401, thiếu Origin nhận 403', async (t) => {
  const { call, admin, member, status } = await setup(t);
  const body = { blocked: true };
  assert.equal((await call('GET', '/api/v1/users', { cookie: member })).status, 404);
  assert.equal((await call('PATCH', '/api/v1/users/1', { cookie: member, body })).status, 404);
  assert.equal((await call('GET', '/api/v1/users')).status, 401);
  assert.equal((await call('PATCH', '/api/v1/users/2', { body })).status, 401);
  assert.equal((await call('PATCH', '/api/v1/users/2', { cookie: admin, origin: null, body })).status, 403);
  assert.equal(await status(member), 200);
});

test('khoá huỷ mọi session của đúng người đó, giữ góp ý', async (t) => {
  const { call, login, admin, member, list, setBlocked, status } = await setup(t);
  const second = await login('binh');
  await call('POST', '/api/v1/feedback', { cookie: member, body: { message: 'Một' } });
  const response = await setBlocked(2, true);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await dataOf(response), { ...BINH, blocked: true, lastLoginAt: EPOCH, feedbackCount: 1 });
  assert.deepEqual([await status(member), await status(second), await status(admin)], [401, 401, 200]);
  const users = await call('GET', '/api/v1/users', { cookie: admin });
  assert.equal(users.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await list(), [
    { ...BINH, blocked: true, lastLoginAt: EPOCH, feedbackCount: 1 },
    { ...AN, lastLoginAt: EPOCH, feedbackCount: 0 },
  ]);
});

test('người bị khoá đăng nhập lại bị từ chối và lần đăng nhập cuối không đổi', async (t) => {
  const { clock, cookieOf, db, setBlocked, tryLogin, list } = await setup(t);
  await setBlocked(2, true);
  clock.now = 60_000;
  const response = await tryLogin('binh');
  assert.equal(response.headers.get('location'), '/?login_error=blocked');
  assert.equal(cookieOf(response, 'alpham_vm_sid'), '');
  assert.deepEqual({ ...db.prepare('SELECT count(*) AS total FROM sessions WHERE user_id = 2').get() }, { total: 0 });
  assert.equal(((await list()) as { lastLoginAt: string }[])[0]!.lastLoginAt, EPOCH);
});

test('lượt đăng nhập đang dở khi bị khoá cũng bị từ chối', async (t) => {
  const { call, beginLogin, cookieOf, setBlocked } = await setup(t);
  const { stateCookie, callback } = await beginLogin('binh');
  await setBlocked(2, true);
  const response = await call('GET', callback, { cookie: stateCookie });
  assert.equal(response.headers.get('location'), '/?login_error=blocked');
  assert.equal(cookieOf(response, 'alpham_vm_sid'), '');
});

test('session còn sót của người bị khoá vẫn bị từ chối', async (t) => {
  const { db, member, status } = await setup(t);
  db.prepare('UPDATE users SET blocked_at = 1 WHERE id = 2').run();
  assert.equal(await status(member), 401);
});

test('mở khoá thì đăng nhập lại được, session cũ không sống lại', async (t) => {
  const { login, member, setBlocked, status } = await setup(t);
  await setBlocked(2, true);
  const response = await setBlocked(2, false);
  assert.deepEqual(await dataOf(response), { ...BINH, lastLoginAt: EPOCH, feedbackCount: 0 });
  assert.equal(await status(member), 401);
  assert.equal(await status(await login('binh')), 200);
});

test('khoá hoặc mở khoá lặp lại không đổi gì, giữ thời điểm khoá đầu tiên', async (t) => {
  const { clock, db, setBlocked } = await setup(t);
  const blockedAt = () => ({ ...db.prepare('SELECT blocked_at FROM users WHERE id = 2').get() });
  clock.now = 1000;
  assert.equal((await setBlocked(2, true)).status, 200);
  clock.now = 2000;
  assert.equal((await setBlocked(2, true)).status, 200);
  assert.deepEqual(blockedAt(), { blocked_at: 1000 });
  assert.equal((await setBlocked(2, false)).status, 200);
  assert.equal((await setBlocked(2, false)).status, 200);
  assert.deepEqual(blockedAt(), { blocked_at: null });
});

test('không khoá được admin', async (t) => {
  const { admin, setBlocked, status } = await setup(t);
  const response = await setBlocked(1, true);
  assert.equal(response.status, 409);
  assert.deepEqual(await response.json(), {
    success: false,
    error: { code: 'ADMIN_PROTECTED', message: 'Không thể khoá tài khoản admin' },
  });
  assert.equal(await status(admin), 200);
});

test('tài khoản đã khoá rồi mới thành admin thì admin khác vẫn mở khoá được', async (t) => {
  const { db, setBlocked, tryLogin } = await setup(t, { adminEmails: ['an@example.com', 'binh@example.com'] });
  db.prepare('UPDATE users SET blocked_at = 1 WHERE id = 2').run();
  assert.equal((await tryLogin('binh')).headers.get('location'), '/?login_error=blocked');
  assert.equal((await setBlocked(2, false)).status, 200);
  assert.equal((await tryLogin('binh')).headers.get('location'), '/');
});

test('mã không tồn tại nhận 404, body sai nhận 400', async (t) => {
  const { call, admin, member, setBlocked, status } = await setup(t);
  for (const id of [99, 'abc']) assert.equal((await setBlocked(id, true)).status, 404);
  for (const body of [{}, { blocked: 'true' }, { blocked: 1 }, { blocked: null }, [], undefined, '{']) {
    assert.equal((await call('PATCH', '/api/v1/users/2', { cookie: admin, body })).status, 400, JSON.stringify(body));
  }
  assert.equal(await status(member), 200);
});
