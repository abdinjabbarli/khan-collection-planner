# Research log — official sources (checked 2026-12-14)

Fetched by Otto (agent-builder run) via Firecrawl scrape on 2026-12-14. Only pages actually
retrieved are listed. Per-agent facts live in `.claude/knowledge/<agent>/docs/notes.md` (moved there on 2026-12-15).

## Index (added 2026-12-15)

| What | Where |
|---|---|
| Official sources per topic (this file) | sections below; each row says what was confirmed and when |
| Per-agent sourced facts (`[fetched]` / `[not re-fetched today]`) | `.claude/knowledge/<agent>/docs/notes.md` |
| Worked examples (illustrative or executed) and executed records | `.claude/knowledge/<agent>/examples/` and `README.md` |
| How the sources shaped the design | `docs/architecture-discussions.md`, `docs/agent-interviews-2026-12-15.md` |
| Safe Browsing / Search Console sources | `docs/SAFE_BROWSING_INCIDENT_2026-12-14.md` |
| Supabase email-link behaviour used in the recovery analysis | `docs/VERIFICATION.md` §3 |

## Anthropic API & Claude Code subagents/skills

| URL | Confirmed | Date |
|---|---|---|
| https://code.claude.com/docs/en/sub-agents | Frontmatter `name` + `description` required; `tools`, `model`, `disallowedTools`, `permissionMode`, `maxTurns`, `skills` optional; `model` = `sonnet`/`opus`/`haiku`/`fable`/full ID (e.g. `claude-opus-5-5`)/`inherit`; project scope `.claude/agents/` | 2026-12-14 |
| https://code.claude.com/docs/en/sub-agents (re-fetched by the main session, not Otto) | `skills` takes a YAML list of skill names; each skill's full content is preloaded into the subagent; skills with `disable-model-invocation: true` cannot be preloaded. Used for the agents' `skills:` lists and the bundle check | 2026-12-15 |
| https://code.claude.com/docs/en/skills | Project skills at `.claude/skills/<name>/SKILL.md`; frontmatter `name`, `description`, `disable-model-invocation`, `user-invocable`, `allowed-tools`, `metadata`; description+when_to_use truncated at 1,536 chars | 2026-12-14 |
| https://platform.claude.com/docs/en/about-claude/models/overview | IDs `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`, `claude-fable-5-2`; 1M context, 128K max output | 2026-12-14 |
| https://platform.claude.com/docs/en/build-with-claude/structured-outputs | `output_config.format` with `type: "json_schema"`; schema limitations; refusal / max_tokens can break schema conformance | 2026-12-14 |

## Netlify Functions / Blobs / env vars / headers

| URL | Confirmed | Date |
|---|---|---|
| https://docs.netlify.com/build/functions/overview/ | `(req: Request, context: Context) => Response`, `config.path`/`method` | 2026-12-14 |
| https://docs.netlify.com/build/functions/configuration/ | Sync 60 s, scheduled 30 s, background 15 min; not configurable | 2026-12-14 |
| https://docs.netlify.com/build/data-and-storage/netlify-blobs/ | Eventual consistency default (<=60 s), opt-in `strong` per store or read; `onlyIfNew`, `onlyIfMatch` (ETag) conditional writes | 2026-12-14 |
| https://docs.netlify.com/build/environment-variables/overview/ | Scopes (Pro/Enterprise), per-context values, "Contains secret values"; netlify.toml vars not available to Functions | 2026-12-14 |
| https://docs.netlify.com/manage/routing/headers/ | Custom headers don't apply to function responses; global across contexts | 2026-12-14 |

## Supabase auth / RLS / SMTP

| URL | Confirmed | Date |
|---|---|---|
| https://supabase.com/docs/guides/auth/auth-smtp | Default SMTP: team-member addresses only; 2 msgs/hour; custom SMTP via Dashboard -> 30/h | 2026-12-14 |
| https://supabase.com/docs/guides/auth/passwords | `resetPasswordForEmail` no enumeration; public reset page; `updateUser` for new password; implicit vs PKCE | 2026-12-14 |
| https://supabase.com/docs/reference/javascript/auth-getuser | `getUser()` validates JWT at Auth server, use for server authz; `PASSWORD_RECOVERY` event (scrape landed on the JS reference page, served URL differed) | 2026-12-14 |
| https://supabase.com/docs/guides/database/postgres/row-level-security | Enable RLS on every exposed table; `service_role` bypasses RLS | 2026-12-14 |

## GitHub fine-grained tokens & contents API

| URL | Confirmed | Date |
|---|---|---|
| https://docs.github.com/en/rest/repos/contents | PUT needs `sha` when updating; 200/201/404/409/422; fine-grained "Contents" write; don't run in parallel with delete | 2026-12-14 |
| https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens | Minimal repository access ("Only select repositories"), minimal permissions, expiration | 2026-12-14 |

## PWA / service workers / web platform

| URL | Confirmed | Date |
|---|---|---|
| https://web.dev/articles/offline-fallback-page | Pre-cache offline.html, navigation preload, network-first navigate, fallback only on network error | 2026-12-14 |
| https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control | `private` for personalized / post-login responses | 2026-12-14 |
| https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest | Manifest link, splash members, media type | 2026-12-14 |
| https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP | CSP vs XSS; `frame-ancestors 'none'` | 2026-12-14 |
| https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage | Per-origin, string values, SecurityError, protocol-specific | 2026-12-14 |
| https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html | 4.5:1 / 3:1, no rounding | 2026-12-14 |
| https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html | Identify + describe input errors in text | 2026-12-14 |
| https://vite.dev/guide/env-and-mode | Only `VITE_` vars exposed; don't put secrets in them | 2026-12-14 |
| https://react.dev/learn/you-might-not-need-an-effect | Derive in render; reset with `key` | 2026-12-14 |
| https://playwright.dev/docs/best-practices | Role locators, web-first assertions, stub third parties, isolation | 2026-12-14 |
| https://vitest.dev/guide/mocking | Restore mocks; `vi.mock` hoisted; `vi.stubEnv`/`unstubEnvs` | 2026-12-14 |
| https://www.thecolorapi.com/docs | `/id`, `/scheme` params, modes, default count 5, 400 error | 2026-12-14 |

## OWASP

| URL | Confirmed | Date |
|---|---|---|
| https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html | Least privilege, deny by default, validate every request, server-side checks | 2026-12-14 |
| https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html | Consistent message, uniform timing, confirm password twice, no auto-login | 2026-12-14 |

## Not verified

- Supabase redirect-URL allow-list page (https://supabase.com/docs/guides/auth/redirect-urls) — not fetched.
- `Storage.setItem` `QuotaExceededError` (MDN) — not fetched.
- Anthropic Messages API reference page itself (only the models overview and structured-outputs pages were read; `max_tokens` usage seen there in examples, not in the API reference).
- Exact return shape of `@netlify/blobs` `setJSON` when `onlyIfMatch` fails (docs list the options; a `modified`-style result field was seen only partially) — confirm in package types before relying on it.
- MDN `NavigationPreloadManager` page — not fetched; navigation preload is confirmed only via the web.dev article.
- Fine-grained PAT permission names beyond "Contents" (e.g. "Metadata" read being auto-included) — not checked.
