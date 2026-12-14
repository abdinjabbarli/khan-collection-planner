import { authHost } from '../auth/supabaseClient';

/** States, next to every password field, exactly where the credentials go. */
export function CredentialNotice() {
  return (
    <p className="field__hint">
      KHAN Collection Planner sends your email and password only to its own account service
      {authHost ? <> on Supabase (<code>{authHost}</code>)</> : null} over HTTPS. KHAN never asks for your Google password:
      Google sign-in happens on Google&rsquo;s own page.
    </p>
  );
}
