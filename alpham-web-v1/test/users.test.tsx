import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '@/app/app.tsx';
import './browser.ts';
import type { UserAccount } from '@/entities/user';
import { formatTime } from '@/shared/lib';

const AT = '2026-12-27T03:00:00.000Z';

let isAdmin: boolean;
let users: UserAccount[];
let calls: { route: string; body: unknown }[];
let readFailure: Response | undefined;
let writeFailure: Response | undefined;
let hold: Promise<void> | undefined;

const json = (data: unknown) => Response.json({ success: true, data });
const errorJson = (code: string, message: string, status: number) =>
  Response.json({ success: false, error: { code, message } }, { status });
const account = (id: number, name: string, email: string, more: Partial<UserAccount> = {}): UserAccount => ({
  id, name, email, isAdmin: false, blocked: false, lastLoginAt: AT, feedbackCount: 0, ...more,
});

beforeEach(() => {
  history.replaceState(null, '', '/');
  localStorage.clear();
  isAdmin = true;
  users = [account(2, 'Bình', 'binh@example.com', { feedbackCount: 2 }), account(1, 'An', 'an@example.com', { isAdmin: true })];
  calls = [];
  readFailure = undefined;
  writeFailure = undefined;
  hold = undefined;
  vi.stubGlobal('fetch', async (request: Request) => {
    const { pathname } = new URL(request.url);
    if (request.method === 'GET') {
      if (pathname === '/api/v1/session') return json({ id: 1, email: 'an@example.com', name: 'An', isAdmin });
      if (pathname === '/api/v1/workflows') {
        return json([{ id: 1, name: 'Góp ý chung', isDefault: true, enabled: true, status: isAdmin ? 'ready' : null, error: null }]);
      }
      if (pathname === '/api/v1/users') {
        await hold;
        return readFailure?.clone() ?? json(users);
      }
      return json({ updatedAt: AT, phases: [], completed: 0, feedback: [] });
    }
    const body = (await request.json()) as { blocked: boolean };
    calls.push({ route: `${request.method} ${pathname}`, body });
    if (writeFailure) return writeFailure;
    const id = Number(pathname.split('/')[4]);
    users = users.map((item) => (item.id === id ? { ...item, blocked: body.blocked } : item));
    return json(users.find((item) => item.id === id));
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function open() {
  render(<App />);
  await screen.findByRole('button', { name: 'Gửi góp ý' });
  return userEvent.setup();
}

async function openUsers() {
  const user = await open();
  await user.click(within(screen.getByRole('navigation', { name: 'Trang' })).getByRole('link', { name: 'Người dùng' }));
  const panel = within(screen.getByRole('main'));
  return { user, panel };
}

const rows = (panel: ReturnType<typeof within>) => panel.getAllByRole('listitem');
const BLOCK = 'Khoá Bình (binh@example.com)';
const UNBLOCK = 'Mở khoá Bình (binh@example.com)';

test('admin mở danh sách và thấy từng người, admin không có nút khoá', async () => {
  const { panel } = await openUsers();
  await panel.findByText('binh@example.com');
  const [binh, an] = rows(panel);
  expect(within(binh!).getByText('Bình')).toBeTruthy();
  expect(within(binh!).getByText('2 góp ý')).toBeTruthy();
  expect(binh!.querySelector('time')!.title).toBe(formatTime(AT));
  expect(within(binh!).getByRole('button', { name: BLOCK }).textContent).toBe('Khoá');
  expect(within(binh!).queryByText('Đã khoá')).toBeNull();
  expect(within(an!).getByText('Admin')).toBeTruthy();
  expect(within(an!).getByText('0 góp ý')).toBeTruthy();
  expect(within(an!).queryByRole('button')).toBeNull();
});

test('người thường không có lối vào quản lý người dùng', async () => {
  isAdmin = false;
  await open();
  expect(screen.queryByRole('link', { name: 'Người dùng' })).toBeNull();
  cleanup();
  history.replaceState(null, '', '/users');
  render(<App />);
  expect(await screen.findByRole('heading', { name: /Không tìm thấy/ })).toBeTruthy();
});

test('huỷ câu hỏi xác nhận thì không gửi gì', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  const { user, panel } = await openUsers();
  await user.click(await panel.findByRole('button', { name: BLOCK }));
  expect(confirm.mock.calls).toEqual([
    ['Khoá Bình? Người này bị đăng xuất trên mọi thiết bị và không đăng nhập lại được. Góp ý đã gửi vẫn được giữ.'],
  ]);
  expect(calls).toEqual([]);
});

test('xác nhận thì khoá và danh sách cập nhật, mở khoá không hỏi lại', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
  const { user, panel } = await openUsers();
  await user.click(await panel.findByRole('button', { name: BLOCK }));
  await panel.findByText('Đã khoá');
  expect(calls).toEqual([{ route: 'PATCH /api/v1/users/2', body: { blocked: true } }]);
  await user.click(panel.getByRole('button', { name: UNBLOCK }));
  await waitFor(() => expect(panel.queryByText('Đã khoá')).toBeNull());
  expect(calls.at(-1)).toEqual({ route: 'PATCH /api/v1/users/2', body: { blocked: false } });
  expect(confirm).toHaveBeenCalledTimes(1);
});

test('admin đã bị khoá thì vẫn mở khoá được', async () => {
  users = [account(3, 'Chi', 'chi@example.com', { isAdmin: true, blocked: true })];
  const { panel } = await openUsers();
  expect(await panel.findByRole('button', { name: 'Mở khoá Chi (chi@example.com)' })).toBeTruthy();
  expect(panel.getByText('Admin')).toBeTruthy();
  expect(panel.getByText('Đã khoá')).toBeTruthy();
});

test('server từ chối thì hiện lỗi và giữ nguyên trạng thái', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  writeFailure = errorJson('ADMIN_PROTECTED', 'Không thể khoá tài khoản admin', 409);
  const { user, panel } = await openUsers();
  await user.click(await panel.findByRole('button', { name: BLOCK }));
  expect((await panel.findByRole('alert')).textContent).toBe('Không thể khoá tài khoản admin');
  expect(panel.queryByText('Đã khoá')).toBeNull();
  expect(panel.getByRole('button', { name: BLOCK })).toBeTruthy();
});

test('danh sách có trạng thái đang tải, trống và lỗi', async () => {
  users = [];
  let release = () => {};
  hold = new Promise((resolve) => {
    release = resolve;
  });
  const first = await openUsers();
  expect(first.panel.getByRole('status').textContent).toBe('Đang tải…');
  release();
  expect(await first.panel.findByText('Chưa có ai đăng nhập.')).toBeTruthy();
  await first.user.click(screen.getByRole('link', { name: 'Góp ý' }));
  readFailure = errorJson('INTERNAL_SERVER_ERROR', 'Lỗi máy chủ', 500);
  await first.user.click(screen.getByRole('link', { name: 'Người dùng' }));
  const panel = within(screen.getByRole('main'));
  expect((await panel.findByRole('alert')).textContent).toBe('Lỗi máy chủ');
  expect(panel.queryByRole('status')).toBeNull();
});
