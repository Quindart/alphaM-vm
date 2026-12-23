import { globSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const LAYERS = ['shared', 'entities', 'features', 'widgets', 'pages', 'app'];
const SLICED = new Set(['entities', 'features', 'widgets', 'pages']);

export function checkImport(file: string, specifier: string): string | undefined {
  const inside = specifier.startsWith('@/');
  if (!inside && !specifier.startsWith('.')) return undefined;
  const target = inside ? specifier.slice(2) : join(dirname(file), specifier);
  const [fromLayer = '', fromSlice] = file.split('/');
  const [toLayer = '', toSlice, ...rest] = target.split('/');
  const sameSlice = fromLayer === toLayer && (!SLICED.has(fromLayer) || fromSlice === toSlice);
  if (sameSlice) return inside && SLICED.has(fromLayer) ? 'trong cùng slice phải dùng đường dẫn tương đối' : undefined;
  if (!inside) return 'ra ngoài slice phải dùng alias @/';
  if (fromLayer === toLayer) return 'không import ngang giữa hai slice cùng layer';
  if (LAYERS.indexOf(toLayer) > LAYERS.indexOf(fromLayer)) return `${fromLayer} không được import ${toLayer}`;
  if (rest.length > 0) return 'chỉ import qua index.ts của slice';
  return undefined;
}

if (import.meta.main) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '../src');
  const errors = globSync('**/*.{ts,tsx}', { cwd: root }).flatMap((file) =>
    [...readFileSync(join(root, file), 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].flatMap(([, specifier]) => {
      const error = checkImport(relative('.', file), specifier!);
      return error ? [`src/${file}: ${specifier}: ${error}`] : [];
    }),
  );
  if (errors.length > 0) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
}
