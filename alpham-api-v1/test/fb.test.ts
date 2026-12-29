import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, type TestContext } from 'node:test';

const script = fileURLToPath(new URL('../../hermes/fb', import.meta.url));

function start(t: TestContext, options: { reportFails?: boolean; reportStatus?: number; pr?: string } = {}) {
  const reportStatus = options.reportStatus ?? (options.reportFails ? 500 : 204);
  const dir = mkdtempSync(join(tmpdir(), 'fb-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const fakes = {
    gh: `echo "${options.pr ?? ''}"`,
    curl: `echo "curl \${@: -1}" >> "$FAKE/log"
[[ $* != *"/fixes"* ]] && exit 0
[[ $* == *"%{http_code}"* ]] && printf ${reportStatus}
[[ ${reportStatus} -lt 400 ]] || exit 22`,
    git: 'echo "git $1" >> "$FAKE/log"; exit 9',
    jq: 'cat',
    rm: 'exit 0',
  };
  writeFileSync(join(dir, 'log'), '');
  for (const [name, body] of Object.entries(fakes)) {
    writeFileSync(join(dir, name), `#!/bin/bash\n${body}\n`);
    chmodSync(join(dir, name), 0o755);
  }
  const { status, stdout, stderr } = spawnSync('bash', [script, 'start', '3'], {
    encoding: 'utf8',
    env: { PATH: `${dir}:${process.env.PATH}`, FAKE: dir, GITHUB_REPO: 'o/r', FEEDBACK_API_URL: 'http://app', FEEDBACK_API_TOKEN: 'secret' },
  });
  return { status, stdout, stderr, log: readFileSync(join(dir, 'log'), 'utf8').trim().split('\n').filter(Boolean) };
}

const steps = ['curl http://app/internal/feedback/3', 'curl http://app/internal/feedback/3/fixes', 'git clone'];

test('fb start báo app trước khi bắt đầu sửa', (t) => {
  assert.deepEqual(start(t).log, steps);
});

test('không báo được thì vẫn sửa tiếp', (t) => {
  const { log, stderr } = start(t, { reportFails: true });
  assert.deepEqual(log, steps);
  assert.match(stderr, /Không báo được tiến độ/);
});

test('đã có PR thì không báo bắt đầu lại', (t) => {
  assert.deepEqual(start(t, { pr: 'https://github.com/o/r/pull/1' }).log, []);
});

test('góp ý đã đóng thì dừng trước khi clone', (t) => {
  const { status, stdout, log } = start(t, { reportStatus: 409 });
  assert.equal(status, 0);
  assert.match(stdout, /^GÓP Ý ĐÃ ĐÓNG$/m);
  assert.deepEqual(log, steps.slice(0, 2));
});
