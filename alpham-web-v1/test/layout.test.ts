import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';

const css = readFileSync(resolve('src/app/style.css'), 'utf8');

test('email trên màn hình hẹp được xuống dòng riêng, không bị nút ép thành cột chữ', () => {
  expect(css).toMatch(/\.account span \{[^}]*flex: 1 1 200px;/);
});
