# Worked example (illustrative, written 2026-12-14)

Agent Console proposal card:

```tsx
function ProposalPanel({ proposalId }: { proposalId: string }) {
  return <ProposalCard key={proposalId} proposalId={proposalId} />; // resets local edit state per proposal
}

function ProposalCard({ proposalId }: { proposalId: string }) {
  const { data, error } = useProposal(proposalId);
  const charCount = data?.content.message.length ?? 0;  // derived in render, not stored
  return (
    <section aria-labelledby="proposal-title">
      <h2 id="proposal-title">Proposed welcome message</h2>
      <pre>{data?.content.message}</pre>
      <p>{charCount} characters</p>
      {error && <p role="alert">{error.message}</p>}
      <button type="button" onClick={() => approve(proposalId)}>Publish</button>
    </section>
  );
}
```

`approve` posts only `{ id }`. The button has a visible accessible name so Tess's
`getByRole("button", { name: "Publish" })` works. No `VITE_` secret is read here.

## Accuracy check (2026-12-15)

Status: **illustrative** (written, not run). The built Console (`src/console/ConsolePage.tsx`) shows a server-computed diff, requires a "I have reviewed this diff" checkbox, and sends `{proposalId, proposedHash, confirm: true}` from an "Approve and commit" button.
