# Worked example (illustrative, written 2026-12-14)

Acceptance checks for the Agent Console (Playwright, all external calls stubbed):

```ts
test("non-admin cannot approve", async ({ page }) => {
  await page.route("**/.netlify/functions/agent-approve", r => r.fulfill({ status: 403, body: '{"error":"forbidden"}' }));
  // ...sign in as normal user fixture, open console
  await expect(page.getByRole("heading", { name: "Agent Console" })).toHaveCount(0);
});

test("stale file shows regenerate message", async ({ page }) => {
  await page.route("**/.netlify/functions/agent-approve", r => r.fulfill({ status: 409, body: '{"error":"file changed; regenerate"}' }));
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText(/changed since this draft/)).toBeVisible();
});
```

Unit (Vitest): `validateWelcome` rejects extra keys / wrong types; colour contrast helper returns
2.49 vs 8.43 for #0047AB (black/white). Function-level test (Vitest) mocks `@netlify/blobs` with
`vi.mock` and asserts approve sends `{ id }` only and uses the stored `sha`.
Manual check, not automatable here: password-reset email arrives — only for team-member addresses
unless custom SMTP is configured.

## Accuracy check (2026-12-15)

Status: **illustrative** (written, not run). The Playwright route-stub tests shown here are not in the repository. Console behaviour is covered by Vitest handler tests with fakes (`netlify/server/handlers.test.ts`), and the approve button is named "Approve and commit", not "Publish". Contrast numbers are checked in Sable's executed example.
