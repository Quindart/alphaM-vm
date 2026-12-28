import { readFileSync } from 'node:fs';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '@/app/app.tsx';
import './browser.ts';
import type { Workflow, WorkflowConfig } from '@/entities/workflow';
import { hermesManifest } from '@/features/edit-workflow/lib/hermes-manifest.ts';

const KEYS = ['received', 'notified', 'fix', 'checks', 'review', 'deploy', 'result'] as const;
const AT = '2026-12-27T03:00:00.000Z';
const base: WorkflowConfig = {
  channelId: 'C0MAIN', hermesBotToken: 'xoxb-hermes', hermesAppToken: 'xapp-hermes', feedbackBotToken: 'xoxb-gopy',
  allowedUsers: 'U1', provider: 'anthropic', model: 'claude-x', apiKey: 'sk-goc',
};

let isAdmin: boolean;
let workflows: Workflow[];
let configs: Record<number, WorkflowConfig | null>;
let calls: { route: string; body: Record<string, unknown> }[];
let failure: Response | undefined;

const json = (data: unknown, status = 200) => Response.json({ success: true, data }, { status });
const workflow = (id: number, name: string, more: Partial<Workflow> = {}): Workflow => ({
  id, name, isDefault: id === 1, enabled: true, status: isAdmin ? 'ready' : null, error: null, feedbackCount: isAdmin ? 0 : null, ...more,
});

