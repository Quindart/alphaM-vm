import type { ErrorRequestHandler } from 'express';
import { AppError, invalidRequest } from '../errors.ts';
import { fail } from '../views/envelope.ts';

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const status = Number((error as { status?: unknown } | null)?.status);
  if (status >= 400 && status < 500) {
    const { code, message } = invalidRequest();
    return new AppError(status, code, message);
  }
  console.error(error);
  return new AppError(500, 'INTERNAL_SERVER_ERROR', 'Lỗi máy chủ');
}

export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  const { status, code, message, fields } = toAppError(error);
  res.status(status).json(req.path.startsWith('/api/') ? fail(code, message, fields) : { error: message });
};
