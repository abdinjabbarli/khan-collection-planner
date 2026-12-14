import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { readSupabaseConfig } from './config';
import { reasonFromUrl } from './callback';
import type { CallbackFlow, FailureReason } from './callback';

/**
 * What the page looked like when it loaded, captured BEFORE supabase-js starts and rewrites the URL.
 * Contains only booleans and an allow-listed reason, never the code itself.
 */
function captureCallbackContext(): {
  urlReason: FailureReason | null;
  hadCode: boolean;
  hadVerifier: boolean;
  recoveryLanding: boolean;
  flow: CallbackFlow;
} {
  if (typeof window === 'undefined') return { urlReason: null, hadCode: false, hadVerifier: false, recoveryLanding: false, flow: 'google' };
  let hadVerifier = false;
  let recoveryVerifier = false;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key?.includes('-code-verifier')) {
        hadVerifier = true;
        // supabase-js stores "<verifier>/recovery" when the flow was started by resetPasswordForEmail.
        if (/\/recovery"?$/.test(window.localStorage.getItem(key) ?? '')) recoveryVerifier = true;
      }
    }
  } catch {
    /* storage blocked */
  }
  const hadCode = new URLSearchParams(window.location.search).has('code');
  const onResetPage = window.location.pathname.replace(/\/+$/, '') === '/reset-password';
  return {
    urlReason: reasonFromUrl(window.location),
    hadCode,
    hadVerifier,
    recoveryLanding: hadCode && recoveryVerifier && onResetPage,
    // Wording only: an emailed recovery link must not be described as Google sign-in.
    flow: onResetPage || recoveryVerifier ? 'email' : 'google',
  };
}

export const callbackContext = captureCallbackContext();

const config = readSupabaseConfig(import.meta.env);

/** Host that receives sign-in credentials (our Supabase project), shown next to the auth forms. */
export const authHost: string | null = config ? new URL(config.url).host : null;

/**
 * The one and only Supabase client (module singleton). null when VITE_SUPABASE_URL /
 * VITE_SUPABASE_PUBLISHABLE_KEY are not set: the app then runs as guest-only.
 * detectSessionInUrl makes supabase-js exchange the PKCE ?code= once during initialization.
 */
export const supabase: SupabaseClient | null = config
  ? createClient(config.url, config.publishableKey, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
