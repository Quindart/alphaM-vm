import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '@/app/app.tsx';
import type { PhaseSettings, Roadmap } from '@/entities/workflow';

const KEYS = ['received', 'notified', 'fix', 'checks', 'review', 'deploy', 'result'] as const;
const NAMES = ['Nhận góp ý', 'Báo Slack', 'Hermes sửa', 'PR và CI', 'Duyệt merge', 'Build và deploy', 'Báo kết quả'];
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
  history.replaceState(null, '', '/');
  workflow = {
    updatedAt: AT,
    phases: KEYS.map((key) => ({ key, count: key === 'checks' ? 1 : 0 })),
    completed: 3,
    feedback: [
      {
        id: 'FB-2', message: 'Nút hỏng ở trang chủ', createdAt: AT, prUrl: 'https://github.com/o/r/pull/7',
        currentPhase: 'checks', phases: phases('done', 'done', 'done', 'failed'),
      },
      {
        id: 'FB-1', message: 'Chữ quá nhỏ', createdAt: AT, prUrl: null, currentPhase: null,
        phases: phases('done', 'done', 'done', 'done', 'done', 'done', 'done'),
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
        return json([{ id: 1, name: 'Góp ý chung', isDefault: true, enabled: true, status: isAdmin ? 'ready' : null, error: null }]);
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

const roadmap = () => within(screen.getByRole('region', { name: 'Roadmap workflow' }));

test('có header, footer, roadmap và form góp ý, không còn todo', async () => {
  await open();
  expect(within(screen.getByRole('banner')).getByRole('heading', { level: 1 }).textContent).toBe('Workflow góp ý');
  expect(within(screen.getByRole('contentinfo')).getByRole('link').getAttribute('href')).toBe('#feedback');
  expect(document.querySelector('main > section:last-child #feedback')).not.toBeNull();
  expect(document.body.textContent).not.toMatch(/việc cần làm|việc mới/i);
});

test('hiện 7 phase đúng thứ tự kèm số góp ý và thời điểm cập nhật', async () => {
  await open();
  const items = roadmap().getAllByRole('listitem');
  expect(items.map((item) => within(item).getByText(/\D{3,}/, { selector: '.phase-name' }).textContent)).toEqual(NAMES);
  expect(within(items[3]!).getByText('1 góp ý')).toBeTruthy();
  expect(roadmap().getByText(/Cập nhật lần cuối/).textContent).toContain(new Date(AT).toLocaleString('vi-VN'));
  expect(roadmap().getByText(/3 góp ý đã hoàn thành/)).toBeTruthy();
});

test('mỗi góp ý có trạng thái hiện tại, từng phase và link PR', async () => {
  const user = await open();
  const item = within(screen.getByRole('article', { name: 'FB-2' }));
  expect(item.getByText('PR và CI: Lỗi')).toBeTruthy();
  expect(item.getByRole('link', { name: 'Mở PR' }).getAttribute('href')).toBe('https://github.com/o/r/pull/7');
  await user.click(item.getByText('Chi tiết 7 phase'));
  const steps = item.getAllByRole('listitem').map((step) => step.textContent);
  expect(steps).toHaveLength(7);
  expect(steps[0]).toBe(`Nhận góp ýXong · ${new Date(AT).toLocaleString('vi-VN')}`);
  expect(steps[4]).toBe('Duyệt mergeChờ');
  const finished = within(screen.getByRole('article', { name: 'FB-1' }));
  expect(finished.getByText('Hoàn thành')).toBeTruthy();
  expect(finished.queryByRole('link')).toBeNull();
});

test('chưa có góp ý và chưa đọc được GitHub', async () => {
  workflow = { updatedAt: null, phases: KEYS.map((key) => ({ key, count: 0 })), completed: 0, feedback: [] };
  render(<App />);
  expect(await screen.findByText('Chưa có góp ý nào.')).toBeTruthy();
  expect(roadmap().getAllByRole('listitem')).toHaveLength(7);
  expect(screen.getByText('Chưa có dữ liệu từ GitHub')).toBeTruthy();
});

test('tự làm mới, lỗi tạm thời thì giữ dữ liệu cũ và báo lỗi', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  await open();
  workflow = { ...workflow, feedback: [{ ...workflow.feedback[0]!, currentPhase: 'review', phases: phases('done', 'done', 'done', 'done', 'running') }] };
  await act(() => vi.advanceTimersByTimeAsync(30_000));
  await screen.findByText('Duyệt merge: Chờ người duyệt');
  workflowFailure = errorJson('INTERNAL_SERVER_ERROR', 'Lỗi máy chủ', 500);
  await act(() => vi.advanceTimersByTimeAsync(30_000));
  expect((await screen.findByRole('alert')).textContent).toBe('Lỗi máy chủ');
  expect(screen.getByText('Nút hỏng ở trang chủ')).toBeTruthy();
});

test('gửi góp ý xong thì roadmap tải lại ngay', async () => {
  const user = await open();
  const before = reads.filter((path) => path === '/api/v1/workflows/1/roadmap').length;
  await user.type(screen.getByLabelText(/Bạn gặp lỗi gì/), 'Hỏng');
  await user.click(screen.getByRole('button', { name: 'Gửi góp ý' }));
  await waitFor(() => expect(reads.filter((path) => path === '/api/v1/workflows/1/roadmap').length).toBe(before + 1));
});

test('người thường không có lối vào config', async () => {
  await open();
  expect(roadmap().queryAllByRole('button')).toEqual([]);
});

test('admin xem và sao chép config nguyên giá trị của phase', async () => {
  isAdmin = true;
  const user = await open();
  const writeText = vi.spyOn(navigator.clipboard, 'writeText');
  await user.click(roadmap().getByRole('button', { name: /Hermes sửa/ }));
  const panel = within(await screen.findByRole('region', { name: 'Config: Hermes sửa' }));
  expect(await panel.findByText('xoxb-that')).toBeTruthy();
  expect(panel.getByText('claude-x')).toBeTruthy();
  expect(reads).toContain('/api/v1/workflows/1/phases/fix/settings');
  await user.click(panel.getByRole('button', { name: 'Sao chép SLACK_BOT_TOKEN' }));
  expect(writeText).toHaveBeenCalledWith('xoxb-that');
  expect(await panel.findByText('Đã sao chép SLACK_BOT_TOKEN')).toBeTruthy();
  await user.click(panel.getByRole('button', { name: 'Đóng' }));
  expect(screen.queryByText('xoxb-that')).toBeNull();
});

test('phase không có config và app chưa nhận config', async () => {
  isAdmin = true;
  settings = { syncedAt: AT, settings: [] };
  const user = await open();
  await user.click(roadmap().getByRole('button', { name: /Duyệt merge/ }));
  expect(await screen.findByText('Phase này không cần cấu hình.')).toBeTruthy();
  settings = { syncedAt: null, settings: [] };
  await user.click(roadmap().getByRole('button', { name: /Báo Slack/ }));
  expect(await screen.findByText(/Đang chờ máy ảo gửi config/)).toBeTruthy();
});

test('session hết hạn giữa chừng thì quay lại màn hình đăng nhập', async () => {
  const user = await open();
  signedIn = false;
  await user.type(screen.getByLabelText(/Bạn gặp lỗi gì/), 'Hỏng');
  await user.click(screen.getByRole('button', { name: 'Gửi góp ý' }));
  await screen.findByRole('link', { name: 'Tiếp tục với Google' });
});

test('gửi góp ý kèm trang đang mở', async () => {
  const user = await open();
  const message = screen.getByLabelText<HTMLTextAreaElement>(/Bạn gặp lỗi gì/);
  await user.type(message, 'Nút hỏng');
  await user.click(screen.getByRole('button', { name: 'Gửi góp ý' }));
  await screen.findByText('Cảm ơn bạn. Mã góp ý: FB-7');
  expect(calls).toEqual([{ route: 'POST /api/v1/feedback', body: { message: 'Nút hỏng', page: '/' } }]);
  expect(message.value).toBe('');
});

test('lỗi không phải JSON thì báo chung, giữ nội dung đã gõ', async () => {
  const user = await open();
  failure = new Response('<h1>Bad gateway</h1>', { status: 502 });
  const message = screen.getByLabelText<HTMLTextAreaElement>(/Bạn gặp lỗi gì/);
  await user.type(message, 'Nút hỏng');
  await user.click(screen.getByRole('button', { name: 'Gửi góp ý' }));
  await screen.findByText('Có lỗi xảy ra, hãy thử lại');
  expect(message.value).toBe('Nút hỏng');
});

test('chưa đăng nhập thì chỉ thấy màn hình đăng nhập', async () => {
  signedIn = false;
  render(<App />);
  const link = await screen.findByRole('link', { name: 'Tiếp tục với Google' });
  expect(link.getAttribute('href')).toBe('/api/v1/auth/google/login');
  expect(screen.queryByRole('region', { name: 'Roadmap workflow' })).toBeNull();
  expect(screen.getByText('Dùng tài khoản Google để gửi và theo dõi góp ý của bạn.')).toBeTruthy();
  expect(screen.getByRole('alert').textContent).toBe('');
});

test.each([
  ['cancelled', 'Bạn đã huỷ đăng nhập.'],
  ['invalid_state', 'Lượt đăng nhập đã hết hạn, hãy thử lại.'],
  ['email_not_verified', 'Email Google của bạn chưa được xác minh.'],
  ['failed', 'Đăng nhập thất bại, hãy thử lại.'],
  ['<script>', 'Đăng nhập thất bại, hãy thử lại.'],
])('báo lỗi đăng nhập %s rồi xoá khỏi địa chỉ', async (code, message) => {
  signedIn = false;
  history.replaceState(null, '', `/?login_error=${encodeURIComponent(code)}`);
  render(<App />);
  expect((await screen.findByRole('alert')).textContent).toBe(message);
  expect(location.search).toBe('');
});

test('hiện email và đăng xuất', async () => {
  const user = await open();
  expect(screen.getByText('an@example.com')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Đăng xuất' }));
  await screen.findByRole('link', { name: 'Tiếp tục với Google' });
  expect(calls).toEqual([{ route: 'DELETE /api/v1/session', body: undefined }]);
});

test('đăng xuất mọi thiết bị', async () => {
  const user = await open();
  await user.click(screen.getByRole('button', { name: 'Đăng xuất mọi thiết bị' }));
  await screen.findByRole('link', { name: 'Tiếp tục với Google' });
  expect(calls).toEqual([{ route: 'DELETE /api/v1/sessions', body: undefined }]);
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
