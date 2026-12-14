import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { ROUTES } from '../routes';

export function SiteFooter() {
  return (
    <footer className="app-footer container">
      <p>
        KHAN Collection Planner is a student final project for planning collections for KHAN, a streetwear brand
        concept. It is not affiliated with Khan Academy or any other organisation named Khan. Planner data stays in this
        browser; sign-in is optional.{' '}
        <a href={ROUTES.howItWorks}>How it works</a> · <a href={ROUTES.resources}>Resources</a> ·{' '}
        <a href={ROUTES.privacy}>Privacy</a>
      </p>
    </footer>
  );
}

/** Simple page frame for the secondary pages (same header style as the Privacy page). */
export function PageShell({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    const previous = document.title;
    document.title = title.includes('KHAN Collection Planner') ? title : `${title} | KHAN Collection Planner`;
    return () => {
      document.title = previous;
    };
  }, [title]);
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header className="app-header">
        <div className="container">
          <p className="app-header__wordmark">KHAN Collection Planner</p>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="container stack">
        <p>
          <a href={ROUTES.home}>&larr; Back to the planner</a>
        </p>
        <h1>{title}</h1>
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
