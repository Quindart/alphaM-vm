import { readFileSync } from 'node:fs';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '@/app/app.tsx';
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
  id, name, isDefault: id === 1, enabled: true, status: isAdmin ? 'ready' : null, error: null, ...more,
});

beforeEach(() => {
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
        return json({ updatedAt: AT, phases: KEYS.map((key) => ({ key, count: 0 })), completed: 1, feedback: [item] });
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

const switcher = () => within(screen.getByRole('navigation', { name: 'Workflow' }));
const form = async (name: string) => within(await screen.findByRole('region', { name }));

test('chọn workflow thì đổi roadmap và config', async () => {
  const user = await open();
  await user.click(switcher().getByRole('button', { name: /Ý tưởng/ }));
  await screen.findByText('Góp ý của workflow 2');
  expect(screen.queryByText('Góp ý của workflow 1')).toBeNull();
  await user.click(screen.getByRole('button', { name: /Báo Slack/ }));
  expect(await screen.findByText('kenh-2')).toBeTruthy();
});

test('admin thấy trạng thái và lỗi của từng workflow', async () => {
  workflows = [workflow(1, 'Góp ý chung'), workflow(2, 'Ý tưởng', { status: 'failed', error: 'Hermes chưa nối được Slack' })];
  const user = await open();
  expect(switcher().getByRole('button', { name: /Góp ý chung/ }).textContent).toContain('Sẵn sàng');
  await user.click(switcher().getByRole('button', { name: /Ý tưởng/ }));
  expect((await screen.findByRole('alert')).textContent).toBe('Hermes chưa nối được Slack');
});

test('một workflow và không phải admin: không có thanh chọn, không có ô loại góp ý', async () => {
  isAdmin = false;
  workflows = [workflow(1, 'Góp ý chung')];
  await open();
  expect(screen.queryByRole('navigation', { name: 'Workflow' })).toBeNull();
  expect(screen.queryByLabelText('Loại góp ý')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Tạo workflow' })).toBeNull();
});

test('gửi góp ý vào loại đã chọn, chỉ hiện loại đang bật', async () => {
  isAdmin = false;
  workflows = [workflow(1, 'Góp ý chung'), workflow(2, 'Ý tưởng'), workflow(3, 'Cũ', { enabled: false })];
  const user = await open();
  const select = screen.getByLabelText<HTMLSelectElement>('Loại góp ý');
  expect([...select.options].map(({ text }) => text)).toEqual(['Góp ý chung', 'Ý tưởng']);
  await user.selectOptions(select, 'Ý tưởng');
  await user.type(screen.getByLabelText(/Bạn gặp lỗi gì/), 'Hay');
  await user.click(screen.getByRole('button', { name: 'Gửi góp ý' }));
  await screen.findByText('Cảm ơn bạn. Mã góp ý: FB-9');
  expect(calls).toEqual([{ route: 'POST /api/v1/feedback', body: { message: 'Hay', page: '/', workflowId: 2 } }]);
});

test('tạo workflow chỉ với các ô bắt buộc rồi chuyển sang workflow mới', async () => {
  const user = await open();
  await user.click(screen.getByRole('button', { name: 'Tạo workflow' }));
  const panel = await form('Tạo workflow');
  await user.type(panel.getByLabelText('Tên'), 'Báo lỗi');
  await user.type(panel.getByLabelText('Slack channel ID'), 'C0BUG');
  await user.type(panel.getByLabelText('Hermes bot token'), 'xoxb-b');
  await user.type(panel.getByLabelText('Hermes app token'), 'xapp-b');
  await user.click(panel.getByRole('button', { name: 'Thử key và lưu' }));
  await waitFor(() => expect(switcher().getByRole('button', { name: /Báo lỗi/ }).getAttribute('aria-pressed')).toBe('true'));
  expect(switcher().getByRole('button', { name: /Báo lỗi/ }).textContent).toContain('Đang áp dụng');
  expect(calls).toEqual([
    { route: 'POST /api/v1/workflows', body: { name: 'Báo lỗi', channelId: 'C0BUG', hermesBotToken: 'xoxb-b', hermesAppToken: 'xapp-b' } },
  ]);
  expect(screen.queryByRole('region', { name: 'Tạo workflow' })).toBeNull();
});

test('hiện lỗi ở đúng ô và giữ nội dung đã nhập', async () => {
  const user = await open();
  await user.click(screen.getByRole('button', { name: 'Tạo workflow' }));
  const panel = await form('Tạo workflow');
  failure = Response.json(
    { success: false, error: { code: 'INVALID_REQUEST', message: 'Kiểm tra lại các ô được đánh dấu', fields: { hermesBotToken: 'Key bị từ chối' } } },
    { status: 400 },
  );
  for (const [label, value] of [['Tên', 'A'], ['Slack channel ID', 'C0'], ['Hermes bot token', 'xoxb-b'], ['Hermes app token', 'xapp-b']] as const) {
    await user.type(panel.getByLabelText(label), value);
  }
  await user.click(panel.getByRole('button', { name: 'Thử key và lưu' }));
  expect((await panel.findByRole('alert')).textContent).toBe('Kiểm tra lại các ô được đánh dấu');
  const token = panel.getByLabelText<HTMLInputElement>('Hermes bot token');
  expect(token.getAttribute('aria-invalid')).toBe('true');
  expect(document.getElementById(token.getAttribute('aria-describedby')!)!.textContent).toBe('Key bị từ chối');
  expect(token.value).toBe('xoxb-b');
});

test('sửa workflow chỉ gửi ô đã đổi, bỏ key AI riêng thì xoá cả nhóm', async () => {
  configs[2] = { ...configs[2]!, provider: 'openai', model: 'gpt-x', apiKey: 'sk-2' };
  const user = await open();
  await user.click(switcher().getByRole('button', { name: /Ý tưởng/ }));
  await user.click(screen.getByRole('button', { name: 'Sửa workflow' }));
  const panel = await form('Sửa workflow: Ý tưởng');
  expect((await panel.findByLabelText<HTMLInputElement>('Hermes bot token')).value).toBe('xoxb-moi');
  await user.selectOptions(panel.getByLabelText('Nhà cung cấp AI'), '');
  expect(panel.queryByLabelText('API key AI')).toBeNull();
  await user.click(panel.getByRole('button', { name: 'Thử key và lưu' }));
  await waitFor(() => expect(calls).toEqual([{ route: 'PATCH /api/v1/workflows/2', body: { provider: '', model: '', apiKey: '' } }]));
});

test('tắt và bật lại workflow, workflow mặc định không có nút tắt', async () => {
  const user = await open();
  expect(screen.queryByRole('button', { name: 'Tắt workflow' })).toBeNull();
  await user.click(switcher().getByRole('button', { name: /Ý tưởng/ }));
  await user.click(screen.getByRole('button', { name: 'Tắt workflow' }));
  await user.click(await screen.findByRole('button', { name: 'Bật workflow' }));
  await screen.findByRole('button', { name: 'Tắt workflow' });
  expect(calls.map(({ route, body }) => [route, body])).toEqual([
    ['PATCH /api/v1/workflows/2', { enabled: false }], ['PATCH /api/v1/workflows/2', { enabled: true }],
  ]);
});

test('manifest Hermes khớp với file trong env và đặt tên theo workflow', () => {
  const file = JSON.parse(readFileSync('../env/slack-hermes.manifest.json', 'utf8'));
  const manifest = JSON.parse(hermesManifest('Ý tưởng'));
  expect(manifest.oauth_config).toEqual(file.oauth_config);
  expect(manifest.settings).toEqual(file.settings);
  expect(manifest.display_information.name).toBe('Hermes Ý tưởng');
  expect(JSON.parse(hermesManifest('x'.repeat(40))).display_information.name.length).toBeLessThanOrEqual(35);
});
