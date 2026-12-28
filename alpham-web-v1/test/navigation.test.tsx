import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '@/app/app.tsx';
import './browser.ts';

const AT = '2026-12-27T03:00:00.000Z';
const config = {
  channelId: 'C0MAIN', hermesBotToken: 'xoxb-h', hermesAppToken: 'xapp-h', feedbackBotToken: 'xoxb-g',
  allowedUsers: 'U1', provider: 'anthropic', model: 'claude-x', apiKey: 'sk-1',
};
const workflow = { id: 1, name: 'Góp ý chung', isDefault: true, enabled: true, status: 'ready', error: null, feedbackCount: 0 };

let signedIn: boolean;
let reads: string[];

const json = (data: unknown) => Response.json({ success: true, data });

beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, '', '/');
  signedIn = true;
  reads = [];
  vi.stubGlobal('fetch', async (request: Request) => {
    const { pathname } = new URL(request.url);
    reads.push(pathname);
    if (!signedIn) return Response.json({ success: false, error: { code: 'UNAUTHENTICATED', message: 'Bạn cần đăng nhập' } }, { status: 401 });
    if (pathname === '/api/v1/session') return json({ id: 1, email: 'an@example.com', name: 'An', isAdmin: true });
    if (pathname === '/api/v1/workflows') return json([workflow]);
    if (pathname.endsWith('/roadmap')) return json({ updatedAt: AT, phases: [], completed: 0, feedback: [] });
    if (pathname.endsWith('/settings')) return json({ syncedAt: AT, settings: [] });
    return json({ workflow, config });
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function openAt(path: string) {
  history.replaceState(null, '', path);
  render(<App />);
  return userEvent.setup();
}

const home = () => screen.findByRole('button', { name: 'Gửi góp ý' });
const notFound = () => screen.findByText('Không tìm thấy trang này');

test('đường dẫn không có trong app thì báo không tìm thấy, có link về trang chính', async () => {
  openAt('/khong-co');
  expect(await notFound()).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Về trang chính' }).getAttribute('href')).toBe('/');
  expect(screen.queryByRole('button', { name: 'Gửi góp ý' })).toBeNull();
});

test('link về trang chính không tải lại app, quay lại thì về trang trước', async () => {
  const user = openAt('/khong-co');
  await notFound();
  await user.click(screen.getByRole('link', { name: 'Về trang chính' }));
  expect(await home()).toBeTruthy();
  expect(location.pathname).toBe('/');
  expect(reads.filter((path) => path === '/api/v1/session')).toHaveLength(1);
  history.back();
  expect(await notFound()).toBeTruthy();
  expect(location.pathname).toBe('/khong-co');
});

test('mở link kèm Ctrl, Cmd, Shift hoặc nút giữa thì để trình duyệt xử lý', async () => {
  openAt('/khong-co');
  await notFound();
  const link = screen.getByRole('link', { name: 'Về trang chính' });
  const native: boolean[] = [];
  const record = (event: Event) => {
    native.push(!event.defaultPrevented);
    event.preventDefault();
  };
  window.addEventListener('click', record);
  for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
    fireEvent.click(link, init);
  }
  window.removeEventListener('click', record);
  expect(native).toEqual([true, true, true, true]);
  expect(location.pathname).toBe('/khong-co');
  expect(screen.getByText('Không tìm thấy trang này')).toBeTruthy();
});

test('đang sửa dở mà bấm quay lại: chọn ở lại thì giữ nguyên, đồng ý thì rời trang', async () => {
  const user = openAt('/khong-co');
  await notFound();
  await user.click(screen.getByRole('link', { name: 'Về trang chính' }));
  await home();
  await user.click(within(await screen.findByRole('region', { name: 'Sơ đồ workflow' })).getByRole('button', { name: /^Hermes sửa/ }));
  const panel = within(screen.getByRole('complementary'));
  await user.click(panel.getByText('Cấu hình và API key'));
  await user.click(await panel.findByRole('button', { name: 'Sửa cấu hình' }));
  await user.type(await panel.findByLabelText('Model'), 'z');
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  const restored = new Promise<void>((resolve) => {
    let count = 0;
    const listen = () => {
      if (++count < 2) return;
      window.removeEventListener('popstate', listen);
      resolve();
    };
    window.addEventListener('popstate', listen);
  });
  history.back();
  await restored;
  expect(location.pathname).toBe('/');
  expect(screen.getByLabelText<HTMLInputElement>('Model').value).toBe('claude-xz');
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(confirm).toHaveBeenCalledWith('Bạn có thay đổi chưa lưu. Bỏ thay đổi?');
  confirm.mockReturnValue(true);
  history.back();
  expect(await notFound()).toBeTruthy();
  expect(location.pathname).toBe('/khong-co');
  expect(confirm).toHaveBeenCalledTimes(2);
});

test('chưa đăng nhập thì đường dẫn nào cũng hiện màn hình đăng nhập', async () => {
  signedIn = false;
  openAt('/khong-co');
  expect(await screen.findByRole('link', { name: /Google/ })).toBeTruthy();
  expect(screen.queryByText('Không tìm thấy trang này')).toBeNull();
});

async function editModel(user: ReturnType<typeof openAt>) {
  await notFound();
  await user.click(screen.getByRole('link', { name: 'Về trang chính' }));
  await home();
  await user.click(within(await screen.findByRole('region', { name: 'Sơ đồ workflow' })).getByRole('button', { name: /^Hermes sửa/ }));
  await user.click(screen.getByText('Cấu hình và API key'));
  await user.click(await screen.findByRole('button', { name: 'Sửa cấu hình' }));
  await user.type(await screen.findByLabelText('Model'), 'z');
}

const asksBeforeUnload = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));

test('thu gọn form đang sửa dở thì không còn gì để hỏi khi quay lại', async () => {
  const user = openAt('/khong-co');
  await editModel(user);
  await user.click(screen.getByText('Cấu hình và API key'));
  expect(screen.queryByLabelText('Model')).toBeNull();
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  history.back();
  expect(await notFound()).toBeTruthy();
  expect(confirm).not.toHaveBeenCalled();
});

test('tải lại hoặc đóng tab chỉ bị hỏi khi có thay đổi chưa lưu', async () => {
  const user = openAt('/khong-co');
  expect(asksBeforeUnload()).toBe(false);
  await editModel(user);
  expect(asksBeforeUnload()).toBe(true);
  await user.type(screen.getByLabelText('Model'), '{Backspace}');
  expect(asksBeforeUnload()).toBe(false);
});

test('đổi neo trong cùng trang không hỏi, lần quay lại sau vẫn hỏi và giữ nguyên trang', async () => {
  const user = openAt('/khong-co');
  await editModel(user);
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  location.hash = 'x';
  await waitFor(() => expect(location.hash).toBe('#x'));
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(confirm).not.toHaveBeenCalled();
  history.go(-2);
  await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(location.pathname + location.hash).toBe('/#x'));
  expect(screen.getByLabelText<HTMLInputElement>('Model').value).toBe('claude-xz');
});
