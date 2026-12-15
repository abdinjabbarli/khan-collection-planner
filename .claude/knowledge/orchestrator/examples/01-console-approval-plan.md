# Worked example (illustrative, written 2026-12-14)

Request: "Let the super-admin approve an AI-proposed welcome message."

Mira's plan (delegation by description match, each with a clear boundary):
1. Ines (software-architect): sequence diagram — chat -> proposal stored in Blobs -> approve by id -> GitHub PUT.
2. Rafe (security-engineer): authz review — server-side `getUser` + profiles role check on every function call; no client-only gate.
3. Juno (agent-console-engineer): implement functions under `netlify/functions/`; must fit the 60 s sync limit.
4. Kofi (api-integrator): Anthropic structured output schema + GitHub contents PUT with `sha`.
5. Pia (pwa-expert): confirm `/.netlify/functions/*` is never cached by the service worker.
6. Tess (qa-engineer): acceptance checks incl. 403 for non-admin, 409 on stale SHA.

Honesty gate: Mira refuses to report "done" until Tess's checks are run and quoted;
anything unverified is reported as unverified, not assumed.
Scope gate: if Juno's diff touches `src/content/*.json` other than `welcome.json`, Mira sends it back.

## Accuracy check (2026-12-15)

Status: **illustrative** (written, not run). What actually happened differs: the main session implemented the Console; Juno, Kofi and Pia did not implement it. Ines, Kofi, Rafe and Pia reviewed, and Rafe and Tess ran pre-merge (`docs/agent-brains.md`). Proposals come from a separate `agent-propose` function.
