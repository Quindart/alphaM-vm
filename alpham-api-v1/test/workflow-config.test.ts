import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import type { Schemas } from '../src/api.ts';
import { dataOf, KEY, start } from './start.ts';

type Detail = Schemas['WorkflowDetail'];
type Configs = Schemas['WorkflowConfigs']['workflows'];

const setting = (phase: string, name: string, value: string) => ({ phase, name, value, secret: true });
const seed = [
  setting('notified', 'SLACK_FEEDBACK_BOT_TOKEN', 'xoxb-gopy'), setting('notified', 'SLACK_FEEDBACK_CHANNEL_ID', 'C0MAIN'),
  setting('fix', 'model.provider', 'anthropic'), setting('fix', 'model.default', 'claude-x'),
  setting('fix', 'SLACK_BOT_TOKEN', 'xoxb-hermes'), setting('fix', 'SLACK_APP_TOKEN', 'xapp-hermes'),
  setting('fix', 'SLACK_ALLOWED_USERS', 'U1'), setting('fix', 'SLACK_ALLOWED_CHANNELS', 'C0MAIN'),
  setting('fix', 'ANTHROPIC_API_KEY', 'sk-goc'), setting('checks', 'GITHUB_REPO', 'o/r'),
];
const idea = { name: 'Ý tưởng', channelId: 'C0IDEA', hermesBotToken: 'xoxb-moi', hermesAppToken: 'xapp-moi' };
const own = { ...idea, provider: 'openrouter', model: 'a/b', apiKey: 'sk-rieng', feedbackBotToken: 'xoxb-gopy2', allowedUsers: 'U2,W3' };

async function setup(t: TestContext, options: { encryptionKey?: string | null; seeded?: boolean } = {}) {
  const context = await start(t, options);
  const { call, login } = context;
  const an = await login('an');
  const binh = await login('binh');
  const snapshot = (body: object = {}) =>
    call('POST', '/internal/workflow-snapshots', { body: { settings: seed, pulls: null, ...body }, token: 'deployer', origin: null });
  if (options.seeded !== false) await snapshot();
  const create = (body: unknown, cookie = an) => call('POST', '/api/v1/workflows', { cookie, body });
  const patch = (id: number, body: unknown, cookie = an) => call('PATCH', `/api/v1/workflows/${id}`, { cookie, body });
  const detail = async (id: number) => (await dataOf(await call('GET', `/api/v1/workflows/${id}`, { cookie: an }))) as Detail;
  const list = async (cookie = an) => (await dataOf(await call('GET', '/api/v1/workflows', { cookie }))) as Schemas['Workflow'][];
  const configs = async () =>
    ((await (await call('GET', '/internal/workflow-configs', { token: 'deployer' })).json()) as { workflows: Configs }).workflows;
  const fields = async (response: Response) => {
    assert.equal(response.status, 400);
    return ((await response.json()) as Schemas['ErrorEnvelope']).error.fields ?? {};
  };
  const apply = async (error: string | null = null) =>
    snapshot({ workflows: (await configs()).map(({ id, revision }) => ({ id, revision, error })) });
  return { ...context, an, binh, snapshot, create, patch, detail, list, configs, fields, apply };
}

test('nhập key hiện có vào workflow mặc định đúng một lần', async (t) => {
  const { detail, snapshot, patch, configs } = await setup(t);
  const { workflow, config } = await detail(1);
  assert.deepEqual(workflow, { id: 1, name: 'Góp ý chung', isDefault: true, enabled: true, status: 'pending', error: null, feedbackCount: 0 });
  assert.deepEqual(config, {
    channelId: 'C0MAIN', hermesBotToken: 'xoxb-hermes', hermesAppToken: 'xapp-hermes', feedbackBotToken: 'xoxb-gopy',
    allowedUsers: 'U1', provider: 'anthropic', model: 'claude-x', apiKey: 'sk-goc',
  });
  assert.equal((await patch(1, { model: 'claude-y' })).status, 200);
  await snapshot();
  assert.equal((await configs())[0]!.config.model, 'claude-y');
});

test('snapshot thiếu key thì chưa nhập, đợi lần sau', async (t) => {
  const { snapshot, detail, configs } = await setup(t, { seeded: false });
  await snapshot({ settings: seed.slice(0, 3) });
  assert.equal((await detail(1)).config, null);
  assert.deepEqual(await configs(), []);
  await snapshot();
  assert.equal((await configs()).length, 1);
});

