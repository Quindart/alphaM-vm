import { Link } from '@/shared/ui';
import { PageHeader } from '@/widgets/page-header';

export function NotFoundPage() {
  return (
    <>
      <PageHeader />
      <main className="list">
        <h2>Không tìm thấy trang này</h2>
        <p>
          <Link href="/">Về trang chính</Link>
        </p>
      </main>
    </>
  );
}
