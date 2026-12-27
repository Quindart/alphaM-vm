import { expect, test } from 'vitest';
import { checkImport } from '../scripts/check-layers.ts';

test.each([
  ['pages/home/ui/home-page.tsx', '@/widgets/workflow-roadmap'],
  ['widgets/workflow-roadmap/ui/feedback-item.tsx', '@/entities/workflow'],
  ['entities/workflow/api/workflow-api.ts', '@/shared/api'],
  ['entities/workflow/api/workflow-api.ts', '../model/types.ts'],
  ['app/app.tsx', './main.tsx'],
  ['app/app.tsx', 'react'],
])('cho phép %s import %s', (file, specifier) => {
  expect(checkImport(file, specifier)).toBeUndefined();
});

test.each([
  ['shared/api/client.ts', '@/entities/workflow'],
  ['features/send-feedback/ui/form.tsx', '@/widgets/workflow-roadmap'],
  ['features/send-feedback/ui/form.tsx', '@/features/edit-workflow'],
  ['features/send-feedback/ui/form.tsx', '../../edit-workflow/index.ts'],
  ['pages/home/ui/home-page.tsx', '@/widgets/workflow-roadmap/ui/workflow-roadmap'],
  ['entities/workflow/index.ts', '@/entities/workflow/model/types'],
])('chặn %s import %s', (file, specifier) => {
  expect(checkImport(file, specifier)).toBeTypeOf('string');
});
