import { globSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SHARED = ['api.gen.ts', 'api.ts', 'cookies.ts', 'errors.ts'];
const ENTRY = ['app.ts', 'config.ts', 'release.ts', 'server.ts'];

const ALLOWED: Record<string, readonly string[]> = {
  routes: ['routes', 'controllers', 'middlewares', 'services', 'express'],
  controllers: ['controllers', 'services', 'views', 'api.ts', 'cookies.ts', 'errors.ts', 'express'],
  middlewares: ['middlewares', 'services', 'views', 'api.ts', 'cookies.ts', 'errors.ts', 'express', 'express-rate-limit'],
  services: ['services', 'models', 'integrations', 'api.ts', 'errors.ts'],
  models: ['models', 'api.ts', 'node:sqlite'],
  integrations: ['integrations', 'jose'],
  views: ['views', 'api.ts'],
};
const SHARED_ALLOWED = [...SHARED, 'models', 'express'];
const LIMITED_PACKAGES = new Set(['express', 'express-rate-limit', 'jose', 'node:sqlite']);

export const importsOf = (source: string): string[] =>
  [...source.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"]([^'"]+)['"]/g)].map((match) => match[1]!);

export function checkImport(file: string, specifier: string): string | undefined {
  const [from = ''] = file.split('/');
  if (ENTRY.includes(from)) return undefined;
  const allowed = SHARED.includes(from) ? SHARED_ALLOWED : ALLOWED[from];
  if (!allowed) return `${from} không phải là một tầng; các tầng: ${Object.keys(ALLOWED).join(', ')}`;
  const isLocal = specifier.startsWith('.');
  if (!isLocal && !LIMITED_PACKAGES.has(specifier)) return undefined;
  const target = isLocal ? join(dirname(file), specifier).split('/')[0]! : specifier;
  return allowed.includes(target) ? undefined : `${from} không được import ${target}`;
}

if (import.meta.main) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '../src');
  const errors = globSync('**/*.ts', { cwd: root }).flatMap((file) =>
    importsOf(readFileSync(join(root, file), 'utf8')).flatMap((specifier) => {
      const error = checkImport(file, specifier);
      return error ? [`src/${file}: ${specifier}: ${error} (docs/rules/architecture.md)`] : [];
    }),
  );
  if (errors.length > 0) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
}
