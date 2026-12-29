import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '@/app/app.tsx';
import './browser.ts';
import type { ManagedFeedback } from '@/entities/feedback';
import type { PhaseKey, PhaseProgress, Roadmap } from '@/entities/workflow';
import { formatTime } from '@/shared/lib';

const KEYS: PhaseKey[] = ['received', 'notified', 'fix', 'checks', 'review', 'deploy', 'result'];
const AT = '2026-12-27T03:00:00.000Z';
const MAIN = { id: 1, name: 'Góp ý chung' };
const IDEAS = { id: 2, name: 'Ý tưởng' };
const BINH = { name: 'Bình', email: 'binh@example.com' };
const CHI = { name: 'Đỗ Chi', email: 'chi.do@example.com' };

let isAdmin: boolean;
let items: ManagedFeedback[];
let roadmap: Roadmap;
let calls: { route: string; body: unknown }[];
let readFailure: Response | undefined;
let writeFailure: Response | undefined;
let readHold: Promise<void> | undefined;
let writeHold: Promise<void> | undefined;

const json = (data: unknown) => Response.json({ success: true, data });
const errorJson = (code: string, message: string, status: number) =>
  Response.json({ success: false, error: { code, message } }, { status });

function progress(id: number, message: string, currentPhase: PhaseKey | null, status: PhaseProgress['status'] = 'done') {
  const last = currentPhase === null ? KEYS.length : KEYS.indexOf(currentPhase);
  return {
    id: `FB-${id}`, message, createdAt: AT, prUrl: null as string | null, currentPhase, closure: null as { at: string; reason: string } | null,
    phases: KEYS.map((key, index) => ({ key, status: index < last ? ('done' as const) : index === last ? status : ('waiting' as const), at: null })),
  };
}

const managed = (value: ManagedFeedback['progress'], more: Partial<ManagedFeedback> = {}): ManagedFeedback => ({
  progress: value, page: '/users', appVersion: 'abc123', workflow: MAIN, sender: BINH, closable: true, ...more,
});

const closedProgress = (id: number, message: string, reason: string) => ({ ...progress(id, message, 'fix', 'waiting'), closure: { at: AT, reason } });

