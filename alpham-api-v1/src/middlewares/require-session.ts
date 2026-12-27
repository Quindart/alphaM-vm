import type { RequestHandler } from 'express';
import { readCookie, SESSION_COOKIE } from '../cookies.ts';
import { AppError } from '../errors.ts';
import type { AuthService } from '../services/auth.service.ts';

export function requireSession(auth: AuthService): RequestHandler {
  return (req, res, next) => {
    const token = readCookie(req, SESSION_COOKIE);
    const user = auth.authenticate(token);
    if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Bạn cần đăng nhập');
    res.locals.user = user;
    res.locals.sessionToken = token;
    next();
  };
}
