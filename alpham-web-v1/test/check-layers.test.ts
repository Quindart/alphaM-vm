import { expect, test } from 'vitest';
import { checkImport } from '../scripts/check-layers.ts';

test.each([
  ['pages/home/ui/home-page.tsx', '@/widgets/todo-list'],
  ['widgets/todo-list/ui/todo-row.tsx', '@/entities/todo'],
  ['entities/todo/api/todo-api.ts', '@/shared/api'],
  ['entities/todo/api/todo-api.ts', '../model/types.ts'],
  ['app/app.tsx', './main.tsx'],
  ['app/app.tsx', 'react'],
])('cho phép %s import %s', (file, specifier) => {
  expect(checkImport(file, specifier)).toBeUndefined();
});

test.each([
  ['shared/api/client.ts', '@/entities/todo'],
  ['features/add-todo/ui/form.tsx', '@/widgets/todo-list'],
  ['features/add-todo/ui/form.tsx', '@/features/edit-todo'],
  ['features/add-todo/ui/form.tsx', '../../edit-todo/index.ts'],
  ['pages/home/ui/home-page.tsx', '@/widgets/todo-list/ui/todo-list'],
  ['entities/todo/index.ts', '@/entities/todo/model/types'],
])('chặn %s import %s', (file, specifier) => {
  expect(checkImport(file, specifier)).toBeTypeOf('string');
});