beforeEach(() => {
  localStorage.clear();
  isAdmin = true;
  workflows = [workflow(1, 'Góp ý chung'), workflow(2, 'Ý tưởng')];
  configs = { 1: base, 2: { ...base, channelId: 'C0IDEA', hermesBotToken: 'xoxb-moi', hermesAppToken: 'xapp-moi', feedbackBotToken: '', allowedUsers: '', provider: '', model: '', apiKey: '' } };
  calls = [];
  failure = undefined;
  vi.stubGlobal('fetch', async (request: Request) => {
    const { pathname } = new URL(request.url);
    const id = Number(pathname.split('/')[4]);
    if (request.method === 'GET') {
      if (pathname === '/api/v1/session') return json({ id: 1, email: 'an@example.com', name: 'An', isAdmin });
      if (pathname === '/api/v1/workflows') return json(workflows);
      if (pathname.endsWith('/roadmap')) {
        const phases = KEYS.map((key) => ({ key, status: 'done', at: AT }));
        const item = { id: `FB-${id}`, message: `Góp ý của workflow ${id}`, createdAt: AT, prUrl: null, currentPhase: null, phases };
        return json({ updatedAt: AT, phases: KEYS.map((key) => ({ key, count: 0 })), completed: 1, feedback: [{ ...item, currentPhase: 'fix' }] });
      }
      if (pathname.endsWith('/settings')) return json({ syncedAt: AT, settings: [{ name: 'KENH', value: `kenh-${id}`, secret: false }] });
      return json({ workflow: workflows.find((item) => item.id === id), config: configs[id] });
    }
    const body = await request.json();
    calls.push({ route: `${request.method} ${pathname}`, body });
    if (failure) return failure;
    if (pathname === '/api/v1/feedback') return json({ id: 'FB-9' }, 201);
    if (request.method === 'POST') {
      workflows = [...workflows, workflow(3, body.name, { status: 'pending' })];
      return json({ workflow: workflows.at(-1), config: base }, 201);
    }
    workflows = workflows.map((item) => (item.id === id ? { ...item, ...('enabled' in body ? { enabled: body.enabled, status: body.enabled ? 'pending' : 'disabled' } : {}) } : item));
    return json({ workflow: workflows.find((item) => item.id === id), config: configs[id] });
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function open() {
  render(<App />);
  await screen.findByText('Góp ý của workflow 1');
  return userEvent.setup();
}

const tabs = () => within(screen.getByRole('navigation', { name: 'Workflow' }));
const dialog = (name: string) => within(screen.getByRole('dialog', { name }));
const node = (name: RegExp) => within(screen.getByRole('region', { name: 'Sơ đồ workflow' })).getByRole('button', { name });

test('chọn workflow thì đổi sơ đồ, danh sách và config', async () => {
  const user = await open();
  await user.click(tabs().getByRole('button', { name: /Ý tưởng/ }));
  await screen.findByText('Góp ý của workflow 2');
  expect(screen.queryByText('Góp ý của workflow 1')).toBeNull();
  await user.click(node(/^Báo Slack/));
  await user.click(screen.getByText('Cấu hình và API key'));
  expect(await screen.findByText('kenh-2')).toBeTruthy();
});

test('sơ đồ được nhớ riêng cho từng workflow', async () => {
  const user = await open();
  const style = () => screen.getByRole('group', { name: 'Hermes sửa' }).getAttribute('style');
  const original = style();
  node(/^Hermes sửa/).focus();
  await user.keyboard('{ArrowDown}');
  await user.click(tabs().getByRole('button', { name: /Ý tưởng/ }));
  await screen.findByText('Góp ý của workflow 2');
  expect(style()).toBe(original);
});

test('admin thấy trạng thái và lỗi của workflow', async () => {
  workflows = [workflow(1, 'Góp ý chung'), workflow(2, 'Ý tưởng', { status: 'failed', error: 'Hermes chưa nối được Slack' })];
  const user = await open();
  expect(tabs().getByRole('button', { name: /Góp ý chung/ }).getAttribute('aria-description')).toBe('Sẵn sàng');
  expect(tabs().getByRole('button', { name: /Ý tưởng/ }).getAttribute('aria-description')).toBe('Lỗi');
  await user.click(tabs().getByRole('button', { name: /Ý tưởng/ }));
  expect((await screen.findByRole('alert')).textContent).toBe('Hermes chưa nối được Slack');
});

test('người thường: không có nút quản lý, không có config, một workflow thì không có ô loại góp ý', async () => {
  isAdmin = false;
  workflows = [workflow(1, 'Góp ý chung')];
  const user = await open();
  for (const name of ['Tạo workflow', 'Cài đặt workflow', 'Quản lý workflow']) expect(screen.queryByRole('button', { name })).toBeNull();
  await user.click(node(/^Hermes sửa/));
  expect(screen.getByRole('complementary')).toBeTruthy();
  expect(screen.queryByText('Cấu hình và API key')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Gửi góp ý' }));
  expect(screen.queryByLabelText('Loại góp ý')).toBeNull();
});

test('gửi góp ý vào loại đã chọn, mặc định là workflow đang xem, chỉ hiện loại đang bật', async () => {
  isAdmin = false;
  workflows = [workflow(1, 'Góp ý chung'), workflow(2, 'Ý tưởng'), workflow(3, 'Cũ', { enabled: false })];
  const user = await open();
  await user.click(tabs().getByRole('button', { name: /Ý tưởng/ }));
  await user.click(screen.getByRole('button', { name: 'Gửi góp ý' }));
  const select = screen.getByLabelText<HTMLSelectElement>('Loại góp ý');
  expect([...select.options].map(({ text }) => text)).toEqual(['Góp ý chung', 'Ý tưởng']);
  expect(select.value).toBe('2');
  await user.selectOptions(select, 'Góp ý chung');
  await user.type(screen.getByLabelText(/Bạn gặp lỗi gì/), 'Hay');
  await user.click(dialog('Gửi góp ý').getByRole('button', { name: 'Gửi góp ý' }));
  await screen.findByText('Cảm ơn bạn. Mã góp ý: FB-9');
  expect(calls).toEqual([{ route: 'POST /api/v1/feedback', body: { message: 'Hay', page: '/', workflowId: 1 } }]);
  await screen.findByText('Góp ý của workflow 1');
});

const fillRequired = async (user: ReturnType<typeof userEvent.setup>, panel: ReturnType<typeof dialog>) => {
  for (const [label, value] of [['Tên', 'Báo lỗi'], ['Slack channel ID', 'C0BUG'], ['Hermes bot token', 'xoxb-b'], ['Hermes app token', 'xapp-b']] as const) {
    await user.type(panel.getByLabelText(label), value);
  }
};

test('tạo workflow trong hộp thoại rồi chuyển sang workflow mới', async () => {
  const user = await open();
  await user.click(screen.getByRole('button', { name: 'Tạo workflow' }));
  const panel = dialog('Tạo workflow');
  await fillRequired(user, panel);
  await user.click(panel.getByRole('button', { name: 'Thử key và lưu' }));
  await waitFor(() => expect(tabs().getByRole('button', { name: /Báo lỗi/ }).getAttribute('aria-pressed')).toBe('true'));
  expect(calls).toEqual([
    { route: 'POST /api/v1/workflows', body: { name: 'Báo lỗi', channelId: 'C0BUG', hermesBotToken: 'xoxb-b', hermesAppToken: 'xapp-b' } },
  ]);
  expect(screen.queryByRole('dialog')).toBeNull();
});

const rejectWith = (fields: Record<string, string>) =>
  Response.json({ success: false, error: { code: 'INVALID_REQUEST', message: 'Kiểm tra lại các ô được đánh dấu', fields } }, { status: 400 });

test('hiện lỗi ở đúng ô và giữ nội dung đã nhập', async () => {
  const user = await open();
  await user.click(screen.getByRole('button', { name: 'Tạo workflow' }));
  const panel = dialog('Tạo workflow');
  failure = rejectWith({ hermesBotToken: 'Key bị từ chối' });
  await fillRequired(user, panel);
  await user.click(panel.getByRole('button', { name: 'Thử key và lưu' }));
  expect((await panel.findByRole('alert')).textContent).toBe('Kiểm tra lại các ô được đánh dấu');
  const token = panel.getByLabelText<HTMLInputElement>('Hermes bot token');
  expect(token.getAttribute('aria-invalid')).toBe('true');
  expect(document.getElementById(token.getAttribute('aria-describedby')!)!.textContent).toBe('Key bị từ chối');
  expect(token.value).toBe('xoxb-b');
});

async function editNode(name: RegExp) {
  const user = await open();
  await user.click(node(name));
  const panel = within(screen.getByRole('complementary'));
  await user.click(panel.getByText('Cấu hình và API key'));
  await user.click(await panel.findByRole('button', { name: 'Sửa cấu hình' }));
  return { user, panel };
}

test('sửa ngay tại bước: chỉ có ô của bước đó, chỉ gửi ô đã đổi', async () => {
  const { user, panel } = await editNode(/^Hermes sửa/);
  const model = await panel.findByLabelText<HTMLInputElement>('Model');
  expect(panel.queryByLabelText('Slack channel ID')).toBeNull();
  expect(panel.queryByLabelText('Tên')).toBeNull();
  await user.clear(model);
  await user.type(model, 'claude-y');
  await user.click(panel.getByRole('button', { name: 'Thử key và lưu' }));
  await waitFor(() => expect(calls).toEqual([{ route: 'PATCH /api/v1/workflows/1', body: { model: 'claude-y' } }]));
  expect(await panel.findByRole('button', { name: 'Sửa cấu hình' })).toBeTruthy();
});

test('lỗi ở ô không có trong bước vẫn được nói rõ', async () => {
  const { user, panel } = await editNode(/^Báo Slack/);
  failure = rejectWith({ hermesBotToken: 'bot Hermes chưa được mời' });
  await user.type(await panel.findByLabelText('Slack channel ID'), 'X');
  await user.click(panel.getByRole('button', { name: 'Thử key và lưu' }));
  expect((await panel.findByRole('alert')).textContent).toContain('bot Hermes chưa được mời');
});

test('nút trong mục mở rộng không bị vẽ như tiêu đề của mục', async () => {
  const user = await open();
  await user.click(node(/^Hermes sửa/));
  await user.click(screen.getByText('Cấu hình và API key'));
  const button = await screen.findByRole('button', { name: 'Sửa cấu hình' });
  expect(button.matches('.disclosure > button')).toBe(false);
});

test('bước dùng chung thì chỉ xem', async () => {
  const user = await open();
  await user.click(node(/^Cập nhật app/));
  const panel = within(screen.getByRole('complementary'));
  await user.click(panel.getByText('Cấu hình và API key'));
  expect(await panel.findByText('kenh-1')).toBeTruthy();
  expect(panel.getByText('Dùng chung cho mọi workflow, chỉ xem.')).toBeTruthy();
  expect(panel.queryByRole('button', { name: 'Sửa cấu hình' })).toBeNull();
});

test('hỏi lại trước khi bỏ thay đổi chưa lưu', async () => {
  const { user, panel } = await editNode(/^Hermes sửa/);
  await user.type(await panel.findByLabelText('Model'), 'z');
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  await user.click(node(/^Báo Slack/));
  await user.click(tabs().getByRole('button', { name: /Ý tưởng/ }));
  await user.click(panel.getByRole('button', { name: 'Đóng' }));
  expect(confirm).toHaveBeenCalledTimes(3);
  expect(panel.getByLabelText<HTMLInputElement>('Model').value).toBe('claude-xz');
  confirm.mockReturnValue(true);
  await user.click(node(/^Báo Slack/));
  expect(screen.getByRole('complementary', { name: 'Chi tiết: Báo Slack' })).toBeTruthy();
  await user.click(node(/^Nhận góp ý/));
  expect(confirm).toHaveBeenCalledTimes(4);
  confirm.mockRestore();
});

test('cài đặt workflow: đổi tên, bỏ key AI riêng thì xoá cả nhóm', async () => {
  configs[2] = { ...configs[2]!, provider: 'openai', model: 'gpt-x', apiKey: 'sk-2' };
  const user = await open();
  await user.click(tabs().getByRole('button', { name: /Ý tưởng/ }));
  await user.click(screen.getByRole('button', { name: 'Cài đặt workflow' }));
  const panel = dialog('Cài đặt: Ý tưởng');
  expect((await panel.findByLabelText<HTMLInputElement>('Hermes bot token')).value).toBe('xoxb-moi');
  await user.selectOptions(panel.getByLabelText('Nhà cung cấp AI'), '');
  expect(panel.queryByLabelText('API key AI')).toBeNull();
  await user.click(panel.getByRole('button', { name: 'Thử key và lưu' }));
  await waitFor(() => expect(calls).toEqual([{ route: 'PATCH /api/v1/workflows/2', body: { provider: '', model: '', apiKey: '' } }]));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test('tắt và bật lại trong cài đặt, workflow mặc định không có nút tắt', async () => {
  const user = await open();
  await user.click(screen.getByRole('button', { name: 'Cài đặt workflow' }));
  expect(screen.queryByRole('button', { name: 'Tắt workflow' })).toBeNull();
  await user.click(dialog('Cài đặt: Góp ý chung').getByRole('button', { name: 'Đóng' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  await user.click(tabs().getByRole('button', { name: /Ý tưởng/ }));
  await user.click(screen.getByRole('button', { name: 'Cài đặt workflow' }));
  await user.click(screen.getByRole('button', { name: 'Tắt workflow' }));
  await user.click(await screen.findByRole('button', { name: 'Bật workflow' }));
  await screen.findByRole('button', { name: 'Tắt workflow' });
  expect(calls.map(({ route, body }) => [route, body])).toEqual([
    ['PATCH /api/v1/workflows/2', { enabled: false }], ['PATCH /api/v1/workflows/2', { enabled: true }],
  ]);
});

async function manage() {
  const user = await open();
  await user.click(screen.getByRole('button', { name: 'Quản lý workflow' }));
  return user;
}

const row = (name: string) => within(dialog('Quản lý workflow').getByRole('listitem', { name }));
const pressed = (name: RegExp) => tabs().getByRole('button', { name }).getAttribute('aria-pressed');

test('danh sách quản lý: tên, nhãn mặc định, trạng thái, lỗi và số góp ý của mọi workflow', async () => {
  workflows = [
    workflow(1, 'Góp ý chung', { feedbackCount: 4 }),
    workflow(2, 'Ý tưởng', { status: 'failed', error: 'Hermes chưa nối được Slack' }),
    workflow(3, 'Cũ', { enabled: false, status: 'disabled', feedbackCount: 12 }),
  ];
  await manage();
  const rows = dialog('Quản lý workflow').getAllByRole('listitem');
  expect(rows.map((item) => item.getAttribute('aria-label'))).toEqual(['Góp ý chung', 'Ý tưởng', 'Cũ']);
  for (const text of ['Mặc định', 'Sẵn sàng', '4 góp ý']) expect(row('Góp ý chung').getByText(text)).toBeTruthy();
  for (const text of ['Lỗi', 'Hermes chưa nối được Slack', '0 góp ý']) expect(row('Ý tưởng').getByText(text)).toBeTruthy();
  for (const text of ['Đã tắt', '12 góp ý']) expect(row('Cũ').getByText(text)).toBeTruthy();
  expect(dialog('Quản lý workflow').getAllByText('Mặc định')).toHaveLength(1);
});

test('bấm tên trong danh sách thì đóng danh sách và hiện sơ đồ workflow đó', async () => {
  const user = await manage();
  await user.click(row('Ý tưởng').getByRole('button', { name: 'Ý tưởng' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  await screen.findByText('Góp ý của workflow 2');
  expect(pressed(/Ý tưởng/)).toBe('true');
});

test('tắt workflow ngay trong danh sách, workflow mặc định không có nút tắt', async () => {
  const user = await manage();
  expect(row('Góp ý chung').queryByRole('button', { name: 'Tắt workflow' })).toBeNull();
  await user.click(row('Ý tưởng').getByRole('button', { name: 'Tắt workflow' }));
  expect(await row('Ý tưởng').findByText('Đã tắt')).toBeTruthy();
  expect(row('Ý tưởng').getByRole('button', { name: 'Bật workflow' })).toBeTruthy();
  expect(calls).toEqual([{ route: 'PATCH /api/v1/workflows/2', body: { enabled: false } }]);
});

test('tắt bị lỗi thì báo ở đúng dòng và giữ nguyên trạng thái', async () => {
  const user = await manage();
  failure = rejectWith({});
  await user.click(row('Ý tưởng').getByRole('button', { name: 'Tắt workflow' }));
  expect((await row('Ý tưởng').findByRole('alert')).textContent).toBe('Kiểm tra lại các ô được đánh dấu');
  expect(row('Ý tưởng').getByText('Sẵn sàng')).toBeTruthy();
  expect(row('Góp ý chung').queryByRole('alert')).toBeNull();
});

test('sửa workflow khác từ danh sách, lưu xong quay lại danh sách và giữ workflow đang xem', async () => {
  const user = await manage();
  await user.click(row('Ý tưởng').getByRole('button', { name: 'Sửa' }));
  const panel = dialog('Cài đặt: Ý tưởng');
  const name = await panel.findByLabelText('Tên');
  await user.clear(name);
  await user.type(name, 'Sáng kiến');
  await user.click(panel.getByRole('button', { name: 'Thử key và lưu' }));
  await screen.findByRole('dialog', { name: 'Quản lý workflow' });
  expect(calls).toEqual([{ route: 'PATCH /api/v1/workflows/2', body: { name: 'Sáng kiến' } }]);
  expect(pressed(/Góp ý chung/)).toBe('true');
  expect(screen.getByText('Góp ý của workflow 1')).toBeTruthy();
});

test('đóng phần sửa đang dở thì hỏi lại rồi quay lại danh sách', async () => {
  const user = await manage();
  await user.click(row('Ý tưởng').getByRole('button', { name: 'Sửa' }));
  const panel = dialog('Cài đặt: Ý tưởng');
  await user.type(await panel.findByLabelText('Tên'), 'z');
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  await user.click(panel.getByRole('button', { name: 'Đóng' }));
  expect(panel.getByLabelText<HTMLInputElement>('Tên').value).toBe('Ý tưởngz');
  confirm.mockReturnValue(true);
  await user.click(panel.getByRole('button', { name: 'Đóng' }));
  expect(screen.getByRole('dialog', { name: 'Quản lý workflow' })).toBeTruthy();
  expect(confirm).toHaveBeenCalledTimes(2);
  expect(pressed(/Góp ý chung/)).toBe('true');
  confirm.mockRestore();
});

test('tắt trong phần sửa mở từ danh sách thì nút và dòng cập nhật theo', async () => {
  const user = await manage();
  await user.click(row('Ý tưởng').getByRole('button', { name: 'Sửa' }));
  const panel = dialog('Cài đặt: Ý tưởng');
  await user.click(panel.getByRole('button', { name: 'Tắt workflow' }));
  expect(await panel.findByRole('button', { name: 'Bật workflow' })).toBeTruthy();
  await user.click(panel.getByRole('button', { name: 'Đóng' }));
  expect(row('Ý tưởng').getByText('Đã tắt')).toBeTruthy();
});

test('tạo workflow từ danh sách rồi chuyển sang workflow mới', async () => {
  const user = await manage();
  await user.click(dialog('Quản lý workflow').getByRole('button', { name: 'Tạo workflow' }));
  const panel = dialog('Tạo workflow');
  await fillRequired(user, panel);
  await user.click(panel.getByRole('button', { name: 'Thử key và lưu' }));
  await waitFor(() => expect(pressed(/Báo lỗi/)).toBe('true'));
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('manifest Hermes khớp với file trong env và đặt tên theo workflow', () => {
  const file = JSON.parse(readFileSync('../env/slack-hermes.manifest.json', 'utf8'));
  const manifest = JSON.parse(hermesManifest('Ý tưởng'));
  expect(manifest.oauth_config).toEqual(file.oauth_config);
  expect(manifest.settings).toEqual(file.settings);
  expect(manifest.display_information.name).toBe('Hermes Ý tưởng');
  expect(JSON.parse(hermesManifest('x'.repeat(40))).display_information.name.length).toBeLessThanOrEqual(35);
});