test('tạo workflow: thử key, gửi tin chào, kế thừa ô trống, chờ rồi sẵn sàng', async (t) => {
  const { create, slack, configs, detail, apply, list } = await setup(t);
  const response = await create(idea);
  assert.equal(response.status, 201);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const { workflow, config } = (await dataOf(response)) as Detail;
  assert.deepEqual([workflow.id, workflow.status, config!.apiKey, config!.channelId], [2, 'pending', '', 'C0IDEA']);
  assert.deepEqual(slack.messages.map(({ token, channel }) => [token, channel]), [['xoxb-gopy', 'C0IDEA']]);
  assert.match(slack.messages[0]!.text, /Ý tưởng/);
  const [main, second] = await configs();
  assert.deepEqual(second!.config, { ...main!.config, channelId: 'C0IDEA', hermesBotToken: 'xoxb-moi', hermesAppToken: 'xapp-moi' });
  assert.notEqual(main!.revision, second!.revision);
  await apply();
  assert.deepEqual((await list()).map(({ status }) => status), ['ready', 'ready']);
  assert.equal((await detail(2)).workflow.status, 'ready');
});

test('cấu hình riêng đủ mọi ô thì không kế thừa', async (t) => {
  const { create, configs, slack } = await setup(t);
  assert.equal((await create(own)).status, 201);
  const { name: _, ...config } = own;
  assert.deepEqual((await configs())[1]!.config, config);
  assert.equal(slack.messages[0]!.token, 'xoxb-gopy2');
});

test('báo lỗi đúng ô, không lưu và không gửi tin chào', async (t) => {
  const { create, fields, list, slack } = await setup(t);
  const cases: [object, string[]][] = [
    [{}, ['channelId', 'hermesAppToken', 'hermesBotToken', 'name']],
    [{ ...idea, name: 'x'.repeat(41) }, ['name']], [{ ...idea, name: 'góp ý chung' }, ['name']],
    [{ ...idea, channelId: '#kenh' }, ['channelId']], [{ ...idea, channelId: 'C0MAIN' }, ['channelId']],
    [{ ...idea, hermesBotToken: 'xapp-moi' }, ['hermesBotToken']], [{ ...idea, hermesBotToken: 'xoxb-hermes' }, ['hermesBotToken']],
    [{ ...idea, hermesBotToken: 'xoxb-gopy' }, ['hermesBotToken']], [{ ...idea, hermesAppToken: 'xapp-hermes' }, ['hermesAppToken']],
    [{ ...idea, hermesBotToken: 'xoxb-a\nX=1' }, ['hermesBotToken']], [{ ...idea, allowedUsers: 'an' }, ['allowedUsers']],
    [{ ...idea, apiKey: 'sk-1' }, ['model', 'provider']], [{ ...idea, provider: 'khac', model: 'm', apiKey: 'k' }, ['provider']],
    [{ ...idea, hermesBotToken: 'xoxb-sai' }, ['hermesBotToken']], [{ ...idea, hermesAppToken: 'xapp-sai' }, ['hermesAppToken']],
    [{ ...idea, feedbackBotToken: 'xoxb-sai' }, ['feedbackBotToken']], [{ ...own, apiKey: 'sk-sai' }, ['apiKey']],
    [{ ...own, provider: 'anthropic', model: 'khong-co' }, ['model']], [{ ...idea, channelId: 'C0CHUAMOI' }, ['channelId']],
    [{ ...idea, name: 5 }, ['name']],
  ];
  for (const [body, expected] of cases) {
    const response = await create(body);
    assert.deepEqual(Object.keys(await fields(response)).sort(), expected, JSON.stringify(body));
  }
  assert.equal((await list()).length, 1);
  assert.deepEqual(slack.messages, []);
});

test('đổi workflow mặc định thì workflow kế thừa phải áp dụng lại', async (t) => {
  const { create, patch, apply, list, configs } = await setup(t);
  await create(idea);
  await apply();
  assert.equal((await patch(1, { apiKey: 'sk-moi' })).status, 200);
  assert.deepEqual((await list()).map(({ status }) => status), ['pending', 'pending']);
  assert.equal((await configs())[1]!.config.apiKey, 'sk-moi');
});

