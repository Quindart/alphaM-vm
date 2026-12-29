import type { User } from '@/entities/session';
import { AccountMenu } from '@/features/sign-out';
import { FeedbackTable } from '@/widgets/feedback-table';
import { PageHeader } from '@/widgets/page-header';

interface Props {
  user: User;
  onSignedOut(): void;
}

export function FeedbackPage({ user, onSignedOut }: Props) {
  return (
    <>
      <PageHeader>
        <AccountMenu email={user.email} onSignedOut={onSignedOut} />
      </PageHeader>
      <main className="page">
        <h2>Quản lý góp ý</h2>
        <FeedbackTable />
      </main>
    </>
  );
}
