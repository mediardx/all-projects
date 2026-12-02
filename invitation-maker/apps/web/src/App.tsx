import type { Account } from '@kindred/contracts';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { authApi } from './features/auth/auth-api';
import { AuthForm } from './features/auth/AuthForm';
import { Studio } from './features/studio/Studio';

export function App() {
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  const isSignup = pathname === '/signup';
  const [account, setAccount] = useState<Account | null>();
  const sessionRestore = useRef<AbortController | null>(null);
  const [isSigningOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    sessionRestore.current = controller;
    authApi.session(controller.signal).then(({ account }) => {
      if (!controller.signal.aborted) setAccount(account);
    }).catch(() => {
      if (!controller.signal.aborted) setAccount(null);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const page = pathname.startsWith('/create/') ? 'Invitation Editor' : 'Invitation Studio';
    document.title = `${account ? page : isSignup ? 'Sign up' : 'Log in'} | Kindred`;
  }, [pathname, isSignup, account]);

  function onAuthenticated(account: Account) {
    sessionRestore.current?.abort();
    setAccount(account);
    if (typeof state?.returnTo === 'string' && /^\/create\/[a-z-]+$/.test(state.returnTo)) {
      navigate(state.returnTo, { replace: true });
    }
  }

  async function signOut() {
    setSignOutError('');
    setSigningOut(true);
    try {
      await authApi.logout();
      setAccount(null);
      navigate('/login', { replace: true });
    } catch {
      setSignOutError('We couldn’t log you out. Please try again.');
    } finally {
      setSigningOut(false);
    }
  }

  if (account === undefined) {
    return <main className="session-loading" role="status">Opening Kindred…</main>;
  }

  if (account) {
    if (pathname === '/login' || pathname === '/signup') return <Navigate to="/" replace />;

    return (
      <Studio
        account={account}
        onSignOut={signOut}
        isSigningOut={isSigningOut}
        signOutError={signOutError}
      />
    );
  }

  if (pathname.startsWith('/create/')) {
    return <Navigate to="/login" state={{ returnTo: pathname }} replace />;
  }

  return (
    <div className="site">
      <header className="site-header">
        <Link className="brand" to="/login" aria-label="Kindred home">
          <img src="/kindred.svg" alt="" width="40" height="40" />
          <span>kindred<span className="brand-period">.</span></span>
        </Link>
        <nav className="account-nav" aria-label="Account">
          <span>{isSignup ? 'Already a member?' : 'New to Kindred?'}</span>
          <Link className="nav-link" to={isSignup ? '/login' : '/signup'} state={state}>
            {isSignup ? 'Log in' : 'Sign up'}
          </Link>
        </nav>
      </header>

      <main className="auth-layout">
        <div className="form-panel">
          <Routes>
            <Route path="/login" element={<AuthForm key="login" mode="login" onAuthenticated={onAuthenticated} />} />
            <Route path="/signup" element={<AuthForm key="signup" mode="signup" onAuthenticated={onAuthenticated} />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </div>

        <aside className="editorial-panel" aria-label="The invitation studio">
          <img src="/invitation-still-life.png" alt="" fetchPriority="high" width="1024" height="1536" />
          <div className="editorial-copy">
            <span className="editorial-rule" aria-hidden="true" />
            <p>It starts with<br />an <em>invitation.</em></p>
            <span>Design cards for the moments you want to share.</span>
          </div>
        </aside>
      </main>
    </div>
  );
}