beforeEach(() => {
  history.replaceState(null, '', '/');
  localStorage.clear();
  localStorage.setItem('alpham:welcomed:1', '1');
  isAdmin = true;
  items = [
    managed(progress(5, 'Đổi màu nút\nở trang đăng nhập', 'fix', 'waiting')),
    managed(progress(4, 'Thêm chế độ tối', 'fix', 'running'), { workflow: IDEAS, sender: CHI }),
    managed({ ...progress(3, 'Nút xoá hỏng', 'checks', 'failed'), prUrl: 'https://github.com/o/r/pull/7' }, { closable: false }),
    managed(progress(2, 'Chữ quá nhỏ', null), { workflow: IDEAS, closable: false }),
    managed(closedProgress(1, 'Góp ý lặp', 'Trùng với FB-2'), { closable: false }),
  ];
  roadmap = { updatedAt: AT, phases: KEYS.map((key) => ({ key, count: 0 })), completed: 0, closed: 0, feedback: [] };
  calls = [];
  readFailure = undefined;
  writeFailure = undefined;
  readHold = undefined;
  writeHold = undefined;
  vi.stubGlobal('fetch', async (request: Request) => {
    const { pathname } = new URL(request.url);
    if (request.method === 'GET') {
      if (pathname === '/api/v1/session') return json({ id: 1, email: 'an@example.com', name: 'An', isAdmin });
      if (pathname === '/api/v1/workflows') {
        return json([{ ...MAIN, isDefault: true, enabled: true, status: isAdmin ? 'ready' : null, error: null, feedbackCount: null }]);
      }
      if (pathname === '/api/v1/feedback') {
        await readHold;
        return readFailure?.clone() ?? json(items);
      }
      return json(roadmap);
    }
    const body = (await request.json()) as { closeReason: string | null };
    calls.push({ route: `${request.method} ${pathname}`, body });
    await writeHold;
    if (writeFailure) return writeFailure.clone();
    const id = pathname.split('/')[4];
    const closure = body.closeReason === null ? null : { at: AT, reason: body.closeReason };
    items = items.map((item) => (item.progress.id === id ? { ...item, closable: !closure, progress: { ...item.progress, closure } } : item));
    return json(items.find((item) => item.progress.id === id));
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function openPage() {
  history.replaceState(null, '', '/feedback');
  render(<App />);
  const panel = within(await screen.findByRole('main'));
  return { user: userEvent.setup(), panel };
}

type Panel = Awaited<ReturnType<typeof openPage>>['panel'];

const rows = (panel: Panel) => panel.queryAllByRole('listitem');
const ids = (panel: Panel) => rows(panel).map((row) => row.querySelector('strong')!.textContent);
const rowOf = (panel: Panel, id: string) => within(rows(panel).find((row) => row.querySelector('strong')!.textContent === id)!);
const search = (panel: Panel) => panel.getByRole('searchbox', { name: 'Tìm góp ý' });
const statusFilter = (panel: Panel) => panel.getByRole('combobox', { name: 'Trạng thái' });
const workflowFilter = (panel: Panel) => panel.getByRole('combobox', { name: 'Workflow' });

async function openCloseDialog() {
  const page = await openPage();
  await page.user.click(await page.panel.findByRole('button', { name: 'Đóng FB-5' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Đóng góp ý FB-5' }));
  const reason = dialog.getByRole<HTMLTextAreaElement>('textbox', { name: 'Lý do đóng' });
  const submit = dialog.getByRole<HTMLButtonElement>('button', { name: 'Đóng góp ý' });
  return { ...page, dialog, reason, submit };
}

test('admin vào từ thanh bên và thấy mọi góp ý kèm đủ thông tin', async () => {
  render(<App />);
  const user = userEvent.setup();
  await user.click(await screen.findByRole('link', { name: 'Quản lý góp ý' }));
  expect(location.pathname).toBe('/feedback');
  const panel = within(screen.getByRole('main'));
  expect(panel.getByRole('heading', { name: 'Quản lý góp ý' })).toBeTruthy();
  await panel.findByText('5 góp ý');
  expect(ids(panel)).toEqual(['FB-5', 'FB-4', 'FB-3', 'FB-2', 'FB-1']);
  const row = rows(panel)[0]!;
  const first = within(row);
  expect(row.querySelector('.feedback-message')!.textContent).toBe('Đổi màu nút\nở trang đăng nhập');
  for (const text of ['Chờ ra lệnh trong Slack', 'Bình', 'binh@example.com', 'Góp ý chung', '/users', 'Bản abc123']) {
    expect(first.getByText(text)).toBeTruthy();
  }
  expect(row.querySelector('time')!.title).toBe(formatTime(AT));
  expect(row.querySelector('time')!.dateTime).toBe(AT);
  expect(first.getByRole('button', { name: 'Sao chép lệnh' })).toBeTruthy();
  expect(rowOf(panel, 'FB-3').getByRole('link', { name: 'Xem lỗi' }).getAttribute('href')).toBe('https://github.com/o/r/pull/7/checks');
  expect(rowOf(panel, 'FB-1').getByText('Đã đóng')).toBeTruthy();
  expect(rowOf(panel, 'FB-1').getByText('Lý do đóng: Trùng với FB-2')).toBeTruthy();
  expect(rowOf(panel, 'FB-5').queryByText(/Lý do đóng/)).toBeNull();
});

test('người thường không có lối vào và nhận trang không tìm thấy', async () => {
  isAdmin = false;
  render(<App />);
  await screen.findByRole('button', { name: 'Gửi góp ý' });
  expect(screen.queryByRole('link', { name: 'Quản lý góp ý' })).toBeNull();
  cleanup();
  history.replaceState(null, '', '/feedback');
  render(<App />);
  expect(await screen.findByRole('heading', { name: /Không tìm thấy/ })).toBeTruthy();
});

test.each([
  ['fb-4', ['FB-4']],
  ['CHE DO TOI', ['FB-4']],
  ['doi mau', ['FB-5']],
  ['đỗ chi', ['FB-4']],
  ['do chi', ['FB-4']],
  ['CHI.DO@', ['FB-4']],
  ['  binh  ', ['FB-5', 'FB-3', 'FB-2', 'FB-1']],
])('tìm "%s" không phân biệt hoa thường và dấu', async (query, expected) => {
  const { user, panel } = await openPage();
  await panel.findByText('5 góp ý');
  await user.type(search(panel), query);
  expect(ids(panel)).toEqual(expected);
  expect(panel.getByText(`${expected.length} góp ý`)).toBeTruthy();
});

test.each([
  ['Cần xử lý', ['FB-5']],
  ['Đang chạy', ['FB-4']],
  ['Lỗi hoặc tạm dừng', ['FB-3']],
  ['Hoàn thành', ['FB-2']],
  ['Đã đóng', ['FB-1']],
  ['Tất cả', ['FB-5', 'FB-4', 'FB-3', 'FB-2', 'FB-1']],
])('lọc trạng thái "%s"', async (name, expected) => {
  const { user, panel } = await openPage();
  await panel.findByText('5 góp ý');
  await user.selectOptions(statusFilter(panel), 'Đã đóng');
  await user.selectOptions(statusFilter(panel), name);
  expect(ids(panel)).toEqual(expected);
});

test('các điều kiện kết hợp với nhau, không khớp thì báo riêng', async () => {
  const { user, panel } = await openPage();
  await panel.findByText('5 góp ý');
  expect(within(workflowFilter(panel)).getAllByRole('option').map((option) => option.textContent)).toEqual(['Tất cả', 'Góp ý chung', 'Ý tưởng']);
  await user.selectOptions(workflowFilter(panel), 'Ý tưởng');
  expect(ids(panel)).toEqual(['FB-4', 'FB-2']);
  await user.type(search(panel), 'chữ');
  expect(ids(panel)).toEqual(['FB-2']);
  await user.selectOptions(statusFilter(panel), 'Cần xử lý');
  expect(ids(panel)).toEqual([]);
  expect(panel.getByText('Không có góp ý nào khớp bộ lọc.')).toBeTruthy();
  expect(panel.queryByText('Chưa có góp ý nào.')).toBeNull();
  expect(panel.getByText('0 góp ý')).toBeTruthy();
});

test('danh sách có trạng thái đang tải, trống và lỗi', async () => {
  items = [];
  let release = () => {};
  readHold = new Promise((resolve) => {
    release = resolve;
  });
  const first = await openPage();
  expect(first.panel.getByRole('status').textContent).toBe('Đang tải…');
  release();
  expect(await first.panel.findByText('Chưa có góp ý nào.')).toBeTruthy();
  expect(first.panel.queryByText('Không có góp ý nào khớp bộ lọc.')).toBeNull();
  cleanup();
  readFailure = errorJson('INTERNAL_SERVER_ERROR', 'Lỗi máy chủ', 500);
  const { panel } = await openPage();
  expect((await panel.findByRole('alert')).textContent).toBe('Lỗi máy chủ');
  expect(panel.queryByRole('status')).toBeNull();
});

test('chỉ góp ý đóng được mới có nút đóng, góp ý đã đóng có nút mở lại', async () => {
  const { panel } = await openPage();
  await panel.findByText('5 góp ý');
  expect(panel.getAllByRole('button', { name: /^Đóng FB/ }).map((button) => button.getAttribute('aria-label'))).toEqual(['Đóng FB-5', 'Đóng FB-4']);
  expect(panel.getAllByRole('button', { name: /^Mở lại FB/ }).map((button) => button.getAttribute('aria-label'))).toEqual(['Mở lại FB-1']);
});

test('đóng kèm lý do thì hộp thoại đóng và dòng chuyển sang đã đóng', async () => {
  const { user, panel, dialog, reason, submit } = await openCloseDialog();
  expect(dialog.getByText('Người gửi sẽ thấy lý do này.')).toBeTruthy();
  expect(reason.required).toBe(true);
  expect(reason.maxLength).toBe(300);
  await user.click(submit);
  expect(calls).toEqual([]);
  await user.type(reason, 'Đã có ở bản mới');
  await user.click(submit);
  expect(await rowOf(panel, 'FB-5').findByText('Lý do đóng: Đã có ở bản mới')).toBeTruthy();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(calls).toEqual([{ route: 'PATCH /api/v1/feedback/FB-5', body: { closeReason: 'Đã có ở bản mới' } }]);
  expect(panel.getByRole('button', { name: 'Mở lại FB-5' })).toBeTruthy();
});

test('đóng lỗi thì báo lỗi, giữ lý do đã gõ và khoá nút khi đang gửi', async () => {
  let release = () => {};
  writeHold = new Promise((resolve) => {
    release = resolve;
  });
  writeFailure = new Response('<h1>Bad gateway</h1>', { status: 502 });
  const { user, dialog, reason, submit } = await openCloseDialog();
  await user.type(reason, 'Trùng');
  await user.click(submit);
  expect(submit.disabled).toBe(true);
  await act(async () => release());
  expect((await dialog.findByRole('alert')).textContent).toBe('Có lỗi xảy ra, hãy thử lại');
  expect(reason.value).toBe('Trùng');
  expect(submit.disabled).toBe(false);
});

test('bỏ hộp thoại khi đã gõ lý do thì hỏi lại', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  const { user, dialog, reason } = await openCloseDialog();
  await user.type(reason, 'Trùng');
  await user.click(dialog.getByRole('button', { name: 'Đóng' }));
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(reason.value).toBe('Trùng');
  confirm.mockReturnValue(true);
  await user.click(dialog.getByRole('button', { name: 'Đóng' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Đóng FB-5' }));
  expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Lý do đóng' }).value).toBe('');
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đóng' }));
  expect(confirm).toHaveBeenCalledTimes(2);
  expect(calls).toEqual([]);
});

test('góp ý rời bộ lọc sau khi tự tải lại thì lý do đang gõ vẫn còn', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  history.replaceState(null, '', '/feedback');
  render(<App />);
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  const panel = within(await screen.findByRole('main'));
  await panel.findByText('5 góp ý');
  await user.selectOptions(statusFilter(panel), 'Cần xử lý');
  await user.click(panel.getByRole('button', { name: 'Đóng FB-5' }));
  await user.type(screen.getByRole('textbox', { name: 'Lý do đóng' }), 'Trùng');
  items = items.map((item) => (item.progress.id === 'FB-5' ? { ...item, progress: progress(5, 'Đổi màu nút', 'fix', 'running') } : item));
  await act(async () => vi.advanceTimersByTime(30_000));
  expect(await panel.findByText('0 góp ý')).toBeTruthy();
  expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Lý do đóng' }).value).toBe('Trùng');
});

test('mở lại gửi ngay, không hỏi', async () => {
  const confirm = vi.spyOn(window, 'confirm');
  const { user, panel } = await openPage();
  await user.click(await panel.findByRole('button', { name: 'Mở lại FB-1' }));
  await waitFor(() => expect(panel.queryByRole('button', { name: 'Mở lại FB-1' })).toBeNull());
  expect(panel.getByRole('button', { name: 'Đóng FB-1' })).toBeTruthy();
  expect(calls).toEqual([{ route: 'PATCH /api/v1/feedback/FB-1', body: { closeReason: null } }]);
  expect(confirm).not.toHaveBeenCalled();
});

test('mở lại lỗi thì báo ngay tại dòng', async () => {
  writeFailure = errorJson('INTERNAL_SERVER_ERROR', 'Lỗi máy chủ', 500);
  const { user, panel } = await openPage();
  await user.click(await panel.findByRole('button', { name: 'Mở lại FB-1' }));
  expect((await rowOf(panel, 'FB-1').findByRole('alert')).textContent).toBe('Lỗi máy chủ');
  expect(panel.getByRole('button', { name: 'Mở lại FB-1' })).toBeTruthy();
});

test('trang chủ tách góp ý đã đóng thành nhóm riêng và hiện lý do', async () => {
  isAdmin = false;
  const open = progress(2, 'Nút hỏng', 'fix', 'waiting');
  roadmap = { ...roadmap, closed: 1, feedback: [open, closedProgress(1, 'Góp ý lặp', 'Trùng với FB-2')] };
  render(<App />);
  const user = userEvent.setup();
  await screen.findByText('Nút hỏng');
  expect(screen.queryByRole('article', { name: 'FB-1' })).toBeNull();
  expect(screen.queryByRole('button', { name: /^Đã hoàn thành/ })).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Đã đóng (1)' }));
  const row = within(screen.getByRole('article', { name: 'FB-1' }));
  expect(row.getByText('Đã đóng')).toBeTruthy();
  expect(row.getByText('Lý do đóng: Trùng với FB-2')).toBeTruthy();
  await user.click(row.getByRole('button', { name: 'Góp ý lặp' }));
  expect(within(screen.getByRole('region', { name: 'Đang xem FB-1' })).getByText('Góp ý đã đóng: Trùng với FB-2')).toBeTruthy();
});

test('không có góp ý đã đóng thì không có nhóm đã đóng', async () => {
  render(<App />);
  await screen.findByText(/Chưa có góp ý nào đang xử lý/);
  expect(screen.queryByRole('button', { name: /^Đã đóng/ })).toBeNull();
});
