import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { PASSWORD_MIN, useAuth } from '../auth/AuthContext';
import type { EmailResult } from '../auth/AuthContext';
import { ROUTES } from '../routes';
import { PageShell } from './PageShell';
import { CredentialNotice } from './CredentialNotice';

type Mode = 'signIn' | 'signUp' | 'forgot';
const TITLES: Record<Mode, string> = {
  signIn: 'Sign in to KHAN Collection Planner',
  signUp: 'Create a KHAN Collection Planner account',
  forgot: 'Reset your KHAN Collection Planner password',
};

export function AccountPage() {
  const auth = useAuth();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<EmailResult | null>(null);
  const resultRef = useRef<HTMLParagraphElement>(null);

  const switchMode = (m: Mode) => {
    setMode(m);
    setResult(null);
    setPassword('');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    const r =
      mode === 'signIn'
        ? await auth.signInWithPassword(email, password)
        : mode === 'signUp'
          ? await auth.signUpWithEmail(email, password)
          : await auth.requestPasswordReset(email);
    setBusy(false);
    setResult(r);
    setPassword('');
    requestAnimationFrame(() => resultRef.current?.focus());
  };

  if (auth.status === 'unconfigured') {
    return (
      <PageShell title="Account">
        <p>Sign-in is not available on this deployment. The planner works without an account.</p>
      </PageShell>
    );
  }

  if (auth.status === 'signedIn' && auth.user) {
    return (
      <PageShell title="Account">
        <p>You are signed in as {auth.user.email || auth.user.name}.</p>
        <div className="collection-detail__actions">
          <a className="btn btn--primary" href={ROUTES.home}>Go to the planner</a>
          {auth.isSuperAdmin && <a className="btn" href={ROUTES.console}>Agent Console</a>}
          <a className="btn" href={ROUTES.resetPassword}>Change password</a>
          <button type="button" className="btn btn--ghost" onClick={auth.signOut} disabled={auth.busy === 'signingOut'}>
            {auth.busy === 'signingOut' ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell title={TITLES[mode]}>
      <p>
        Accounts are optional. They add a cloud-saved profile; your planner data still stays in this browser.
      </p>
      <p>
        This form is for a KHAN Collection Planner account with its own password. It is <strong>not</strong> a Google
        sign-in: never enter your Google password here. To use your Google account instead,{' '}
        <button type="button" className="link-button" onClick={auth.signInWithGoogle}>continue with Google</button>, which
        opens Google&rsquo;s own sign-in page.
      </p>
      <nav aria-label="Account options" className="collection-detail__actions">
        <button type="button" className="btn" aria-pressed={mode === 'signIn'} onClick={() => switchMode('signIn')}>Sign in</button>
        <button type="button" className="btn" aria-pressed={mode === 'signUp'} onClick={() => switchMode('signUp')}>Create account</button>
        <button type="button" className="btn" aria-pressed={mode === 'forgot'} onClick={() => switchMode('forgot')}>Forgot password</button>
      </nav>
      <form className="card stack" onSubmit={submit} noValidate={false}>
        <div className="field">
          <label className="field__label" htmlFor="account-email">Email</label>
          <input id="account-email" className="field__control" type="email" autoComplete="email" required maxLength={254}
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        {mode !== 'forgot' && (
          <div className="field">
            <label className="field__label" htmlFor="account-password">KHAN Collection Planner password</label>
            <input id="account-password" className="field__control" type="password" required minLength={mode === 'signUp' ? PASSWORD_MIN : 1}
              maxLength={72} autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'} aria-describedby={mode === 'signUp' ? 'account-password-hint' : undefined}
              value={password} onChange={(e) => setPassword(e.target.value)} />
            {mode === 'signUp' && <p id="account-password-hint" className="field__hint">At least {PASSWORD_MIN} characters. Choose a new password; do not reuse your Google or email password.</p>}
          </div>
        )}
        <CredentialNotice />
        <div>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signIn' ? 'Sign in' : mode === 'signUp' ? 'Create account' : 'Send reset link'}
          </button>
        </div>
        {result && (
          <p ref={resultRef} tabIndex={-1} role={result.ok ? 'status' : 'alert'} className={result.ok ? undefined : 'field__error'}>
            {result.message}
          </p>
        )}
      </form>
    </PageShell>
  );
}
