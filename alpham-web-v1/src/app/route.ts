export type Route =
  | { name: 'home' }
  | { name: 'workflows' }
  | { name: 'workflow-new' }
  | { name: 'workflow'; id: number }
  | { name: 'users' }
  | { name: 'feedback' }
  | { name: 'not-found' };

export function parseRoute(path: string): Route {
  const trimmed = path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
  if (trimmed === '/') return { name: 'home' };
  if (trimmed === '/users') return { name: 'users' };
  if (trimmed === '/feedback') return { name: 'feedback' };
  if (trimmed === '/workflows') return { name: 'workflows' };
  if (trimmed === '/workflows/new') return { name: 'workflow-new' };
  const id = Number(/^\/workflows\/([1-9]\d*)$/.exec(trimmed)?.[1]);
  return Number.isSafeInteger(id) ? { name: 'workflow', id } : { name: 'not-found' };
}
