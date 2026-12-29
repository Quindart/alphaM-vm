import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '@/app/app.tsx';
import './browser.ts';
import type { PhaseSettings, Roadmap } from '@/entities/workflow';

const KEYS = ['received', 'notified', 'fix', 'checks', 'review', 'deploy', 'result'] as const;
const NAMES = ['Nhận góp ý', 'Báo Slack', 'Hermes sửa', 'Kiểm tra tự động', 'Duyệt bản sửa', 'Cập nhật app', 'Báo kết quả'];
const AT = '2026-12-27T03:00:00.000Z';

let signedIn: boolean;
let isAdmin: boolean;
let workflow: Roadmap;
let settings: PhaseSettings;
let reads: string[];
let calls: { route: string; body: unknown }[];
/** Đặt để request ghi tiếp theo trả lỗi. */
let failure: Response | undefined;
let workflowFailure: Response | undefined;

const json = (data: unknown, status = 200) => Response.json({ success: true, data }, { status });
const errorJson = (code: string, message: string, status: number) =>
  Response.json({ success: false, error: { code, message } }, { status });
const unauthenticated = () => errorJson('UNAUTHENTICATED', 'Bạn cần đăng nhập', 401);

type Status = Roadmap['feedback'][number]['phases'][number]['status'];
const phases = (...statuses: Status[]) =>
  KEYS.map((key, i) => ({ key, status: statuses[i] ?? 'waiting', at: statuses[i] ? AT : null }));

