import type { Account } from '@kindred/contracts';
import { Check, LogOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { authApi } from './features/auth/auth-api';
import { AuthForm } from './features/auth/AuthForm';

export function App() {
  const { pathname } = useLocation();
  const isSignup = pathname === '/signup';
  const [account, setAccount] = useState<Account | null>(null);
  const sessionRestore = useRef<AbortController | null>(null);
  const [isSigningOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    sessionRestore.current = controller;
    authApi.session(controller.signal).then(({ account }) => {
      if (!controller.signal.aborted) setAccount(account);
    }).catch(() => {
      // The forms surface connection errors when submitted.
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    document.title = `${account ? 'Your account' : isSignup ? 'Sign up' : 'Log in'} | Kindred`;
  }, [isSignup, account]);

  function onAuthenticated(account: Account) {
    sessionRestore.current?.abort();
    setAccount(account);
  }

  async function signOut() {
    setSignOutError('');
    setSigningOut(true);
    try {
      await authApi.logout();
      setAccount(null);
    } catch {
      setSignOutError('We couldn’t log you out. Please try again.');
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="site">
      <header className="site-header">
        <Link className="brand" to="/login" aria-label="Kindred home">
          <img src="/kindred.svg" alt="" width="40" height="40" />
          <span>kindred<span className="brand-period">.</span></span>
        </Link>
        {!account && (
          <nav className="account-nav" aria-label="Account">
            <span>{isSignup ? 'Already a member?' : 'New to Kindred?'}</span>
            <Link className="nav-link" to={isSignup ? '/login' : '/signup'}>
              {isSignup ? 'Log in' : 'Sign up'}
            </Link>
          </nav>
        )}
      </header>

      <main className="auth-layout">
        <div className="form-panel">
          {account ? (
            <section className="form-content" aria-labelledby="account-title">
              <p className="eyebrow"><Check size={16} aria-hidden="true" /> Signed in</p>
              <h1 id="account-title">You’re in, <em>{account.name.split(' ')[0]}.</em></h1>
              <p className="intro">You’re signed in as <strong>{account.email}</strong>.</p>
              {signOutError && <p className="form-error" role="alert">{signOutError}</p>}
              <button className="primary-button" onClick={signOut} disabled={isSigningOut}>
                <LogOut size={18} aria-hidden="true" /> {isSigningOut ? 'Logging out…' : 'Log out'}
              </button>
            </section>
          ) : (
            <Routes>
              <Route path="/login" element={<AuthForm key="login" mode="login" onAuthenticated={onAuthenticated} />} />
              <Route path="/signup" element={<AuthForm key="signup" mode="signup" onAuthenticated={onAuthenticated} />} />
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          )}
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
