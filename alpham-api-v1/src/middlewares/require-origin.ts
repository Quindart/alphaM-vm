import type { RequestHandler } from 'express';
import { AppError } from '../errors.ts';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function requireOrigin(allowed: string): RequestHandler {
  return (req, _res, next) => {
    if (!SAFE_METHODS.has(req.method) && req.headers.origin !== allowed) {
      throw new AppError(403, 'BAD_ORIGIN', 'Request đến từ trang không được phép');
    }
    next();
  };
}
