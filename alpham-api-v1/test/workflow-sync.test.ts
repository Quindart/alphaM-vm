import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, type TestContext } from 'node:test';

const template = fileURLToPath(new URL('../../hermes/config.yaml', import.meta.url));
const script = fileURLToPath(new URL('../../deploy/workflow-sync.py', import.meta.url));

interface Setting { phase: string; name: string; value: string; secret: boolean }
interface Result { id: number; revision: string; error: string | null }
interface Received { auth: string | undefined; path: string; body: { settings: Setting[]; pulls: unknown; workflows: Result[] } }

const repo = { full_name: 'o/r' };
const pr = (number: number, ref: string, more: object = {}) => ({
  number, html_url: `https://github.com/o/r/pull/${number}`, state: 'open', merged_at: null,
  head: { ref, sha: `sha${number}`, repo }, ...more,
});
const run = (file: string, more: object) => ({
  path: `.github/workflows/${file}.yml`, status: 'completed', conclusion: 'success', head_sha: 'x',
  created_at: '2026-12-27T10:00:00Z', ...more,
});

async function setup(t: TestContext, github: { pulls?: unknown; runs?: unknown[]; status?: number }) {
  const received: Received[] = [];
  const asked: string[] = [];
  const app: { workflows: unknown[] | null } = { workflows: null };
  const server = createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    if (req.url === '/internal/workflow-configs') {
      res.writeHead(app.workflows ? 200 : 404, { 'content-type': 'application/json', connection: 'close' });
      res.end(JSON.stringify({ workflows: app.workflows }));
      return;
    }
    if (req.url!.startsWith('/internal')) {
      received.push({ auth: req.headers.authorization, path: req.url!, body: JSON.parse(raw) });
      res.writeHead(204, { connection: 'close' }).end();
      return;
    }
    asked.push(`${req.headers.authorization} ${req.url}`);
    res.writeHead(github.status ?? 200, { 'content-type': 'application/json', connection: 'close' });
    res.end(JSON.stringify(req.url!.includes('/pulls') ? github.pulls ?? [] : { workflow_runs: github.runs ?? [] }));
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  const dir = mkdtempSync(join(tmpdir(), 'sync-'));
  t.after(() => rmSync(dir, { recursive: true }));
  mkdirSync(join(dir, 'etc'));
  const write = (name: string, text: string) => writeFileSync(join(dir, name), text);
  write('etc/app.env', '# ghi chú\nPORT=3000\nSLACK_FEEDBACK_BOT_TOKEN=xoxb-a=b\nSLACK_FEEDBACK_CHANNEL_ID=C1\nADMIN_EMAILS=an@example.com\n');
  write('etc/hermes.env', 'SLACK_BOT_TOKEN=xoxb-h\nSLACK_ALLOWED_USERS=U1\nOPENAI_API_KEY=\nFEEDBACK_API_URL=http://cu\nFEEDBACK_API_TOKEN=fb-token\n');
  write('etc/github-app.env', 'GITHUB_REPO=o/r\nGITHUB_APP_ID=5\n');
  write('etc/github-app.pem', '-----BEGIN-----\nabc\n-----END-----\n');
  write('etc/deployer.env', `APP_IMAGE=img\nAPP_URL=${url}\nINTERNAL_DEPLOYER_TOKEN=secret-token\n`);
  write('token', 'ghs_x\n');
  mkdirSync(join(dir, 'home'));
  write('home/config.yaml', 'model:\n  provider: anthropic\n  default: claude-x\nagent:\n  max_turns: 80\n');
  const read = (name: string) => readFileSync(join(dir, name), 'utf8');

  const sync = () =>
    new Promise<{ status: number | null; output: string }>((resolve) => {
      const child = spawn('python3', [script], {
        env: {
          PATH: process.env.PATH, GITHUB_API_URL: url, CONFIG_DIR: join(dir, 'etc'),
          GITHUB_TOKEN_FILE: join(dir, 'token'), HERMES_HOME: join(dir, 'home'), HERMES_TEMPLATE: template,
          FEEDBACK_API_URL: 'http://10.0.0.5:3000', WAIT_SECONDS: '0', TZ: 'UTC',
        },
      });
      let output = '';
      child.stdout.on('data', (chunk) => (output += chunk));
      child.stderr.on('data', (chunk) => (output += chunk));
      child.on('close', (status) => resolve({ status, output }));
    });
  return { sync, received, asked, dir, app, write, read };
}

