import { expect, test } from 'vitest';
import { parseRoute } from '@/app/route.ts';

test('đường dẫn đúng đổi thành route, chấp nhận dấu gạch chéo cuối', () => {
  expect(['/', '/workflows', '/workflows/', '/workflows/new', '/workflows/new/', '/workflows/2', '/workflows/12/', '/users', '/users/', '/feedback', '/feedback/'].map(parseRoute)).toEqual([
    { name: 'home' },
    { name: 'workflows' },
    { name: 'workflows' },
    { name: 'workflow-new' },
    { name: 'workflow-new' },
    { name: 'workflow', id: 2 },
    { name: 'workflow', id: 12 },
    { name: 'users' },
    { name: 'users' },
    { name: 'feedback' },
    { name: 'feedback' },
  ]);
});

test('mã không phải số nguyên dương an toàn hoặc đường dẫn lạ thì không tìm thấy', () => {
  for (const path of [
    '/khong-co', '/workflows/0', '/workflows/02', '/workflows/-1', '/workflows/1.5', '/workflows/1e3', '/workflows/abc',
    '/workflows/9007199254740992', '/workflows/1/x', '/workflows//', '/Workflows',
  ]) {
    expect(parseRoute(path), path).toEqual({ name: 'not-found' });
  }
});
