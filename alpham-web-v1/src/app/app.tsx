import { useCallback, useEffect, useState } from 'react';
import { getCurrentUser, type User } from '@/entities/session';
import { FeedbackPage } from '@/pages/feedback';
import { HomePage } from '@/pages/home';
import { LoginPage } from '@/pages/login';
import { NotFoundPage } from '@/pages/not-found';
import { UsersPage } from '@/pages/users';
import { EditWorkflowPage, NewWorkflowPage, WorkflowsPage } from '@/pages/workflows';
import { messageOf, setUnauthenticatedHandler } from '@/shared/api';
import { usePath } from '@/shared/lib';
import { AppSidebar } from '@/widgets/app-sidebar';
import { parseRoute, type Route } from './route.ts';

type State = { status: 'loading' } | { status: 'failed'; message: string } | { status: 'ready'; user: User | null };

export function App() {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [loginError] = useState(() => new URLSearchParams(location.search).get('login_error'));

  const path = usePath();
  const [chosenId, setChosenId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      setState({ status: 'ready', user: await getCurrentUser() });
    } catch (error) {
      setState({ status: 'failed', message: messageOf(error) });
    }
  }, []);
  const showLogin = useCallback(() => {
    setChosenId(null);
    setState({ status: 'ready', user: null });
  }, []);

  useEffect(() => {
    if (location.search) history.replaceState(history.state, '', location.pathname);
    setUnauthenticatedHandler(showLogin);
    void load();
    return () => setUnauthenticatedHandler(() => {});
  }, [load, showLogin]);

  if (state.status === 'loading') return <p className="notice" role="status">Đang tải…</p>;
  if (state.status === 'failed') {
    return (
      <section className="card">
        <p role="alert">{state.message}</p>
        <button type="button" className="btn primary" onClick={() => void load()}>
          Thử lại
        </button>
      </section>
    );
  }
  if (!state.user) return <LoginPage errorCode={loginError} />;
  const { user } = state;
  const session = { user, onSignedOut: showLogin };

  function pageOf(route: Route) {
    if (route.name === 'home') return <HomePage {...session} chosenId={chosenId} onChoose={setChosenId} />;
    if (route.name === 'not-found' || !user.isAdmin) return <NotFoundPage />;
    if (route.name === 'users') return <UsersPage {...session} />;
    if (route.name === 'feedback') return <FeedbackPage {...session} />;
    if (route.name === 'workflows') return <WorkflowsPage {...session} onChoose={setChosenId} />;
    if (route.name === 'workflow-new') return <NewWorkflowPage {...session} onChoose={setChosenId} />;
    return <EditWorkflowPage key={route.id} {...session} id={route.id} notFound={<NotFoundPage />} />;
  }

  const page = pageOf(parseRoute(path));
  if (!user.isAdmin) return page;
  return (
    <div className="layout">
      <AppSidebar path={path} />
      <div className="layout-page">{page}</div>
    </div>
  );
}