beforeEach(() => {
  signedIn = true;
  isAdmin = false;
  localStorage.clear();
  localStorage.setItem('alpham:welcomed:1', '1');
  history.replaceState(null, '', '/');
  workflow = {
    updatedAt: AT,
    phases: KEYS.map((key) => ({ key, count: key === 'checks' ? 1 : 0 })),
    completed: 3,
    closed: 0,
    feedback: [
      {
        id: 'FB-2', message: 'Nút hỏng ở trang chủ', createdAt: AT, prUrl: 'https://github.com/o/r/pull/7',
        currentPhase: 'checks', phases: phases('done', 'done', 'done', 'failed'),
        closure: null,
      },
      {
        id: 'FB-1', message: 'Chữ quá nhỏ', createdAt: AT, prUrl: null, currentPhase: null,
        phases: phases('done', 'done', 'done', 'done', 'done', 'done', 'done'),
        closure: null,
      },
    ],
  };
  settings = {
    syncedAt: AT,
    settings: [
      { name: 'SLACK_BOT_TOKEN', value: 'xoxb-that', secret: true },
      { name: 'model.default', value: 'claude-x', secret: false },
    ],
  };
  reads = [];
  calls = [];
  failure = undefined;
  workflowFailure = undefined;
  vi.stubGlobal('fetch', async (request: Request) => {
    const { pathname } = new URL(request.url);
    if (!signedIn) return unauthenticated();
    if (request.method === 'GET') {
      reads.push(pathname);
      if (pathname === '/api/v1/session') return json({ id: 1, email: 'an@example.com', name: 'An', isAdmin });
      if (pathname === '/api/v1/workflows') {
        return json([{ id: 1, name: 'Góp ý chung', isDefault: true, enabled: true, status: isAdmin ? 'ready' : null, error: null, feedbackCount: isAdmin ? 0 : null }]);
      }
      if (pathname === '/api/v1/workflows/1/roadmap') return workflowFailure?.clone() ?? json(workflow);
      return json(settings);
    }
    const text = await request.text();
    calls.push({ route: `${request.method} ${pathname}`, body: text ? JSON.parse(text) : undefined });
    if (failure) return failure;
    if (request.method === 'DELETE') {
      signedIn = false;
      return new Response(null, { status: 204 });
    }
    return json({ id: 'FB-7' }, 201);
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function open() {
  render(<App />);
  await screen.findByText('Nút hỏng ở trang chủ');
  return userEvent.setup();
}

const canvas = () => within(screen.getByRole('region', { name: 'Sơ đồ workflow' }));
const nodes = () => canvas().getAllByRole('group');
const nodeOf = (name: string) => canvas().getByRole('group', { name });
const wires = () => canvas().getAllByRole('button', { name: /^Cắt dây/ }).map((item) => item.getAttribute('aria-label'));
const REAL = NAMES.slice(1).map((name, i) => `Cắt dây ${NAMES[i]} tới ${name}`);

async function link(user: ReturnType<typeof userEvent.setup>, from: string, to: string) {
  await user.pointer([
    { keys: '[MouseLeft>]', target: within(nodeOf(from)).getByRole('button', { name: /^Nối từ/ }) },
    { target: nodeOf(to) },
    { keys: '[/MouseLeft]', target: nodeOf(to) },
  ]);
}

test('sơ đồ có 7 bước đúng thứ tự, nối theo luồng thật, kèm mô tả và người thực hiện', async () => {
  await open();
  expect(nodes().map((node) => node.getAttribute('aria-label'))).toEqual(NAMES);
  expect(wires()).toEqual(REAL);
  expect(within(nodeOf('Hermes sửa')).getByText('AI, chờ ra lệnh')).toBeTruthy();
  expect(within(nodeOf('Duyệt bản sửa')).getByText('Chủ dự án xem thay đổi rồi merge')).toBeTruthy();
  expect(screen.queryByText(/khác luồng chạy thật/)).toBeNull();
});

test('bước có góp ý lỗi báo bằng chữ, bước trống không hiện "0 góp ý"', async () => {
  await open();
  expect(within(nodeOf('Kiểm tra tự động')).getByText('1 bị lỗi')).toBeTruthy();
  expect(document.body.textContent).not.toMatch(/0 góp ý/);
});

test('nối dây, báo khác luồng thật, cắt dây thì hết báo', async () => {
  const user = await open();
  await link(user, 'Hermes sửa', 'Duyệt bản sửa');
  expect(wires()).toHaveLength(7);
  expect(screen.getByText('Dây nối đang khác luồng chạy thật')).toBeTruthy();
  await user.click(canvas().getByRole('button', { name: 'Cắt dây Hermes sửa tới Duyệt bản sửa' }));
  expect(wires()).toEqual(REAL);
  expect(screen.queryByText(/khác luồng chạy thật/)).toBeNull();
});

test('không cho nối trùng và nêu lý do', async () => {
  const user = await open();
  await link(user, 'Nhận góp ý', 'Báo Slack');
  expect(wires()).toHaveLength(6);
  expect(screen.getByText('Hai bước này đã nối')).toBeTruthy();
});

test('nối dây bằng bàn phím, Escape thì huỷ', async () => {
  const user = await open();
  const from = within(nodeOf('Hermes sửa')).getByRole('button', { name: /^Nối từ/ });
  from.focus();
  await user.keyboard('{Enter}{Escape}');
  expect(canvas().queryByRole('button', { name: /^Nối tới/ })).toBeNull();
  await user.keyboard('{Enter}');
  canvas().getByRole('button', { name: 'Nối tới Cập nhật app' }).focus();
  await user.keyboard('{Enter}');
  expect(wires()).toContain('Cắt dây Hermes sửa tới Cập nhật app');
});

test('di chuyển, hoàn tác, sắp xếp lại, về mặc định, và nhớ cho lần sau', async () => {
  const user = await open();
  const style = () => nodeOf('Hermes sửa').getAttribute('style');
  const original = style();
  within(nodeOf('Hermes sửa')).getByRole('button', { name: /^Hermes sửa/ }).focus();
  await user.keyboard('{ArrowDown}{ArrowRight}');
  const moved = style();
  expect(moved).not.toBe(original);
  await link(user, 'Hermes sửa', 'Cập nhật app');
  cleanup();
  render(<App />);
  await screen.findByText('Nút hỏng ở trang chủ');
  expect(style()).toBe(moved);
  expect(wires()).toHaveLength(7);
  await user.click(canvas().getByRole('button', { name: 'Sắp xếp lại' }));
  expect([style(), wires().length]).toEqual([original, 7]);
  await user.click(canvas().getByRole('button', { name: 'Hoàn tác' }));
  expect(style()).toBe(moved);
  await user.click(canvas().getByRole('button', { name: 'Về mặc định' }));
  expect([style(), wires()]).toEqual([original, REAL]);
  expect(calls).toEqual([]);
});

test('kéo bằng chuột thì di chuyển mà không mở chi tiết, bấm thì mở', async () => {
  const user = await open();
  const node = nodeOf('Báo Slack');
  const before = node.getAttribute('style');
  const handle = within(node).getByRole('button', { name: /^Báo Slack/ });
  fireEvent.pointerDown(handle, { clientX: 10, clientY: 10, button: 0 });
  fireEvent.pointerMove(window, { clientX: 60, clientY: 50 });
  fireEvent.pointerUp(window, { clientX: 60, clientY: 50 });
  fireEvent.click(handle);
  expect(node.getAttribute('style')).not.toBe(before);
  expect(screen.queryByRole('complementary')).toBeNull();
  await user.click(handle);
  expect(screen.getByRole('complementary', { name: 'Chi tiết: Báo Slack' })).toBeTruthy();
});

test('phần chi tiết nằm cạnh cả sơ đồ lẫn danh sách góp ý', async () => {
  const user = await open();
  await user.click(canvas().getByRole('button', { name: /^Báo Slack/ }));
  const side = screen.getByRole('complementary').closest('.view')!;
  const main = side.querySelector('.view-main')!;
  expect(main.contains(screen.getByRole('region', { name: 'Sơ đồ workflow' }))).toBe(true);
  expect(main.contains(screen.getByRole('region', { name: 'Góp ý đang xử lý' }))).toBe(true);
  expect(main.contains(screen.getByRole('complementary'))).toBe(false);
});

test('trình duyệt không cho lưu thì sơ đồ vẫn dùng được', async () => {
  const blocked = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('đầy');
  });
  const user = await open();
  await link(user, 'Hermes sửa', 'Duyệt bản sửa');
  expect(wires()).toHaveLength(7);
  blocked.mockRestore();
});

test('chi tiết một bước nói rõ việc diễn ra, xong khi nào, nếu trục trặc', async () => {
  const user = await open();
  await user.click(canvas().getByRole('button', { name: /^Cập nhật app/ }));
  const panel = within(screen.getByRole('complementary', { name: 'Chi tiết: Cập nhật app' }));
  for (const term of ['Việc diễn ra', 'Xong khi', 'Nếu có trục trặc']) expect(panel.getByText(term)).toBeTruthy();
  expect(panel.getByText(/tự quay về bản cũ/)).toBeTruthy();
  expect(panel.queryByText('Cấu hình và API key')).toBeNull();
  expect(reads.some((path) => path.endsWith('/settings'))).toBe(false);
  await user.click(panel.getByRole('button', { name: 'Đóng' }));
  expect(screen.queryByRole('complementary')).toBeNull();
});

test('admin xem và sao chép config nguyên giá trị của bước', async () => {
  isAdmin = true;
  const user = await open();
  const writeText = vi.spyOn(navigator.clipboard, 'writeText');
  await user.click(canvas().getByRole('button', { name: /^Hermes sửa/ }));
  const panel = within(screen.getByRole('complementary', { name: 'Chi tiết: Hermes sửa' }));
  await user.click(panel.getByText('Cấu hình và API key'));
  expect(await panel.findByText('xoxb-that')).toBeTruthy();
  expect(reads).toContain('/api/v1/workflows/1/phases/fix/settings');
  await user.click(panel.getByRole('button', { name: 'Sao chép SLACK_BOT_TOKEN' }));
  expect(writeText).toHaveBeenCalledWith('xoxb-that');
  expect(await panel.findByText('Đã sao chép SLACK_BOT_TOKEN')).toBeTruthy();
});

test('app chưa nhận config, hoặc bước không cần cấu hình', async () => {
  isAdmin = true;
  settings = { syncedAt: null, settings: [] };
  const user = await open();
  await user.click(canvas().getByRole('button', { name: /^Kiểm tra tự động/ }));
  await user.click(screen.getByText('Cấu hình và API key'));
  expect(await screen.findByText(/Đang chờ máy ảo gửi config/)).toBeTruthy();
  await user.click(canvas().getByRole('button', { name: /^Duyệt bản sửa/ }));
  expect(screen.queryByText('Cấu hình và API key')).toBeNull();
});

const rowOf = (id: string) => within(screen.getByRole('article', { name: id }));
const pick = (user: ReturnType<typeof userEvent.setup>, id: string, message: string) => user.click(rowOf(id).getByRole('button', { name: message }));

test('danh sách tách góp ý đang xử lý và đã hoàn thành', async () => {
  const user = await open();
  const list = within(screen.getByRole('region', { name: 'Góp ý đang xử lý' }));
  expect(rowOf('FB-2').getByText('Kiểm tra thất bại')).toBeTruthy();
  expect(rowOf('FB-2').getByRole('link', { name: 'Xem lỗi' }).getAttribute('href')).toBe('https://github.com/o/r/pull/7/checks');
  await user.click(list.getByText('Đã hoàn thành (3)'));
  expect(rowOf('FB-1').getByText('Hoàn thành')).toBeTruthy();
});

test('bấm vào một góp ý thì sơ đồ hiện đường đi và thời điểm của riêng góp ý đó', async () => {
  const user = await open();
  await user.click(screen.getByText('Đã hoàn thành (3)'));
  await pick(user, 'FB-2', 'Nút hỏng ở trang chủ');
  const tones = () => nodes().map((node) => node.dataset.run);
  expect(tones()).toEqual(['done', 'done', 'done', 'failed', 'waiting', 'waiting', 'waiting']);
  expect(within(nodeOf('Kiểm tra tự động')).getByText('Kiểm tra thất bại')).toBeTruthy();
  expect(within(nodeOf('Nhận góp ý')).getByText(new Date(AT).toLocaleString('vi-VN'))).toBeTruthy();
  expect(within(nodeOf('Cập nhật app')).getByText('Chưa tới')).toBeTruthy();
  expect(rowOf('FB-2').getByRole('button', { name: 'Nút hỏng ở trang chủ' }).getAttribute('aria-pressed')).toBe('true');
  const bar = within(screen.getByRole('region', { name: 'Đang xem FB-2' }));
  expect(bar.getByText(/Hermes tự sửa tối đa 2 lần/)).toBeTruthy();
  await pick(user, 'FB-1', 'Chữ quá nhỏ');
  expect(tones()).toEqual(Array(7).fill('done'));
  expect(screen.queryByRole('region', { name: 'Đang xem FB-2' })).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Xem tất cả' }));
  expect(tones()).toEqual(Array(7).fill(undefined));
  expect(within(nodeOf('Kiểm tra tự động')).getByText('1 bị lỗi')).toBeTruthy();
});

test('đang xem một góp ý mà nó chuyển bước thì sơ đồ đi theo; góp ý mất khỏi danh sách thì về xem tất cả', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const user = await open();
  await pick(user, 'FB-2', 'Nút hỏng ở trang chủ');
  workflow = { ...workflow, feedback: [{ ...workflow.feedback[0]!, currentPhase: 'review', phases: phases('done', 'done', 'done', 'done', 'running') }] };
  await act(() => vi.advanceTimersByTimeAsync(30_000));
  expect(nodeOf('Duyệt bản sửa').dataset.run).toBe('needs');
  workflow = { ...workflow, feedback: [] };
  await act(() => vi.advanceTimersByTimeAsync(30_000));
  expect(nodeOf('Duyệt bản sửa').dataset.run).toBeUndefined();
});

test('admin sao chép lệnh cho Hermes khi góp ý đang chờ', async () => {
  isAdmin = true;
  workflow = { ...workflow, feedback: [{ ...workflow.feedback[0]!, prUrl: null, currentPhase: 'fix', phases: phases('done', 'done') }] };
  const user = await open();
  const writeText = vi.spyOn(navigator.clipboard, 'writeText');
  await user.click(rowOf('FB-2').getByRole('button', { name: 'Sao chép lệnh' }));
  expect(writeText).toHaveBeenCalledWith('fix FB-2');
  expect(rowOf('FB-2').getByRole('button', { name: 'Đã sao chép' })).toBeTruthy();
  expect(screen.queryByRole('region', { name: 'Đang xem FB-2' })).toBeNull();
});

test('chưa có góp ý', async () => {
  workflow = { updatedAt: null, phases: KEYS.map((key) => ({ key, count: 0 })), completed: 0, closed: 0, feedback: [] };
  render(<App />);
  expect(await screen.findByText(/Chưa có góp ý nào đang xử lý/)).toBeTruthy();
  expect(nodes()).toHaveLength(7);
});

test('tự làm mới mà giữ vị trí, lỗi tạm thời thì giữ dữ liệu cũ', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  await open();
  within(nodeOf('Hermes sửa')).getByRole('button', { name: /^Hermes sửa/ }).focus();
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
  const moved = nodeOf('Hermes sửa').getAttribute('style');
  workflow = {
    ...workflow, phases: KEYS.map((key) => ({ key, count: key === 'review' ? 1 : 0 })),
    feedback: [{ ...workflow.feedback[0]!, currentPhase: 'review', phases: phases('done', 'done', 'done', 'done', 'running') }],
  };
  await act(() => vi.advanceTimersByTimeAsync(30_000));
  await screen.findByText('Chờ người duyệt');
  expect(within(nodeOf('Duyệt bản sửa')).getByText('1 chờ duyệt')).toBeTruthy();
  expect(nodeOf('Hermes sửa').getAttribute('style')).toBe(moved);
  workflowFailure = errorJson('INTERNAL_SERVER_ERROR', 'Lỗi máy chủ', 500);
  await act(() => vi.advanceTimersByTimeAsync(30_000));
  expect((await screen.findByRole('alert')).textContent).toBe('Lỗi máy chủ');
  expect(screen.getByText('Nút hỏng ở trang chủ')).toBeTruthy();
});

