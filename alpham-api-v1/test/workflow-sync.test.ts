import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, type TestContext } from 'node:test';

const script = fileURLToPath(new URL('../../deploy/workflow-sync.py', import.meta.url));

interface Setting { phase: string; name: string; value: string; secret: boolean }
interface Received { auth: string | undefined; path: string; body: { settings: Setting[]; pulls: unknown } }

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
  const server = createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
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
  write('etc/hermes.env', 'SLACK_BOT_TOKEN=xoxb-h\nSLACK_ALLOWED_USERS=U1\nOPENAI_API_KEY=\nFEEDBACK_API_URL=http://cu\n');
  write('etc/github-app.env', 'GITHUB_REPO=o/r\nGITHUB_APP_ID=5\n');
  write('etc/github-app.pem', '-----BEGIN-----\nabc\n-----END-----\n');
  write('etc/deployer.env', `APP_IMAGE=img\nAPP_URL=${url}\nINTERNAL_DEPLOYER_TOKEN=secret-token\n`);
  write('token', 'ghs_x\n');
  write('config.yaml', 'model:\n  provider: anthropic\n  default: claude-x\nagent:\n  max_turns: 80\n');

  const sync = () =>
    new Promise<{ status: number | null; output: string }>((resolve) => {
      const child = spawn('python3', [script], {
        env: {
          PATH: process.env.PATH, GITHUB_API_URL: url, CONFIG_DIR: join(dir, 'etc'),
          GITHUB_TOKEN_FILE: join(dir, 'token'), HERMES_CONFIG_FILE: join(dir, 'config.yaml'),
        },
      });
      let output = '';
      child.stdout.on('data', (chunk) => (output += chunk));
      child.stderr.on('data', (chunk) => (output += chunk));
      child.on('close', (status) => resolve({ status, output }));
    });
  return { sync, received, asked, dir };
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
