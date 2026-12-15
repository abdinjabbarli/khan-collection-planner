import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { callbackContext, supabase } from './supabaseClient';
import { messageForReason, reasonFromInit, stripCallbackParams } from './callback';
import type { FailureReason } from './callback';
import { fetchProfile, saveProfile, toAuthUser } from './profile';
import type { AuthUser, Profile } from './profile';

export type AuthStatus = 'unconfigured' | 'loading' | 'signedOut' | 'signedIn';
export type ProfileStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  /** Sign-in / sign-out / session error, in plain language. */
  error: string | null;
  busy: 'signingIn' | 'signingOut' | null;
  /** True after the user opened a password-recovery link (Supabase PASSWORD_RECOVERY event). */
  recovery: boolean;
  /** UI hint only. Every privileged server request re-checks the role server-side. */
  isSuperAdmin: boolean;
  profile: Profile | null;
  profileStatus: ProfileStatus;
  profileError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<EmailResult>;
  signUpWithEmail: (email: string, password: string) => Promise<EmailResult>;
  requestPasswordReset: (email: string) => Promise<EmailResult>;
  updatePassword: (password: string) => Promise<EmailResult>;
  /** Current access token for Authorization: Bearer on Agent Console requests (never stored elsewhere). */
  getAccessToken: () => Promise<string | null>;
  reloadProfile: () => void;
  updateProfile: (profile: Profile) => Promise<void>;
  dismissError: () => void;
}

export type EmailResult = { ok: true; message: string } | { ok: false; message: string };

export const PASSWORD_MIN = 8;

