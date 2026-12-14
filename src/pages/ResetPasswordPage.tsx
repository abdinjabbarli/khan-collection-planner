import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { PASSWORD_MIN, useAuth } from '../auth/AuthContext';
import type { EmailResult } from '../auth/AuthContext';
import { ROUTES } from '../routes';
import { PageShell } from './PageShell';
import { CredentialNotice } from './CredentialNotice';

/** Landing page for Supabase recovery links (redirectTo /reset-password); also lets a signed-in user change their password. */
export function ResetPasswordPage() {
  const auth = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<EmailResult | null>(null);
  const resultRef = useRef<HTMLParagraphElement>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setResult({ ok: false, message: 'The two passwords do not match.' });
      return;
    }
    setBusy(true);
    const r = await auth.updatePassword(password);
    setBusy(false);
    setResult(r);
    setPassword('');
    setConfirm('');
    requestAnimationFrame(() => resultRef.current?.focus());
  };

  if (auth.status === 'loading') return <PageShell title="Set a new KHAN Collection Planner password"><p role="status">Checking your reset link…</p></PageShell>;
  if (auth.status !== 'signedIn') {
    return (
      <PageShell title="Set a new KHAN Collection Planner password">
        <p>
          This reset link is missing, expired or was opened in a different browser. Request a new one from the{' '}
          <a href={ROUTES.account}>account page</a> and open it in this same browser.
        </p>
        {auth.error && <p role="alert" className="field__error">{auth.error}</p>}
      </PageShell>
    );
  }

  if (!auth.recovery) return <ChangeViaEmail />;

  return (
    <PageShell title="Set a new KHAN Collection Planner password">
      <p>Your reset link was accepted. Choose a new password for {auth.user?.email}.</p>
      <form className="card stack" onSubmit={submit}>
        <div className="field">
          <label className="field__label" htmlFor="new-password">New KHAN Collection Planner password</label>
          <input id="new-password" className="field__control" type="password" autoComplete="new-password" required minLength={PASSWORD_MIN}
            maxLength={72} aria-describedby="new-password-hint" value={password} onChange={(e) => setPassword(e.target.value)} />
          <p id="new-password-hint" className="field__hint">At least {PASSWORD_MIN} characters. Do not reuse your Google or email password.</p>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="confirm-password">Confirm new password</label>
          <input id="confirm-password" className="field__control" type="password" autoComplete="new-password" required
            maxLength={72} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        <CredentialNotice />
        <div>
          <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
        </div>
        {result && (
          <p ref={resultRef} tabIndex={-1} role={result.ok ? 'status' : 'alert'} className={result.ok ? undefined : 'field__error'}>
            {result.message} {result.ok && <a href={ROUTES.home}>Go to the planner</a>}
          </p>
        )}
      </form>
    </PageShell>
  );
}

/** Signed in without a fresh recovery link: send a reset email instead of changing the password directly. */
function ChangeViaEmail() {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<EmailResult | null>(null);
  const email = auth.user?.email ?? '';
  const send = async () => {
    setBusy(true);
    setResult(await auth.requestPasswordReset(email));
    setBusy(false);
  };
  return (
    <PageShell title="Change your password">
      <p>
        For your security, passwords are changed through a link sent to your email{email ? ` (${email})` : ''}. Open the link in this
        browser to choose a new password.
      </p>
      <div>
        <button type="button" className="btn btn--primary" onClick={send} disabled={busy || !email}>
          {busy ? 'Sending…' : 'Email me a reset link'}
        </button>
      </div>
      {result && <p role={result.ok ? 'status' : 'alert'} className={result.ok ? undefined : 'field__error'}>{result.message}</p>}
    </PageShell>
  );
}