test('gửi config đúng phase, bỏ giá trị trống và biến không thuộc workflow', async (t) => {
  const { sync, received, asked } = await setup(t, {});
  const { status, output } = await sync();
  assert.equal(status, 0, output);
  assert.equal(received[0]!.path, '/internal/workflow-snapshots');
  assert.equal(received[0]!.auth, 'Bearer secret-token');
  assert.ok(asked.every((line) => line.startsWith('Bearer ghs_x /repos/o/r/')));
  const { settings } = received[0]!.body;
  const of = (phase: string) => settings.filter((item) => item.phase === phase).map(({ name, value, secret }) => [name, value, secret]);
  assert.deepEqual(of('notified'), [['SLACK_FEEDBACK_BOT_TOKEN', 'xoxb-a=b', true], ['SLACK_FEEDBACK_CHANNEL_ID', 'C1', false]]);
  assert.deepEqual(of('result'), of('notified'));
  assert.deepEqual(of('fix'), [
    ['model.provider', 'anthropic', false], ['model.default', 'claude-x', false],
    ['SLACK_BOT_TOKEN', 'xoxb-h', true], ['SLACK_ALLOWED_USERS', 'U1', false],
    ['FEEDBACK_API_TOKEN', 'fb-token', true],
  ]);
  assert.deepEqual(of('checks'), [
    ['GITHUB_REPO', 'o/r', false], ['GITHUB_APP_ID', '5', false],
    ['github-app.pem', '-----BEGIN-----\nabc\n-----END-----', true],
  ]);
  assert.deepEqual(of('deploy').map(([name]) => name), ['APP_IMAGE', 'APP_URL', 'INTERNAL_DEPLOYER_TOKEN']);
  assert.deepEqual([...of('received'), ...of('review')], []);
  assert.doesNotMatch(output, /secret-token|xoxb|ghs_x/);
});

test('ghép PR với CI theo commit, chỉ nhận nhánh fix/FB trong chính repo', async (t) => {
  const { sync, received } = await setup(t, {
    pulls: [
      pr(9, 'fix/FB-1'), pr(4, 'fix/FB-1', { state: 'closed' }), pr(5, 'fix/FB-2'), pr(6, 'feat/x'),
      pr(10, 'fix/FB-3', { head: { ref: 'fix/FB-3', sha: 'a', repo: { full_name: 'la/r' } } }),
      pr(11, 'fix/FB-4', { head: { ref: 'fix/FB-4', sha: 'a', repo: null } }),
      pr(12, 'fix/FB-5'), pr(13, 'fix/FB-6x'),
    ],
    runs: [
      run('ci', { head_sha: 'sha9', status: 'in_progress', conclusion: null }), run('ci', { head_sha: 'sha9', conclusion: 'failure' }),
      run('ci', { head_sha: 'sha5' }), run('spec-check', { head_sha: 'sha12', conclusion: 'failure' }),
    ],
  });
  await sync();
  const url = (number: number) => `https://github.com/o/r/pull/${number}`;
  assert.deepEqual(received[0]!.body.pulls, [
    { feedbackId: 1, number: 9, url: url(9), state: 'open', ci: 'running', build: null },
    { feedbackId: 2, number: 5, url: url(5), state: 'open', ci: 'success', build: null },
    { feedbackId: 5, number: 12, url: url(12), state: 'open', ci: null, build: null },
  ]);
});

