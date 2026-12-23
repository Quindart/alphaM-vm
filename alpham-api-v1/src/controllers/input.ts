import { invalidRequest, notFound } from '../errors.ts';

export function parseId(value: unknown): number {
  const id = typeof value === 'string' && /^[1-9]\d*$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(id)) throw notFound();
  return id;
}

export function parseTitle(value: unknown): string {
  if (typeof value !== 'string') throw invalidRequest('Tên việc phải có từ 1 đến 200 ký tự');
  return value;
}

export function parseDone(value: unknown): boolean {
  if (typeof value !== 'boolean') throw invalidRequest('done phải là true hoặc false');
  return value;
}
