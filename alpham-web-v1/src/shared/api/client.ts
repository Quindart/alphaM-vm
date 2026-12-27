import createClient from 'openapi-fetch';
import type { components, paths } from './api.gen.ts';

export type Schemas = components['schemas'];

export class ApiError extends Error {
  readonly code: string;
  readonly fields: Record<string, string>;
  constructor(code: string, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.fields = fields;
  }
}

export const api = createClient<paths>({
  baseUrl: location.origin,
  // Tra fetch ở mỗi lần gọi để test thay được.
  fetch: (request) => globalThis.fetch(request),
});

type Result<T> = { data?: T; error?: unknown; response: Response };

let onUnauthenticated = () => {};

export function setUnauthenticatedHandler(handler: () => void): void {
  onUnauthenticated = handler;
}

/** Trả về body, hoặc ném lỗi kèm thông báo của server để hiện cho người dùng. */
async function send<T>(call: Promise<Result<T>>): Promise<T | undefined> {
  const { data, error, response } = await call;
  if (response.ok) return data;
  const details = (error as Partial<Schemas['ErrorEnvelope']> | undefined)?.error;
  if (response.status === 401) onUnauthenticated();
  throw new ApiError(details?.code ?? 'UNKNOWN', details?.message ?? 'Có lỗi xảy ra, hãy thử lại', details?.fields);
}

export async function unwrap<T>(call: Promise<Result<{ success: true; data: T }>>): Promise<T> {
  const body = await send(call);
  if (!body) throw new ApiError('UNKNOWN', 'Có lỗi xảy ra, hãy thử lại');
  return body.data;
}

export async function complete(call: Promise<Result<unknown>>): Promise<void> {
  await send(call);
}

export const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));
