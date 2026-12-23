import type { CookieOptions, Request } from 'express';

export const SESSION_COOKIE = 'alpham_vm_sid';
export const OAUTH_COOKIE = 'alpham_vm_oauth';
export const OAUTH_COOKIE_PATH = '/api/v1/auth/google';

export function readCookie(req: Request, name: string): string {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [key, value] = part.trim().split('=', 2);
    if (key === name) return value ?? '';
  }
  return '';
}

export const cookieOptions = (publicBaseUrl: string, path = '/'): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: publicBaseUrl.startsWith('https:'),
  path,
});