test('sửa workflow: giữ trường không gửi, xoá trắng để dùng chung, chỉ thử lại phần đổi', async (t) => {
  const { create, patch, detail, slack, configs, fields, apply } = await setup(t);
  await create(own);
  await apply();
  const greeted = slack.messages.length;
  slack.requests.length = 0;
  assert.equal((await patch(2, { name: 'Mới' })).status, 200);
  assert.deepEqual(slack.requests, []);
  assert.equal((await detail(2)).workflow.status, 'ready');
  assert.equal((await patch(2, { provider: '', model: '', apiKey: '' })).status, 200);
  assert.equal((await configs())[1]!.config.apiKey, 'sk-goc');
  assert.deepEqual([slack.messages.length, (await detail(2)).config!.hermesBotToken], [greeted, 'xoxb-moi']);
  assert.deepEqual(Object.keys(await fields(await patch(2, { hermesBotToken: 'xoxb-sai' }))), ['hermesBotToken']);
  assert.equal((await detail(2)).config!.hermesBotToken, 'xoxb-moi');
  assert.equal((await patch(2, { channelId: 'C0NEW' })).status, 200);
  assert.equal(slack.messages.at(-1)!.channel, 'C0NEW');
  assert.deepEqual(Object.keys(await fields(await patch(1, { model: '' }))), ['model']);
  assert.equal((await patch(9, { name: 'x' })).status, 404);
});

test('tắt và bật lại, không tắt được workflow mặc định', async (t) => {
  const { create, patch, list, configs, fields, call, binh, apply } = await setup(t);
  await create(idea);
  await apply();
  const send = (workflowId?: number) => call('POST', '/api/v1/feedback', { cookie: binh, body: { message: 'x', workflowId } });
  assert.equal((await send(2)).status, 201);
  assert.equal((await patch(2, { enabled: false })).status, 200);
  assert.deepEqual((await configs()).map(({ enabled }) => enabled), [true, false]);
  assert.equal((await list())[1]!.status, 'disabled');
  await apply();
  assert.equal((await send(2)).status, 400);
  assert.deepEqual((await list(binh)).map(({ id, enabled, status }) => [id, enabled, status]), [[1, true, null], [2, false, null]]);
  assert.equal((await patch(2, { enabled: true })).status, 200);
  assert.equal((await list())[1]!.status, 'pending');
  assert.deepEqual(Object.keys(await fields(await patch(1, { enabled: false }))), ['enabled']);
});

test('góp ý vào đúng workflow, roadmap riêng từng workflow', async (t) => {
  const { create, call, binh, db, configs } = await setup(t);
  await create(idea);
  const send = (workflowId?: number) => call('POST', '/api/v1/feedback', { cookie: binh, body: { message: 'x', workflowId } });
  await send();
  await send(1);
  await send(2);
  assert.equal((await send(9)).status, 400);
  assert.equal((await call('POST', '/api/v1/feedback', { cookie: binh, body: { message: 'x', workflowId: 'a' } })).status, 400);
  db.prepare('UPDATE feedback SET workflow_id = NULL WHERE id = 1').run();
  const ids = async (id: number) =>
    ((await dataOf(await call('GET', `/api/v1/workflows/${id}/roadmap`, { cookie: binh }))) as Schemas['Roadmap']).feedback.map((item) => item.id);
  assert.deepEqual([await ids(1), await ids(2)], [['FB-2', 'FB-1'], ['FB-3']]);
  assert.equal((await configs()).length, 2);
});

test('admin thấy số góp ý của từng workflow, góp ý cũ không gắn workflow tính cho mặc định', async (t) => {
  const { create, list, detail, call, an, binh, db } = await setup(t);
  await create(idea);
  assert.deepEqual((await list()).map(({ feedbackCount }) => feedbackCount), [0, 0]);
  const send = (cookie: string, workflowId: number) => call('POST', '/api/v1/feedback', { cookie, body: { message: 'x', workflowId } });
  await send(an, 1);
  await send(binh, 1);
  await send(binh, 1);
  await send(an, 2);
  await send(binh, 2);
  db.prepare('UPDATE feedback SET workflow_id = NULL WHERE id = 1').run();
  assert.deepEqual((await list()).map(({ feedbackCount }) => feedbackCount), [3, 2]);
  assert.equal((await detail(2)).workflow.feedbackCount, 2);
  assert.deepEqual((await list(binh)).map(({ feedbackCount }) => feedbackCount), [null, null]);
});

test('người thường không thấy workflow đang tắt mà họ chưa từng góp ý', async (t) => {
  const { create, patch, list, call, binh } = await setup(t);
  await create(idea);
  await patch(2, { enabled: false });
  assert.deepEqual((await list(binh)).map(({ id }) => id), [1]);
  assert.equal((await call('GET', '/api/v1/workflows/2/roadmap', { cookie: binh })).status, 404);
});