test('build tính theo lần Release mới nhất sau lúc merge', async (t) => {
  const merged = (number: number, id: number, at: string) => pr(number, `fix/FB-${id}`, { state: 'closed', merged_at: at });
  const { sync, received } = await setup(t, {
    pulls: [merged(3, 3, '2026-12-27T12:00:00Z'), merged(2, 2, '2026-12-27T10:30:00Z'), merged(1, 1, '2026-12-27T09:00:00Z')],
    runs: [
      run('release', { created_at: '2026-12-27T11:00:00Z', conclusion: 'failure' }),
      run('release', { created_at: '2026-12-27T10:00:00Z' }),
    ],
  });
  await sync();
  const pulls = received[0]!.body.pulls as { feedbackId: number; state: string; build: string | null }[];
  assert.deepEqual(pulls.map(({ feedbackId, state, build }) => [feedbackId, state, build]), [
    [3, 'merged', null], [2, 'merged', 'failure'], [1, 'merged', 'failure'],
  ]);
});

test('GitHub lỗi hoặc thiếu token vẫn gửi config', async (t) => {
  const { sync, received, dir } = await setup(t, { status: 500 });
  const { status, output } = await sync();
  assert.equal(status, 0);
  assert.match(output, /GitHub/);
  assert.equal(received[0]!.body.pulls, null);
  assert.ok(received[0]!.body.settings.length > 0);
  rmSync(join(dir, 'token'));
  assert.equal((await sync()).status, 0);
  assert.equal(received[1]!.body.pulls, null);
});

const workflow = (id: number, more: object = {}, config: object = {}) => ({
  id, isDefault: id === 1, enabled: true, revision: `r${id}`, ...more,
  config: {
    channelId: `C0W${id}`, hermesBotToken: `xoxb-${id}`, hermesAppToken: `xapp-${id}`, feedbackBotToken: 'xoxb-gopy',
    allowedUsers: 'U1,U2', provider: 'anthropic', model: 'claude-y', apiKey: 'sk-1', ...config,
  },
});

