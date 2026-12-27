import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';

const css = readFileSync(resolve('src/app/style.css'), 'utf8');

test('email dài xuống dòng trong menu tài khoản, không tràn hay ép thành cột chữ', () => {
  expect(css).toMatch(/\.account-menu \{[^}]*width: \d+px;/);
  expect(css).toMatch(/\.account-menu p \{[^}]*overflow-wrap: anywhere;/);
});

test('màu chỉ khai báo ở biến, trang nền trắng', () => {
  const [root, ...rest] = css.split('\n');
  expect(root).toMatch(/--page: light-dark\(#fff,/);
  expect(rest.join('\n')).not.toMatch(/#[0-9a-f]{3,8}\b(?=[;,) ])|rgb\(/);
});

test('có kiểu cho giảm chuyển động', () => {
  expect(css).toMatch(/prefers-reduced-motion/);
});

test('phần chi tiết chiếm hết chiều cao bên phải, dính theo khi cuộn; điện thoại thì phủ toàn màn hình', () => {
  const [wide, narrow] = css.split('@media (max-width: 860px)');
  expect(wide).toMatch(/\.details-slot \{[^}]*position: sticky;[^}]*height: calc\(100dvh - var\(--header\)\);/);
  expect(narrow).toMatch(/\.details-slot \{[^}]*position: fixed; inset: 0;/);
});
