# Worked example (illustrative, written 2026-12-14)

Copy for "Forgot password" (KHAN planner):

- Request screen, after submit (always the same, whatever the email):
  "If an account exists for that email, we've sent a reset link. Check your inbox and spam folder."
- /reset-password: two fields "New password" + "Confirm new password".
  Mismatch error, shown in text next to the field and announced:
  "Passwords don't match. Re-type the new password in both fields."
- Success: "Password updated. Please sign in with your new password." -> button "Go to sign in"
  (no silent auto-login, per OWASP guidance; confirm with Sami whether Supabase session from
  the recovery link should be signed out first).

Agent Console approve dialog:
- Title "Publish this welcome message?" — show the exact text to be committed and the file
  `src/content/welcome.json`. Buttons: "Publish" / "Keep editing". On 409:
  "The welcome message changed since this draft. Generate a new draft to continue."
