# Worked example (illustrative, written 2026-12-14)

`netlify/functions/agent-approve.mts` outline:

```ts
import { getStore } from "@netlify/blobs";
export default async (req: Request) => {
  const user = await requireSuperAdmin(req);           // getUser(jwt) + profiles.role
  if (!user) return json(403, { error: "forbidden" });
  const { id } = await req.json();
  if (typeof id !== "string") return json(400, { error: "bad id" });
  const store = getStore({ name: "agent-proposals", consistency: "strong" });
  const entry = await store.getWithMetadata(id, { type: "json" });
  if (!entry || entry.data.status !== "pending") return json(404, { error: "no pending proposal" });
  if (!validateWelcome(entry.data.content)) return json(422, { error: "invalid content" });
  const gh = await putWelcome(entry.data.content, entry.data.baseSha); // contents PUT
  if (gh.status === 409 || gh.status === 422) return json(409, { error: "file changed; regenerate" });
  const marked = await store.setJSON(id, { ...entry.data, status: "applied" }, { onlyIfMatch: entry.etag });
  return json(200, { commit: gh.commitSha, recorded: marked.modified });
};
export const config = { path: "/.netlify/functions/agent-approve", method: "POST" };
```

Budget: one Blobs read, one GitHub PUT, one Blobs write — far inside the 60 s sync limit.
Note: verify the exact return shape of `setJSON` with onlyIfMatch in @netlify/blobs before relying on `modified`.

## Accuracy check (2026-12-15)

Status: **illustrative** (written, not run). The built `agent-approve` differs: the file is `netlify/functions/agent-approve.ts` calling `handleApprove` in `netlify/server/handlers.ts`; the browser sends `{proposalId, proposedHash, confirm: true}`, not `{id}`; the store is `agent-console-proposals`; statuses are pending/approving/committed/stale/failed; a replay returns 409, and a GitHub 422 maps to `github_rejected`, not to stale.