/** Maps Supabase auth errors to plain, non-enumerating messages (no raw upstream text). */
export function emailErrorMessage(err: { code?: string; status?: number; name?: string } | null | undefined): string {
  const code = err?.code ?? '';
  if (code === 'invalid_credentials') return 'That email and password do not match an account.';
  if (code === 'email_not_confirmed') return 'Please confirm your email first, using the link we sent you.';
  if (code === 'weak_password') return `Choose a stronger password (at least ${PASSWORD_MIN} characters).`;
  if (code === 'same_password') return 'Choose a password different from your current one.';
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || err?.status === 429)
    return 'Too many attempts or emails right now. Please wait a while and try again.';
  if (code === 'email_address_not_authorized') return 'Email delivery is restricted on this deployment. Use Google sign-in, or ask the owner.';
  if (code === 'signup_disabled' || code === 'email_provider_disabled') return 'Email sign-up is not enabled on this deployment.';
  if (err?.name === 'AuthRetryableFetchError' || err?.status === 0) return 'We could not reach the sign-in service. Check your connection.';
  return 'That did not work. Please check the details and try again.';
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export function AuthProvider({ children, client = supabase }: { children: ReactNode; client?: SupabaseClient | null }) {
  const [status, setStatus] = useState<AuthStatus>(client ? 'loading' : 'unconfigured');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState<string | null>(callbackContext.urlReason ? messageForReason(callbackContext.urlReason, callbackContext.flow) : null);
  const [busy, setBusy] = useState<AuthContextValue['busy']>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileStatus, setProfileStatus] = useState<ProfileStatus>('idle');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileTick, setProfileTick] = useState(0);
  // Recovery = the user arrived from a password-reset link in this page load (event or URL + stored verifier).
  const [recovery, setRecovery] = useState(callbackContext.recoveryLanding);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const userId = user?.id ?? null;
  const userRef = useRef<AuthUser | null>(null);
  const recoveryRef = useRef(false);
  userRef.current = user;
  recoveryRef.current = recovery;

  // Restore the session on load / after the OAuth redirect, then follow auth changes.
  useEffect(() => {
    if (!client) return;
    let active = true;
    const apply = (session: { user: Parameters<typeof toAuthUser>[0] } | null) => {
      if (!active) return;
      if (session) {
        setUser(toAuthUser(session.user));
        setStatus('signedIn');
        setError(null); // a working session is never reported as a sign-in failure
      } else {
        setUser(null);
        setStatus('signedOut');
      }
    };
    (async () => {
      // supabase-js exchanges the ?code= itself (detectSessionInUrl). initialize() returns its cached result,
      // so repeated calls (StrictMode, remounts) never trigger a second exchange.
      let initError: { name?: string; status?: number } | null = null;
      try {
        initError = (await client.auth.initialize()).error;
      } catch {
        initError = { name: 'AuthRetryableFetchError' };
      }
      let session = null;
      try {
        session = (await client.auth.getSession()).data.session;
      } catch {
        initError = initError ?? { name: 'AuthRetryableFetchError' };
      }
      stripCallbackParams(); // only now that the exchange has settled
      if (!active) return;
      if (!session) {
        const reason: FailureReason | null =
          callbackContext.urlReason ?? reasonFromInit(initError, callbackContext);
        if (reason) {
          setError(messageForReason(reason, callbackContext.flow));
          console.warn(`[auth] sign-in did not complete (reason: ${reason})`);
        }
      }
      apply(session);
    })();
    const { data } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return; // handled by the initialization above
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'SIGNED_OUT') setRecovery(false);
      apply(session);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [client]);

  // Load the profile row for the signed-in user.
  useEffect(() => {
    if (!client || !userId) {
      setProfile(null);
      setProfileStatus('idle');
      setProfileError(null);
      return;
    }
    let active = true;
    setProfileStatus('loading');
    setProfileError(null);
    (async () => {
      try {
        let p = await fetchProfile(client, userId);
        if (!p) p = await saveProfile(client, userId, { displayName: userRef.current?.name ?? '', brandName: '' });
        if (!active) return;
        setProfile(p);
        setProfileStatus('ready');
      } catch {
        if (!active) return;
        setProfileStatus('error');
        setProfileError('We could not load your profile. Your planner data in this browser is not affected.');
      }
    })();
    return () => {
      active = false;
    };
  }, [client, userId, profileTick]);

  // UI-only role hint (the server re-checks on every Agent Console request).
  useEffect(() => {
    if (!client || !userId) {
      setIsSuperAdmin(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        const { data, error: err } = await client.rpc('is_super_admin');
        if (active) setIsSuperAdmin(!err && data === true);
      } catch {
        if (active) setIsSuperAdmin(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [client, userId]);

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<EmailResult> => {
      if (!client) return { ok: false, message: 'Sign-in is not available on this deployment.' };
      setError(null);
      const { error: err } = await client.auth.signInWithPassword({ email: email.trim(), password });
      return err ? { ok: false, message: emailErrorMessage(err) } : { ok: true, message: 'You are signed in.' };
    },
    [client],
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string): Promise<EmailResult> => {
      if (!client) return { ok: false, message: 'Sign-up is not available on this deployment.' };
      if (password.length < PASSWORD_MIN) return { ok: false, message: `Use at least ${PASSWORD_MIN} characters for your password.` };
      const { data, error: err } = await client.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: `${window.location.origin}/` },
      });
      if (err) return { ok: false, message: emailErrorMessage(err) };
      return data.session
        ? { ok: true, message: 'Your account is ready and you are signed in.' }
        : { ok: true, message: 'Check your inbox for a confirmation link, then sign in. If you already have an account, sign in or reset your password instead.' };
    },
    [client],
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<EmailResult> => {
      if (!client) return { ok: false, message: 'Password recovery is not available on this deployment.' };
      const { error: err } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
      if (err && (err.status === 429 || err.code === 'over_email_send_rate_limit' || err.name === 'AuthRetryableFetchError'))
        return { ok: false, message: emailErrorMessage(err) };
      // Same answer whether or not the account exists (no account enumeration).
      return { ok: true, message: 'If an account exists for that email, a reset link is on its way. Open it in this same browser.' };
    },
    [client],
  );

  const updatePassword = useCallback(
    async (password: string): Promise<EmailResult> => {
      if (!client) return { ok: false, message: 'Not available on this deployment.' };
      // Security review 2026-12-14: only a fresh recovery link may set a password here, so a hijacked
      // session cannot silently add or change a password. Signed-in users change it via a reset email.
      if (!recoveryRef.current) return { ok: false, message: 'For your security, use the reset link we email you to change your password.' };
      if (password.length < PASSWORD_MIN) return { ok: false, message: `Use at least ${PASSWORD_MIN} characters for your password.` };
      const { error: err } = await client.auth.updateUser({ password });
      if (err) return { ok: false, message: emailErrorMessage(err) };
      setRecovery(false);
      return { ok: true, message: 'Your password has been updated.' };
    },
    [client],
  );

  const getAccessToken = useCallback(async () => {
    if (!client) return null;
    const { data } = await client.auth.getSession(); // refreshes an expiring token when needed
    return data.session?.access_token ?? null;
  }, [client]);

  const signInWithGoogle = useCallback(async () => {
    if (!client) return;
    setError(null);
    setBusy('signingIn');
    try {
      const { error: err } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`,
          scopes: 'openid email profile', // basic identity only
        },
      });
      if (err) throw err;
      // On success the browser is redirected to Google; keep the "busy" state until it leaves.
    } catch {
      setBusy(null);
      setError('We could not start Google sign-in. Please try again.');
    }
  }, [client]);

  const signOut = useCallback(async () => {
    if (!client) return;
    setError(null);
    setBusy('signingOut');
    try {
      const { error: err } = await client.auth.signOut({ scope: 'local' });
      if (err) throw err;
    } catch {
      setError('We could not sign you out cleanly. Please try again.');
    } finally {
      setBusy(null);
    }
  }, [client]);

  const updateProfile = useCallback(
    async (next: Profile) => {
      if (!client || !userRef.current) throw new Error('Not signed in');
      const saved = await saveProfile(client, userRef.current.id, next);
      setProfile(saved);
      setProfileStatus('ready');
    },
    [client],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      error,
      busy,
      recovery,
      isSuperAdmin,
      profile,
      profileStatus,
      profileError,
      signInWithGoogle,
      signOut,
      signInWithPassword,
      signUpWithEmail,
      requestPasswordReset,
      updatePassword,
      getAccessToken,
      reloadProfile: () => setProfileTick((n) => n + 1),
      updateProfile,
      dismissError: () => setError(null),
    }),
    [status, user, error, busy, recovery, isSuperAdmin, profile, profileStatus, profileError, signInWithGoogle, signOut,
      signInWithPassword, signUpWithEmail, requestPasswordReset, updatePassword, getAccessToken, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
