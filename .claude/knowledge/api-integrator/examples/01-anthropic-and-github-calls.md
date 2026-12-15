# Worked example (illustrative, written 2026-12-14)

Anthropic call inside the agent-chat function (server-side only):

```ts
const body = {
  model: "claude-sonnet-5-5",
  max_tokens: 2048,
  messages,
  output_config: { format: { type: "json_schema", schema: welcomeSchema } },
};
// after response:
if (res.stop_reason === "refusal" || res.stop_reason === "max_tokens") return reject();
const parsed = JSON.parse(text); if (!validateWelcome(parsed)) return reject(); // own validator
```

GitHub write on approval:

```ts
PUT /repos/{owner}/{repo}/contents/src/content/welcome.json
{ message, content: base64(json), sha: proposal.baseSha, branch,
  committer: { name: "KHAN Agent Console", email: "<bot address>" } }
// 409 or 422 => stale sha / validation: surface "regenerate proposal", never retry blindly.
```

Colour Studio: `fetch("https://www.thecolorapi.com/scheme?hex=0047AB&mode=analogic&count=5")`;
on 400 or network error show a local fallback palette — never block the UI.

## Accuracy check (2026-12-15)

Status: **illustrative** (written, not run). Built code differs: proposals use `agent-propose`, not `agent-chat`; only GitHub 409 means stale (422 → `github_rejected`); and Colour Studio never substitutes a local fallback palette on failure (`src/domain/colorApi.ts`), it shows an error with Retry. Kofi noted this himself in his 2026-12-15 interview.
