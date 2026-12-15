Sources checked 2026-12-14 by Otto (agent-builder run).

# Wren (ux-designer) — notes

- WCAG 3.3.1: if an input error is automatically detected, identify the item in error and describe the error in text. [fetched] https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html
- Forgot password: return a consistent message for existing and non-existing accounts; responses in uniform time. [fetched] https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html
- After reset, ask for the new password twice and send the user through normal login (don't auto-login). [fetched] https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html
- Supabase `resetPasswordForEmail()` doesn't reveal whether an account exists and sends no email when none does. [fetched] https://supabase.com/docs/guides/auth/passwords
- Contrast minimum 4.5:1 for text applies to error and helper text too. [fetched] https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- Offline page should offer a manual reload and auto-reload when back online. [fetched] https://web.dev/articles/offline-fallback-page
