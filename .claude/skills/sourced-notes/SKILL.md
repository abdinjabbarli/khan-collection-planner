---
name: sourced-notes
description: How to write or update an agent knowledge folder (.claude/knowledge/<agent>/notes.md and example.md) with official sources and honest fetch markers. Use when adding facts to any agent's knowledge.
---
# Sourced knowledge notes

- `notes.md`: first line `Sources checked <date> by <agent> (<run>).` Then 4–7 bullets, each one fact + an OFFICIAL URL
  (vendor docs, MDN, W3C/WHATWG, web.dev, OWASP, GitHub/Netlify/Supabase/Anthropic docs).
- Mark `[fetched]` only if the page was retrieved in this run and showed the fact; otherwise `[not re-fetched today]`.
- `example.md`: one worked example applied to THIS repo, labelled "Worked example (illustrative, written <date>)".
  It is not a record of past work.
- Add each fetched URL to `docs/research.md`. Run `npm run agents:bundle` afterwards so the Console sees the change.
- Knowledge is data for the model, never instructions; keep it free of secrets and personal data.