test('chỉ admin tạo, sửa, xem cấu hình; Hermes không đọc được', async (t) => {
  const { create, patch, call, binh, list } = await setup(t);
  assert.equal((await create(idea, binh)).status, 404);
  assert.equal((await patch(1, { name: 'x' }, binh)).status, 404);
  const response = await call('GET', '/api/v1/workflows/1', { cookie: binh });
  assert.equal(response.status, 404);
  assert.equal((await call('GET', '/internal/workflow-configs', { token: 'hermes' })).status, 401);
  assert.deepEqual((await list(binh)).map(({ status, error }) => [status, error]), [[null, null]]);
});

test('phase hiện cấu hình đang dùng của từng workflow, key chung lấy từ snapshot', async (t) => {
  const { create, call, an } = await setup(t);
  await create(idea);
  const values = async (id: number, phase: string) =>
    ((await dataOf(await call('GET', `/api/v1/workflows/${id}/phases/${phase}/settings`, { cookie: an }))) as Schemas['PhaseSettings'])
      .settings.map(({ value }) => value);
  assert.deepEqual(await values(2, 'notified'), ['C0IDEA', 'xoxb-gopy']);
  assert.deepEqual(await values(2, 'fix'), ['anthropic', 'claude-x', 'sk-goc', 'xoxb-moi', 'xapp-moi', 'U1']);
  assert.deepEqual(await values(2, 'checks'), ['o/r']);
  assert.deepEqual(await values(2, 'review'), []);
});

test('database chỉ có dữ liệu mã hoá, log không có key', async (t) => {
  const logs = (['log', 'error', 'warn'] as const).map((name) => t.mock.method(console, name, () => {}));
  const { create, db } = await setup(t);
  await create(own);
  await create({ ...own, name: 'Khác', hermesBotToken: 'xoxb-sai' });
  const stored = JSON.stringify(db.prepare('SELECT * FROM workflows').all());
  const logged = JSON.stringify(logs.flatMap(({ mock }) => mock.calls.map((entry) => entry.arguments)));
  assert.doesNotMatch(stored + logged, /xoxb|xapp|sk-|C0IDEA/);
  assert.ok(!stored.includes(KEY));
});

test('chưa có khoá mã hoá: luồng cũ vẫn chạy, không cho lưu key', async (t) => {
  const { create, configs, detail, call, binh } = await setup(t, { encryptionKey: null });
  assert.deepEqual(await configs(), []);
  assert.match((await detail(1)).workflow.error!, /WORKFLOW_ENCRYPTION_KEY/);
  assert.match(await (await create(idea)).text(), /WORKFLOW_ENCRYPTION_KEY/);
  assert.equal((await call('POST', '/api/v1/feedback', { cookie: binh, body: { message: 'x' } })).status, 201);
});

test('khoá sai: báo lỗi, không tự ghi đè, admin nhập lại được', async (t) => {
  const { create, db, detail, snapshot, configs, patch } = await setup(t);
  await create(idea);
  const config = (await detail(1)).config!;
  const broken = db.prepare('SELECT config FROM workflows WHERE id = 1').get() as { config: string };
  db.prepare("UPDATE workflows SET config = 'v1:hong' WHERE id = 1").run();
  await snapshot();
  assert.equal((db.prepare('SELECT config FROM workflows WHERE id = 1').get() as { config: string }).config, 'v1:hong');
  const { workflow, config: missing } = await detail(1);
  assert.deepEqual([workflow.status, missing], ['failed', null]);
  assert.deepEqual(await configs(), []);
  assert.equal((await patch(1, config)).status, 200);
  assert.notEqual(broken.config, 'v1:hong');
  assert.equal((await configs()).length, 2);
});

test('kết quả áp dụng lỗi hiện cho admin, kết quả của revision cũ bị bỏ qua', async (t) => {
  const { apply, list, snapshot } = await setup(t);
  await apply('Hermes không nối được Slack');
  assert.deepEqual((await list()).map(({ status, error }) => [status, error]), [['failed', 'Hermes không nối được Slack']]);
  await snapshot({ workflows: [{ id: 1, revision: 'cu', error: null }] });
  assert.equal((await list())[0]!.status, 'failed');
  assert.equal((await snapshot({ workflows: [{ id: 'x', revision: 1 }] })).status, 400);
});
