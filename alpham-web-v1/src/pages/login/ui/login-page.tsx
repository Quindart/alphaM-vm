import { SignInCard } from '@/features/sign-in';
import { PageHeader } from '@/widgets/page-header';

interface Props {
  errorCode: string | null;
}

export function LoginPage({ errorCode }: Props) {
  return (
    <>
      <PageHeader />
      <main className="login">
        <SignInCard errorCode={errorCode} />
      </main>
    </>
  );
}
