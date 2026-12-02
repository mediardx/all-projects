import type { Account } from '@kindred/contracts';
import { LayoutGrid, LogOut } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { InvitationEditor } from './InvitationEditor';
import { TemplateCarousel } from './TemplateCarousel';
import './studio.css';

type Props = {
  account: Account;
  onSignOut: () => Promise<void>;
  isSigningOut: boolean;
  signOutError: string;
};

export function Studio({ account, onSignOut, isSigningOut, signOutError }: Props) {
  const firstName = account.name.trim().split(/\s+/)[0];

  return (
    <div className="studio" id="studio">
      <header className="studio-header studio-shell">
        <Link className="brand" to="/#studio" aria-label="Kindred home">
          <img src="/kindred.svg" alt="" width="40" height="40" />
          <span>kindred<span className="brand-period">.</span></span>
        </Link>
        <nav className="studio-nav" aria-label="Studio navigation">
          <Link to="/#studio">Studio</Link>
          <Link to="/#styles">Invitation styles</Link>
        </nav>
        <div className="studio-account">
          <span className="studio-avatar" aria-hidden="true">{Array.from(firstName)[0]?.toLocaleUpperCase()}</span>
          <span className="studio-name" title={account.name}>{firstName}</span>
          <button type="button" className="studio-logout" onClick={onSignOut} disabled={isSigningOut}>
            <LogOut size={16} aria-hidden="true" />
            <span>{isSigningOut ? 'Logging out…' : 'Log out'}</span>
          </button>
        </div>
      </header>

      <main className="studio-shell">
        {signOutError && <p className="form-error studio-error" role="alert">{signOutError}</p>}
        <Routes>
          <Route path="/" element={<StudioHome />} />
          <Route path="/create/:templateId" element={<InvitationEditor />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function StudioHome() {
  const heading = useRef<HTMLHeadingElement>(null);
  const { hash } = useLocation();

  useEffect(() => {
    if (hash === '#styles') document.getElementById('styles')?.scrollIntoView();
    else {
      window.scrollTo(0, 0);
      heading.current?.focus({ preventScroll: true });
    }
  }, [hash]);

  return (
    <>
        <section className="studio-hero" aria-labelledby="studio-title">
          <div className="studio-hero-copy">
            <p className="studio-kicker">Invitation studio</p>
            <h1 ref={heading} id="studio-title" tabIndex={-1}>Good things<br />begin with an<br /><em>invitation.</em></h1>
            <p className="studio-description">
              From wedding weekends to birthday dinners, find an invitation style that feels right for the people and the occasion.
            </p>
            <a className="studio-cta" href="#styles"><LayoutGrid size={17} aria-hidden="true" /> Explore invitation styles</a>
          </div>
          <figure className="studio-hero-figure">
            <img
              src="/invitation-still-life.png"
              alt="A handmade invitation with a wax seal and pressed flowers, laid on burgundy velvet"
              width="1024"
              height="1536"
              fetchPriority="high"
            />
          </figure>
        </section>

        <section className="studio-styles" id="styles" aria-labelledby="styles-title" tabIndex={-1}>
          <div className="studio-styles-heading">
            <h2 id="styles-title">Find your style.</h2>
            <p>Browse invitation designs for your next gathering.</p>
          </div>
          <TemplateCarousel />
        </section>
    </>
  );
}
