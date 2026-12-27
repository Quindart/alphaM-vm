import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countFeedback } from '../src/models/feedback.model.ts';
import { dataOf, start } from './start.ts';

const DAY = 24 * 60 * 60_000;

test('đăng nhập Google tạo session dùng được', async (t) => {
  const { call, beginLogin, cookieOf } = await start(t);
  assert.equal((await call('GET', '/api/v1/session')).status, 401);
  const { stateCookie, callback } = await beginLogin('an');
  const response = await call('GET', callback, { cookie: stateCookie });
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/');
  const raw = response.headers.getSetCookie().find((value) => value.startsWith('alpham_vm_sid='))!;
  assert.match(raw, /HttpOnly/);
  assert.match(raw, /SameSite=Lax/);
  const session = await call('GET', '/api/v1/session', { cookie: cookieOf(response, 'alpham_vm_sid') });
  assert.deepEqual(await dataOf(session), { id: 1, email: 'an@example.com', name: 'An', isAdmin: true });
});

test('đăng nhập lại vẫn là tài khoản cũ', async (t) => {
  const { call, login } = await start(t);
  await login('an');
  await login('binh');
  const cookie = await login('an');
  assert.deepEqual(await dataOf(await call('GET', '/api/v1/session', { cookie })), {
    id: 1, email: 'an@example.com', name: 'An', isAdmin: true,
  });
});

test('callback phải đến từ đúng trình duyệt đã bắt đầu', async (t) => {
  const { call, beginLogin, cookieOf } = await start(t);
  const victim = await beginLogin('an');
  const attacker = await beginLogin('binh');
  for (const cookie of [undefined, victim.stateCookie]) {
    const response = await call('GET', attacker.callback, { cookie });
    assert.equal(response.headers.get('location'), '/?login_error=invalid_state');
    assert.equal(cookieOf(response, 'alpham_vm_sid'), '');
  }
});

test('state chỉ dùng một lần và hết hạn sau 10 phút', async (t) => {
  const { call, clock, beginLogin } = await start(t);
  const used = await beginLogin('an');
  await call('GET', used.callback, { cookie: used.stateCookie });
  const again = await call('GET', used.callback, { cookie: used.stateCookie });
  assert.equal(again.headers.get('location'), '/?login_error=invalid_state');
  const late = await beginLogin('an');
  clock.now += 10 * 60_000;
  const expired = await call('GET', late.callback, { cookie: late.stateCookie });
  assert.equal(expired.headers.get('location'), '/?login_error=invalid_state');
});

test('từ chối email chưa xác minh, mã sai và lượt bị huỷ', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { call, beginLogin } = await start(t);
  const unverified = await beginLogin('chua-xac-minh');
  const first = await call('GET', unverified.callback, { cookie: unverified.stateCookie });
  assert.equal(first.headers.get('location'), '/?login_error=email_not_verified');
  const forged = await beginLogin('an');
  const second = await call('GET', forged.callback.replace(/code=[^&]+/, 'code=sai'), { cookie: forged.stateCookie });
  assert.equal(second.headers.get('location'), '/?login_error=failed');
  const cancelled = await call('GET', '/api/v1/auth/google/callback?error=access_denied');
  assert.equal(cancelled.headers.get('location'), '/?login_error=cancelled');
});

test('đăng xuất huỷ đúng session, hoặc mọi session của tài khoản', async (t) => {
  const { call, login } = await start(t);
  const [first, second, third, other] = [await login('an'), await login('an'), await login('an'), await login('binh')];
  const status = async (cookie: string) => (await call('GET', '/api/v1/session', { cookie })).status;
  assert.equal((await call('DELETE', '/api/v1/session', { cookie: first })).status, 204);
  assert.deepEqual([await status(first), await status(second)], [401, 200]);
  assert.equal((await call('DELETE', '/api/v1/sessions', { cookie: second })).status, 204);
  assert.deepEqual([await status(second), await status(third), await status(other)], [401, 401, 200]);
});

test('session gia hạn khi dùng nhưng không quá 90 ngày', async (t) => {
  const { call, clock, login } = await start(t);
  const status = async (cookie: string) => (await call('GET', '/api/v1/session', { cookie })).status;
  const idle = await login('an');
  const active = await login('an');
  for (const day of [20, 40, 60, 80]) {
    clock.now = day * DAY;
    assert.equal(await status(active), 200);
  }
  assert.equal(await status(idle), 401);
  clock.now = 90 * DAY;
  assert.equal(await status(active), 401);
});

test('database không chứa mã session dùng được', async (t) => {
  const { db, login } = await start(t);
  const token = (await login('an')).split('=')[1]!;
  assert.ok(token.length >= 43);
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM sessions').all()).includes(token));
});

test('chặn request ghi từ trang khác hoặc thiếu Origin', async (t) => {
  const { call, db, login } = await start(t);
  const cookie = await login();
  for (const origin of [null, 'https://evil.example', 'http://localhost:5173.evil.example']) {
    const response = await call('POST', '/api/v1/feedback', { cookie, origin, body: { message: 'A' } });
    assert.equal(response.status, 403);
  }
  assert.equal(countFeedback(db), 0);
});

test('chỉ email trong danh sách mới là admin', async (t) => {
  const { call, login } = await start(t);
  const isAdmin = async (person: string) =>
    ((await dataOf(await call('GET', '/api/v1/session', { cookie: await login(person) }))) as { isAdmin: boolean }).isAdmin;
  assert.deepEqual([await isAdmin('an'), await isAdmin('binh')], [true, false]);
});