async function openForm() {
  const user = await open();
  await user.click(screen.getByRole('button', { name: 'Gửi góp ý' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Gửi góp ý' }));
  return { user, dialog, message: dialog.getByLabelText<HTMLTextAreaElement>(/Bạn gặp lỗi gì/) };
}

test('gửi góp ý trong hộp thoại, xong thì đóng, báo mã và tải lại danh sách', async () => {
  const { user, dialog, message } = await openForm();
  const before = reads.filter((path) => path.endsWith('/roadmap')).length;
  await user.type(message, 'Nút hỏng');
  await user.click(dialog.getByRole('button', { name: 'Gửi góp ý' }));
  await screen.findByText('Cảm ơn bạn. Mã góp ý: FB-7');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(calls).toEqual([{ route: 'POST /api/v1/feedback', body: { message: 'Nút hỏng', page: '/' } }]);
  await waitFor(() => expect(reads.filter((path) => path.endsWith('/roadmap')).length).toBe(before + 1));
});

test('gửi lỗi thì giữ hộp thoại và nội dung đã gõ', async () => {
  const { user, dialog, message } = await openForm();
  failure = new Response('<h1>Bad gateway</h1>', { status: 502 });
  await user.type(message, 'Nút hỏng');
  await user.click(dialog.getByRole('button', { name: 'Gửi góp ý' }));
  await dialog.findByText('Có lỗi xảy ra, hãy thử lại');
  expect(message.value).toBe('Nút hỏng');
});

test('mỗi màn hình có một nút nổi bật, nút chỉ có biểu tượng đều có tên và tooltip', async () => {
  isAdmin = true;
  await open();
  expect(document.querySelectorAll('.primary')).toHaveLength(1);
  const icons = [...document.querySelectorAll<HTMLElement>('.icon-btn')];
  expect(icons.length).toBeGreaterThan(3);
  for (const button of icons) {
    expect(button.getAttribute('aria-label')).toBeTruthy();
    expect(button.dataset.tip).toBeTruthy();
    expect(button.getAttribute('aria-description')).toBe(button.dataset.tip);
  }
});

test('đóng hộp thoại hoặc phần chi tiết thì con trỏ bàn phím về nút đã mở', async () => {
  const { user, dialog } = await openForm();
  await user.click(dialog.getByRole('button', { name: 'Đóng' }));
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Gửi góp ý' }));
  const node = canvas().getByRole('button', { name: /^Hermes sửa/ });
  await user.click(node);
  await user.click(screen.getByRole('button', { name: 'Đóng' }));
  expect(document.activeElement).toBe(node);
  await user.click(node);
  const other = canvas().getByRole('button', { name: /^Báo Slack/ });
  await user.click(other);
  expect(document.activeElement).toBe(other);
});

test('session hết hạn giữa chừng thì quay lại màn hình đăng nhập', async () => {
  const { user, dialog, message } = await openForm();
  signedIn = false;
  await user.type(message, 'Hỏng');
  await user.click(dialog.getByRole('button', { name: 'Gửi góp ý' }));
  await screen.findByRole('link', { name: 'Tiếp tục với Google' });
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('chưa đăng nhập thì chỉ thấy màn hình đăng nhập', async () => {
  signedIn = false;
  render(<App />);
  const link = await screen.findByRole('link', { name: 'Tiếp tục với Google' });
  expect(link.getAttribute('href')).toBe('/api/v1/auth/google/login');
  expect(link.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
  expect(screen.queryByRole('region', { name: 'Sơ đồ workflow' })).toBeNull();
  expect(screen.getByText('Dùng tài khoản Google để gửi và theo dõi góp ý của bạn.')).toBeTruthy();
  expect(screen.getByRole('alert').textContent).toBe('');
});

test.each([
  ['cancelled', 'Bạn đã huỷ đăng nhập.'],
  ['invalid_state', 'Lượt đăng nhập đã hết hạn, hãy thử lại.'],
  ['email_not_verified', 'Email Google của bạn chưa được xác minh.'],
  ['failed', 'Đăng nhập thất bại, hãy thử lại.'],
  ['blocked', 'Tài khoản này đã bị khoá. Hãy liên hệ chủ dự án nếu cần dùng lại.'],
  ['<script>', 'Đăng nhập thất bại, hãy thử lại.'],
])('báo lỗi đăng nhập %s rồi xoá khỏi địa chỉ', async (code, message) => {
  signedIn = false;
  history.replaceState(null, '', `/?login_error=${encodeURIComponent(code)}`);
  render(<App />);
  expect((await screen.findByRole('alert')).textContent).toBe(message);
  expect(location.search).toBe('');
});

test.each([
  ['Đăng xuất', 'DELETE /api/v1/session'],
  ['Đăng xuất mọi thiết bị', 'DELETE /api/v1/sessions'],
])('menu tài khoản hiện email và "%s"', async (name, route) => {
  const user = await open();
  await user.click(screen.getByRole('button', { name: 'Tài khoản' }));
  expect(screen.getByText('an@example.com')).toBeTruthy();
  await user.click(screen.getByRole('button', { name }));
  await screen.findByRole('link', { name: 'Tiếp tục với Google' });
  expect(calls).toEqual([{ route, body: undefined }]);
});

test('không tải được tài khoản thì báo lỗi và cho thử lại', async () => {
  const working = globalThis.fetch;
  vi.stubGlobal('fetch', async () => new Response('lỗi', { status: 502 }));
  render(<App />);
  const retry = await screen.findByRole('button', { name: 'Thử lại' });
  vi.stubGlobal('fetch', working);
  await userEvent.setup().click(retry);
  await screen.findByText('Nút hỏng ở trang chủ');
});

test('nút gửi góp ý ở header và trong form đều có icon gửi', async () => {
  const { dialog } = await openForm();
  for (const button of screen.getAllByRole('button', { name: 'Gửi góp ý' }).concat(dialog.getByRole('button', { name: 'Gửi góp ý' }))) {
    expect(button.querySelector('svg.icon[aria-hidden="true"]')).not.toBeNull();
  }
});

test('nút "Hướng dẫn" mở hướng dẫn dùng workflow đủ 7 bước, đóng thì về lại nút', async () => {
  const user = await open();
  const button = screen.getByRole('button', { name: 'Hướng dẫn' });
  await user.click(button);
  const guide = within(screen.getByRole('dialog', { name: 'Hướng dẫn sử dụng workflow' }));
  const steps = within(guide.getByRole('list', { name: 'Các bước của một góp ý' })).getAllByRole('listitem');
  expect(steps.map((step) => step.querySelector('strong')?.textContent)).toEqual(NAMES);
  expect(guide.queryByRole('heading', { name: 'Dành cho chủ dự án' })).toBeNull();
  await user.click(guide.getByRole('button', { name: 'Đóng' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(document.activeElement).toBe(button);
});

test('hướng dẫn cho chủ dự án có thêm cách ra lệnh sửa và quản lý workflow', async () => {
  isAdmin = true;
  const user = await open();
  await user.click(screen.getByRole('button', { name: 'Hướng dẫn' }));
  const guide = within(screen.getByRole('dialog', { name: 'Hướng dẫn sử dụng workflow' }));
  expect(guide.getByRole('heading', { name: 'Dành cho chủ dự án' })).toBeTruthy();
  expect(guide.getByText(/fix FB-12/)).toBeTruthy();
});

test('nút "Tạo workflow" có biểu tượng cạnh chữ', async () => {
  isAdmin = true;
  await open();
  const button = screen.getByRole('link', { name: 'Tạo workflow' });
  expect(button.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
});

test('lần đầu vào app thì hiện lời chào, đóng rồi thì lần sau không hiện lại', async () => {
  localStorage.clear();
  const user = await open();
  const welcome = within(screen.getByRole('dialog', { name: 'Xin chào An' }));
  await user.click(welcome.getByRole('button', { name: 'Bắt đầu' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  cleanup();
  await open();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('trình duyệt không cho đọc và lưu thì lời chào vẫn đóng được', async () => {
  const fail = () => {
    throw new Error('bị chặn');
  };
  const read = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(fail);
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(fail);
  const user = await open();
  await user.click(screen.getByRole('button', { name: 'Bắt đầu' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  read.mockRestore();
  write.mockRestore();
});