test('ghi mỗi workflow vào profile Hermes riêng, chỉ ghi lại khi có thay đổi', async (t) => {
  const { sync, app, read, dir } = await setup(t, {});
  app.workflows = [workflow(1), workflow(2, {}, { provider: 'openai', model: 'gpt-x', apiKey: 'sk-2' })];
  const { status, output } = await sync();
  assert.equal(status, 0, output);
  assert.equal(
    read('home/.env'),
    'SLACK_BOT_TOKEN=xoxb-1\nSLACK_APP_TOKEN=xapp-1\nSLACK_ALLOWED_USERS=U1,U2\nSLACK_ALLOWED_CHANNELS=C0W1\nSLACK_DISABLE_DMS=true\n' +
      'ANTHROPIC_API_KEY=sk-1\nFEEDBACK_API_URL=http://10.0.0.5:3000\nFEEDBACK_API_TOKEN=fb-token\n',
  );
  assert.match(read('home/profiles/w2/.env'), /^SLACK_BOT_TOKEN=xoxb-2\n[^]*OPENAI_API_KEY=sk-2\n/);
  const yaml = read('home/profiles/w2/config.yaml');
  assert.match(yaml, /provider: "openai-api"\n {2}default: "gpt-x"/);
  assert.match(yaml, /id: "C0W2"/);
  assert.match(yaml, /GITHUB_REPO: "o\/r"/);
  assert.match(yaml, /max_concurrent_sessions: 1/);
  assert.doesNotMatch(yaml + read('home/config.yaml'), /^[^#]*@[A-Z]+@/m);
  assert.equal(statSync(join(dir, 'home/profiles/w2/.env')).mode & 0o777, 0o600);
  assert.doesNotMatch(output, /xoxb|xapp|sk-/);

  const path = join(dir, 'home/config.yaml');
  writeFileSync(path, `${read('home/config.yaml')}gateway:\n  multiplex_profiles: true\n`);
  utimesSync(path, 1, 1);
  await sync();
  assert.equal(statSync(path).mtimeMs, 1000);
  app.workflows = [workflow(1, {}, { model: 'claude-z' }), workflow(2)];
  await sync();
  assert.match(read('home/config.yaml'), /claude-z/);
});

test('tắt thì tạm dừng profile và giữ dữ liệu, bật thì chạy lại', async (t) => {
  const { sync, app, dir, received } = await setup(t, {});
  const parked = () => existsSync(join(dir, 'home/profiles/w2/gateway.parked'));
  app.workflows = [workflow(1), workflow(2)];
  await sync();
  assert.equal(parked(), false);
  app.workflows = [workflow(1), workflow(2, { enabled: false, revision: 'tat' })];
  await sync();
  assert.equal(parked(), true);
  assert.ok(existsSync(join(dir, 'home/profiles/w2/.env')));
  assert.deepEqual(received.at(-1)!.body.workflows.filter(({ id }) => id === 2), [{ id: 2, revision: 'tat', error: null }]);
  app.workflows = [workflow(1), workflow(2)];
  await sync();
  assert.equal(parked(), false);
});

test('báo sẵn sàng khi Hermes đã nối Slack, báo lỗi khi quá lâu', async (t) => {
  const { sync, app, dir, write, received } = await setup(t, {});
  const results = () => received.at(-1)!.body.workflows;
  const state = (value: string) =>
    write('home/gateway_state.json', JSON.stringify({ gateway_state: 'running', platforms: { slack: { state: value, updated_at: new Date().toISOString() } } }));
  const log = (line: string) => write('home/logs/gateway.log', `${new Date().toISOString().replace('T', ' ').slice(0, 19)},999 INFO gateway.run: ${line}\n`);
  const age = (home: string) => utimesSync(join(dir, home, '.workflow-digest'), Date.now() / 1000 - 600, Date.now() / 1000 - 600);
  mkdirSync(join(dir, 'home/logs'));
  app.workflows = [workflow(1), workflow(2)];
  await sync();
  assert.deepEqual(results(), []);

  state('connected');
  log('✗ slack failed to connect (profile: w2)');
  await sync();
  assert.deepEqual(results(), [{ id: 1, revision: 'r1', error: null }]);

  age('home/profiles/w2');
  await sync();
  assert.match(results()[1]!.error!, /Slack/);

  log('✓ slack connected (profile: w2)');
  await sync();
  assert.deepEqual(results()[1], { id: 2, revision: 'r2', error: null });

  write('home/logs/gateway.log', '');
  await sync();
  assert.deepEqual(results()[1], { id: 2, revision: 'r2', error: null });

  state('retrying');
  age('home');
  await sync();
  assert.match(results()[0]!.error!, /Slack/);
});

test('từ chối giá trị có xuống dòng, vẫn áp dụng workflow khác', async (t) => {
  const { sync, app, dir, received } = await setup(t, {});
  app.workflows = [workflow(1), workflow(2, {}, { apiKey: 'sk\nX=1' }), workflow(3)];
  assert.equal((await sync()).status, 0);
  assert.equal(existsSync(join(dir, 'home/profiles/w2')), false);
  assert.ok(existsSync(join(dir, 'home/profiles/w3/.env')));
  assert.equal(received[0]!.body.workflows[0]!.id, 2);
  assert.ok(received[0]!.body.workflows[0]!.error);
});

test('app chưa có cấu hình thì giữ nguyên file của Hermes', async (t) => {
  const { sync, app, read, received } = await setup(t, {});
  const before = read('home/config.yaml');
  for (const workflows of [null, []]) {
    app.workflows = workflows;
    assert.equal((await sync()).status, 0);
    assert.equal(read('home/config.yaml'), before);
    assert.deepEqual(received.at(-1)!.body.workflows, []);
  }
});
