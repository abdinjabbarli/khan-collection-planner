---
name: console-change-safety
description: Checklist for any change to the Agent Console (netlify/server, netlify/functions, src/console, src/content/welcomeSchema.ts, the SQL role/quota functions). Use before committing such a change.
---
# Agent Console change safety

Confirm each item with a test in `netlify/server/handlers.test.ts` or a written reason:

- [ ] Every handler calls `requireSuperAdmin` before doing work; quota is charged with `chargeQuota` after validation.
- [ ] Missing configuration returns 503 `unavailable` (names listed only to a verified admin); nothing is simulated.
- [ ] The editable path is still only `WELCOME_CONTENT_PATH`; `validateWelcome` still rejects extra keys, over-length,
      markup, links, domains, control and invisible characters.
- [ ] Approval reads content, path, repo, branch and sha from the stored proposal only; browser input is id + hash + confirm.
- [ ] Expired (410), replayed/concurrent (409 `already_used`), stale sha (409 `stale`), other user (404), revoked role (403).
- [ ] Model output is validated server-side; prompt data is escaped (`escapeTags`); no secrets in prompts or logs.
- [ ] Responses send `Cache-Control: no-store`; the service worker still bypasses `/.netlify/*` and Authorization requests.
- [ ] Bounds in `netlify/server/limits.ts` still fit Netlify's 60 s synchronous function limit.
