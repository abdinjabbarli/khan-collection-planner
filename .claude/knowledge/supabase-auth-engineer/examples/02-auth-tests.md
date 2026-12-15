# Worked example: Auth callback and message tests (executed 2026-12-15)

Status: **executed** on 2026-12-15 by the main Claude Code session in this repository (not by Sami as a separate agent).
Source: https://supabase.com/docs/guides/auth/passwords

```bash
npx vitest run src/auth
```

Result: Tests 11 passed (11)

What it shows: Callback-reason mapping (including `otp_expired` → link_invalid) and email/Google wording are as specified. These tests do not make production email sign-in or recovery work; that remains open.
