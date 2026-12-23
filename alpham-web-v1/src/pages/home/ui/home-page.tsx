import type { User } from '@/entities/session';
import { FeedbackForm } from '@/features/send-feedback';
import { SignOutButtons } from '@/features/sign-out';
import { PageFooter } from '@/widgets/page-footer';
import { PageHeader } from '@/widgets/page-header';
import { TodoList } from '@/widgets/todo-list';

interface Props {
  user: User;
  onSignedOut(): void;
}

export function HomePage({ user, onSignedOut }: Props) {
  return (
    <>
      <PageHeader>
        <div className="account">
          <span>{user.email}</span>
          <SignOutButtons onSignedOut={onSignedOut} />
        </div>
      </PageHeader>
      <main>
        <TodoList />
        <FeedbackForm />
      </main>
      <PageFooter>
        <a href="#feedback">Góp ý cho chúng tôi</a>
      </PageFooter>
    </>
  );
}
