import { useCallback, useEffect, useState } from 'react';
import { getCurrentUser, type User } from '@/entities/session';
import { HomePage } from '@/pages/home';
import { LoginPage } from '@/pages/login';
import { NotFoundPage } from '@/pages/not-found';
import { messageOf, setUnauthenticatedHandler } from '@/shared/api';
import { usePath } from '@/shared/lib';

type State = { status: 'loading' } | { status: 'failed'; message: string } | { status: 'ready'; user: User | null };

export function App() {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [loginError] = useState(() => new URLSearchParams(location.search).get('login_error'));

  const path = usePath();

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      setState({ status: 'ready', user: await getCurrentUser() });
    } catch (error) {
      setState({ status: 'failed', message: messageOf(error) });
    }
  }, []);
  const showLogin = useCallback(() => setState({ status: 'ready', user: null }), []);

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
  return path === '/' ? <HomePage user={state.user} onSignedOut={showLogin} /> : <NotFoundPage />;
}
