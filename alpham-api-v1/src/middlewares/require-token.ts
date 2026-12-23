import { createHash, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { AppError } from '../errors.ts';

const digest = (value: string) => createHash('sha256').update(value).digest();

export function requireToken(token: string): RequestHandler {
  const expected = digest(`Bearer ${token}`);
  return (req, _res, next) => {
    if (!timingSafeEqual(digest(req.headers.authorization ?? ''), expected)) {
      throw new AppError(401, 'UNAUTHORIZED', 'Không có quyền');
    }
    next();
  };
}
