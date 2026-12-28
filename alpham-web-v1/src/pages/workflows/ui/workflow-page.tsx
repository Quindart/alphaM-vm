import type { ReactNode } from 'react';
import type { User } from '@/entities/session';
import { AccountMenu } from '@/features/sign-out';
import { PageHeader } from '@/widgets/page-header';

export interface SessionProps {
  user: User;
  onSignedOut(): void;
}

interface Props extends SessionProps {
  narrow?: boolean;
  children: ReactNode;
}

export function WorkflowPage({ user, onSignedOut, narrow, children }: Props) {
  return (
    <>
      <PageHeader>
        <AccountMenu email={user.email} onSignedOut={onSignedOut} />
      </PageHeader>
      <main className={narrow ? 'page narrow' : 'page'}>{children}</main>
    </>
  );
}
