import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import type { Schemas } from '../src/api.ts';
import { dataOf, start } from './start.ts';

const pull = { feedbackId: 1, number: 7, url: 'https://github.com/o/r/pull/7', state: 'open', ci: 'success', build: null };
const secret = { phase: 'fix', name: 'ANTHROPIC_API_KEY', value: 'sk-that', secret: true };
const channel = { phase: 'notified', name: 'SLACK_FEEDBACK_CHANNEL_ID', value: 'C1', secret: false };

async function setup(t: TestContext) {
  const context = await start(t);
  const { call, login } = context;
  const an = await login('an');
  const binh = await login('binh');
  const send = (cookie: string, message: string) => call('POST', '/api/v1/feedback', { cookie, body: { message } });
  const workflow = async (cookie: string) => (await dataOf(await call('GET', '/api/v1/workflows/1/roadmap', { cookie }))) as Schemas['Roadmap'];
  const snapshot = (body: unknown, token = 'deployer') =>
    call('POST', '/internal/workflow-snapshots', { body, token, origin: null });
  const settings = (cookie: string, phase = 'fix') => call('GET', `/api/v1/workflows/1/phases/${phase}/settings`, { cookie });
  return { ...context, an, binh, send, workflow, snapshot, settings };
}

test('roadmap trống vẫn có đủ 7 phase', async (t) => {
  const { binh, workflow } = await setup(t);
  assert.deepEqual(await workflow(binh), {
    updatedAt: null,
    phases: ['received', 'notified', 'fix', 'checks', 'review', 'deploy', 'result'].map((key) => ({ key, count: 0 })),
    completed: 0,
    closed: 0,
    feedback: [],
  });
});

test('người thường chỉ thấy góp ý của mình, admin thấy tất cả nhưng không thấy người gửi', async (t) => {
  const { an, binh, call, send, workflow } = await setup(t);
  await send(binh, 'Của Bình');
  await send(an, 'Của An');
  const mine = await workflow(binh);
  assert.deepEqual(mine.feedback.map(({ id }) => id), ['FB-1']);
  assert.equal(mine.phases.reduce((total, { count }) => total + count, 0), 1);
  const all = await workflow(an);
  assert.deepEqual(all.feedback.map(({ id }) => id), ['FB-2', 'FB-1']);
  assert.equal(all.phases.reduce((total, { count }) => total + count, 0), 2);
  assert.doesNotMatch(await (await call('GET', '/api/v1/workflows/1/roadmap', { cookie: an })).text(), /example\.com|user/i);
});

test('snapshot cập nhật phase, số đếm, link PR và thời điểm đọc GitHub', async (t) => {
  const { binh, clock, call, send, workflow, snapshot } = await setup(t);
  await send(binh, 'Hỏng');
  clock.now = 60_000;
  assert.equal((await snapshot({ settings: [], pulls: [pull] })).status, 204);
  const { updatedAt, phases, feedback } = await workflow(binh);
  assert.equal(updatedAt, '1970-01-01T00:01:00.000Z');
  assert.deepEqual(phases.filter(({ count }) => count > 0), [{ key: 'review', count: 1 }]);
  assert.equal(feedback[0]!.currentPhase, 'review');
  assert.equal(feedback[0]!.prUrl, pull.url);
  clock.now = 120_000;
  await snapshot({ settings: [], pulls: null });
  assert.equal((await workflow(binh)).updatedAt, '1970-01-01T00:01:00.000Z');
  await call('POST', '/internal/releases', { body: { status: 'success' }, token: 'deployer' });
  assert.equal((await workflow(binh)).feedback[0]!.phases[5]!.status, 'done');
});

test('Hermes chỉ báo được lúc bắt đầu sửa', async (t) => {
  const { binh, call, send, workflow, snapshot } = await setup(t);
  await send(binh, 'Hỏng');
  const fix = (id: number, token: string) => call('POST', `/internal/feedback/${id}/fixes`, { token, origin: null });
  assert.equal((await fix(1, 'deployer')).status, 401);
  assert.equal((await fix(9, 'hermes')).status, 404);
  assert.equal((await fix(1, 'hermes')).status, 204);
  assert.equal((await fix(1, 'hermes')).status, 204);
  assert.equal((await workflow(binh)).feedback[0]!.phases[2]!.status, 'running');
  assert.equal((await snapshot({ settings: [], pulls: [pull] }, 'hermes')).status, 401);
});

