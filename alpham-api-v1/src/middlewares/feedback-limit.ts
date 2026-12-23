import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { fail } from '../views/envelope.ts';

export const feedbackLimit = (): RequestHandler =>
  rateLimit({
    windowMs: 60_000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (_req, res) => String(res.locals.user.id),
    message: fail('RATE_LIMITED', 'Bạn gửi quá nhanh, hãy thử lại sau một phút'),
  });
