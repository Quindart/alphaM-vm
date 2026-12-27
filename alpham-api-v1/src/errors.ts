export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string> | undefined;
  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const invalidRequest = (message = 'Request không hợp lệ', fields?: Record<string, string>) =>
  new AppError(400, 'INVALID_REQUEST', message, fields);
export const notFound = () => new AppError(404, 'NOT_FOUND', 'Không tìm thấy');
