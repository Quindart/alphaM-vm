import type { Schemas } from '@/shared/api';

const MESSAGES: Record<Schemas['LoginError'], string> = {
  cancelled: 'Bạn đã huỷ đăng nhập.',
  invalid_state: 'Lượt đăng nhập đã hết hạn, hãy thử lại.',
  email_not_verified: 'Email Google của bạn chưa được xác minh.',
  failed: 'Đăng nhập thất bại, hãy thử lại.',
  blocked: 'Tài khoản này đã bị khoá. Hãy liên hệ chủ dự án nếu cần dùng lại.',
};

const messageFor = (code: string): string => (Object.hasOwn(MESSAGES, code) ? MESSAGES[code as Schemas['LoginError']] : MESSAGES.failed);

interface Props {
  errorCode: string | null;
}

export function SignInCard({ errorCode }: Props) {
  return (
    <section className="card">
      <h2>Đăng nhập</h2>
      <p>Dùng tài khoản Google để gửi và theo dõi góp ý của bạn.</p>
      <a className="btn primary wide" href="/api/v1/auth/google/login">
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18.4 6A8.8 8.8 0 1 0 20.8 12H12" />
        </svg>
        Tiếp tục với Google
      </a>
      <p className="error" role="alert">{errorCode === null ? '' : messageFor(errorCode)}</p>
    </section>
  );
}
