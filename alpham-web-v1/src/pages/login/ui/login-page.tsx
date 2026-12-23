import { SignInCard } from '@/features/sign-in';
import { PageFooter } from '@/widgets/page-footer';
import { PageHeader } from '@/widgets/page-header';

interface Props {
  errorCode: string | null;
}

export function LoginPage({ errorCode }: Props) {
  return (
    <>
      <PageHeader />
      <main>
        <SignInCard errorCode={errorCode} />
      </main>
      <PageFooter />
    </>
  );
}
