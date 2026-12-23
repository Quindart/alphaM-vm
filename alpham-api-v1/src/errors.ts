export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const invalidRequest = (message = 'Request không hợp lệ') => new AppError(400, 'INVALID_REQUEST', message);
export const notFound = () => new AppError(404, 'NOT_FOUND', 'Không tìm thấy');
