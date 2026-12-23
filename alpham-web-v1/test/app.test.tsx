import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '@/app/app.tsx';
import type { Todo } from '@/entities/todo';

let signedIn: boolean;
let todos: Todo[];
let calls: { route: string; body: unknown }[];
/** Đặt để request ghi tiếp theo trả lỗi. */
let failure: Response | undefined;

const json = (data: unknown, status = 200) => Response.json({ success: true, data }, { status });
const errorJson = (code: string, message: string, status: number) =>
  Response.json({ success: false, error: { code, message } }, { status });
const unauthenticated = () => errorJson('UNAUTHENTICATED', 'Bạn cần đăng nhập', 401);

beforeEach(() => {
  signedIn = true;
  history.replaceState(null, '', '/');
  // Đã xoá việc id 1, nên id không trùng với vị trí trong danh sách.
  todos = [{ id: 2, title: 'Mua sữa', done: false }, { id: 5, title: 'Đọc sách', done: false }];
  calls = [];
  failure = undefined;
  vi.stubGlobal('fetch', async (request: Request) => {
    const { pathname } = new URL(request.url);
    if (!signedIn) return unauthenticated();
    if (request.method === 'GET') return json(pathname === '/api/v1/session' ? { id: 1, email: 'an@example.com', name: 'An' } : todos);
    const text = await request.text();
    const body = text ? JSON.parse(text) : undefined;
    calls.push({ route: `${request.method} ${pathname}`, body });
    if (failure) return failure;
    if (request.method === 'DELETE' && pathname.startsWith('/api/v1/session')) {
      signedIn = false;
      return new Response(null, { status: 204 });
    }
    if (pathname === '/api/v1/feedback') return json({ id: 'FB-7' }, 201);
    const id = Number(pathname.split('/').at(-1));
    if (request.method === 'DELETE') {
      todos = todos.filter((todo) => todo.id !== id);
      return new Response(null, { status: 204 });
    }
    if (request.method === 'PATCH') {
      todos = todos.map((todo) => (todo.id === id ? { ...todo, ...body } : todo));
      return json(todos.find((todo) => todo.id === id));
    }
    todos = [...todos, { id: 6, title: body.title, done: false }];
    return json(todos.at(-1), 201);
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function open() {
  render(<App />);
  await screen.findByText('Mua sữa');
  return userEvent.setup();
}

test('có header, footer và hai khung riêng', async () => {
  await open();
  expect(within(screen.getByRole('banner')).getByRole('heading', { level: 1 }).textContent).toBe('Việc cần làm');
  expect(within(screen.getByRole('contentinfo')).getByRole('link').getAttribute('href')).toBe('#feedback');
  expect(document.querySelectorAll('main > section.card')).toHaveLength(2);
  expect(document.querySelector('main > section:last-child #feedback')).not.toBeNull();
});

test('xoá đúng việc được chọn theo id (FB-3)', async () => {
  const user = await open();
  await user.click(screen.getByRole('button', { name: 'Xoá Mua sữa' }));
  await waitFor(() => expect(screen.queryByText('Mua sữa')).toBeNull());
  expect(calls).toEqual([{ route: 'DELETE /api/v1/todos/2', body: undefined }]);
  expect(screen.getByText('Đọc sách')).toBeTruthy();
});

test('thêm việc rồi xoá trắng ô nhập', async () => {
  const user = await open();
  const input = screen.getByLabelText<HTMLInputElement>('Việc mới');
  await user.type(input, 'Tập chạy{Enter}');
  await screen.findByText('Tập chạy');
  expect(calls).toEqual([{ route: 'POST /api/v1/todos', body: { title: 'Tập chạy' } }]);
  expect(input.value).toBe('');
});

test('đánh dấu xong', async () => {
  const user = await open();
  await user.click(screen.getByRole('checkbox', { name: 'Đọc sách' }));
  await waitFor(() => expect(calls).toEqual([{ route: 'PATCH /api/v1/todos/5', body: { done: true } }]));
  expect(screen.getByRole<HTMLInputElement>('checkbox', { name: 'Đọc sách' }).checked).toBe(true);
});

test('đánh dấu lỗi thì trở lại như cũ và báo lỗi', async () => {
  const user = await open();
  failure = errorJson('NOT_FOUND', 'Không tìm thấy', 404);
  await user.click(screen.getByRole('checkbox', { name: 'Đọc sách' }));
  await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Không tìm thấy'));
  await waitFor(() => expect(screen.getByRole<HTMLInputElement>('checkbox', { name: 'Đọc sách' }).checked).toBe(false));
});

test('sửa tên việc (FB-6)', async () => {
  const user = await open();
  await user.click(screen.getByRole('button', { name: 'Sửa Đọc sách' }));
  // Tên cũ được bôi đen sẵn nên gõ là thay luôn.
  await user.keyboard('Đọc báo{Enter}');
  await screen.findByText('Đọc báo');
  expect(calls).toEqual([{ route: 'PATCH /api/v1/todos/5', body: { title: 'Đọc báo' } }]);
});

test.each(['Huỷ', 'Escape'])('bỏ sửa bằng %s thì giữ tên cũ và trả focus về nút Sửa', async (way) => {
  const user = await open();
  await user.click(screen.getByRole('button', { name: 'Sửa Đọc sách' }));
  await user.keyboard('Khác');
  if (way === 'Huỷ') await user.click(screen.getByRole('button', { name: 'Huỷ' }));
  else await user.keyboard('{Escape}');
  expect(screen.getByText('Đọc sách')).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Sửa Đọc sách' }));
  expect(calls).toEqual([]);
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

test('báo khi chưa có việc nào', async () => {
  todos = [];
  render(<App />);
  expect(await screen.findByText('Chưa có việc nào.')).toBeTruthy();
});

test('chưa đăng nhập thì chỉ thấy màn hình đăng nhập', async () => {
  signedIn = false;
  render(<App />);
  const link = await screen.findByRole('link', { name: 'Tiếp tục với Google' });
  expect(link.getAttribute('href')).toBe('/api/v1/auth/google/login');
  expect(screen.queryByLabelText('Việc mới')).toBeNull();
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

test('session hết hạn giữa chừng thì quay lại màn hình đăng nhập', async () => {
  const user = await open();
  signedIn = false;
  await user.click(screen.getByRole('checkbox', { name: 'Đọc sách' }));
  await screen.findByRole('link', { name: 'Tiếp tục với Google' });
});

test('không tải được tài khoản thì báo lỗi và cho thử lại', async () => {
  const working = globalThis.fetch;
  vi.stubGlobal('fetch', async () => new Response('lỗi', { status: 502 }));
  render(<App />);
  const retry = await screen.findByRole('button', { name: 'Thử lại' });
  vi.stubGlobal('fetch', working);
  await userEvent.setup().click(retry);
  await screen.findByText('Mua sữa');
});
