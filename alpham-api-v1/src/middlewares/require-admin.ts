import type { RequestHandler } from 'express';
import type { SessionLocals } from '../api.ts';
import { notFound } from '../errors.ts';

export function requireAdmin(isAdmin: (email: string) => boolean): RequestHandler {
  return (_req, res, next) => {
    if (!isAdmin((res.locals as SessionLocals).user.email)) throw notFound();
    next();
  };
}
