import type { User } from '@/entities/session';
import { AccountMenu } from '@/features/sign-out';
import { PageHeader } from '@/widgets/page-header';
import { UserList } from '@/widgets/user-list';

interface Props {
  user: User;
  onSignedOut(): void;
}

export function UsersPage({ user, onSignedOut }: Props) {
  return (
    <>
      <PageHeader>
        <AccountMenu email={user.email} onSignedOut={onSignedOut} />
      </PageHeader>
      <main className="page">
        <h2>Quản lý người dùng</h2>
        <UserList />
      </main>
    </>
  );
}