test('từ chối snapshot sai mà không ghi dở dang hay lộ giá trị', async (t) => {
  const { an, binh, send, workflow, snapshot, settings } = await setup(t);
  await send(binh, 'Hỏng');
  const bad = [
    {}, { settings: [], pulls: 'x' }, { settings: [{ ...secret, phase: 'khác' }], pulls: null },
    { settings: [{ ...secret, name: 5 }], pulls: null }, { settings: [secret], pulls: [pull, { ...pull, state: 'x' }] },
    { settings: [], pulls: [{ ...pull, url: 'javascript:alert(1)' }] }, { settings: [], pulls: [{ ...pull, number: 0 }] },
    { settings: [], pulls: [{ ...pull, ci: 'x' }] },
  ];
  for (const body of bad) {
    const response = await snapshot(body);
    assert.equal(response.status, 400);
    assert.doesNotMatch(await response.text(), /sk-that/);
  }
  assert.equal((await workflow(binh)).feedback[0]!.prUrl, null);
  assert.deepEqual(await dataOf(await settings(an)), { syncedAt: null, settings: [] });
});

test('chỉ admin xem được config nguyên giá trị của từng phase', async (t) => {
  const { an, binh, call, clock, snapshot, settings } = await setup(t);
  assert.deepEqual(await dataOf(await settings(an)), { syncedAt: null, settings: [] });
  clock.now = 1000;
  await snapshot({ settings: [secret, channel], pulls: null });
  const response = await settings(an);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const syncedAt = '1970-01-01T00:00:01.000Z';
  assert.deepEqual(await dataOf(response), { syncedAt, settings: [{ name: 'ANTHROPIC_API_KEY', value: 'sk-that', secret: true }] });
  assert.deepEqual(await dataOf(await settings(an, 'review')), { syncedAt, settings: [] });
  assert.equal((await settings(an, 'khac')).status, 404);
  assert.equal((await call('GET', '/api/v1/workflows/9/roadmap', { cookie: an })).status, 404);
  const denied = await settings(binh);
  assert.equal(denied.status, 404);
  assert.doesNotMatch(await denied.text(), /sk-that|admin/i);
});

test('key không vào database, log, roadmap hay API của Hermes', async (t) => {
  const logs = (['log', 'error', 'warn', 'info'] as const).map((name) => t.mock.method(console, name, () => {}));
  const { binh, db, call, send, snapshot } = await setup(t);
  await send(binh, 'Hỏng');
  await snapshot({ settings: [secret], pulls: [pull] });
  await snapshot({ settings: [secret], pulls: 'sai' });
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[];
  const stored = tables.map(({ name }) => JSON.stringify(db.prepare(`SELECT * FROM "${name}"`).all())).join();
  const seen = [
    stored,
    await (await call('GET', '/api/v1/workflows/1/roadmap', { cookie: binh })).text(),
    await (await call('GET', '/internal/feedback/1', { token: 'hermes' })).text(),
    JSON.stringify(logs.flatMap(({ mock }) => mock.calls.map((entry) => entry.arguments))),
  ].join();
  assert.doesNotMatch(seen, /sk-that/);
});

test('danh sách có tối đa 50 góp ý mới nhất, số đếm tính trên tất cả', async (t) => {
  const { an, db, workflow } = await setup(t);
  const insert = db.prepare("INSERT INTO feedback (user_id, message, page, app_version, created_at) VALUES (2, 'x', '/', 'v1', 0)");
  for (let i = 0; i < 60; i++) insert.run();
  const { feedback, phases } = await workflow(an);
  assert.equal(feedback.length, 50);
  assert.equal(feedback[0]!.id, 'FB-60');
  assert.equal(phases[1]!.count, 60);
});
