Sources checked 2026-12-14 by Otto (agent-builder run).

# Juno (agent-console-engineer) — notes

- Modern Netlify function shape: `export default async (req: Request, context: Context) => Response` with `export const config = { path, method }`. [fetched] https://docs.netlify.com/build/functions/overview/
- Synchronous execution limit is 60 seconds and not configurable; background functions get 15 minutes. [fetched] https://docs.netlify.com/build/functions/configuration/
- Blobs: `getStore({ name, consistency: "strong" })` for read-after-write; `setJSON(key, value, { onlyIfNew | onlyIfMatch })` for conditional writes; `getWithMetadata` returns an `etag`. [fetched] https://docs.netlify.com/build/data-and-storage/netlify-blobs/
- Structured outputs may still not match the schema on `refusal` or `max_tokens` stop reasons. [fetched] https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- GitHub contents PUT needs `sha` to update and can return 409/422; don't run it in parallel with deletes. [fetched] https://docs.github.com/en/rest/repos/contents
- Server-side auth: use `supabase.auth.getUser(jwt)` (validates JWT at the Auth server). [fetched] https://supabase.com/docs/reference/javascript/auth-getuser
