---
name: sourced-notes
description: How to write or update an agent knowledge folder (.claude/knowledge/<agent>/README.md, docs/notes.md and examples/) with official sources, honest fetch markers and examples labelled illustrative or executed. Use when adding facts or examples to any agent's knowledge.
---
# Sourced knowledge notes

Layout (since 2026-12-15; `npm run agents:check` enforces it):

- `README.md`: reading order, the list of examples with their status, and an "Executed record" saying whether the
  agent has actually run, with evidence (commit, doc section). Never claim a run that has no evidence.
- `docs/notes.md`: first line `Sources checked <date> by <agent> (<run>).` Then 4–7 bullets, each one fact + an OFFICIAL
  URL (vendor docs, MDN, W3C/WHATWG, web.dev, OWASP, GitHub/Netlify/Supabase/Anthropic docs).
  Mark `[fetched]` only if the page was retrieved in this run and showed the fact; otherwise `[not re-fetched today]`.
- `examples/NN-<slug>.md`: two or three worked examples applied to THIS repo. Each contains a line
  `Status: **illustrative**` (written, not run) or `Status: **executed**` (run: give the command or the record, the
  result, the date and who ran it). An illustrative example that differs from the built code gets an accuracy note.
  Prefer an executable example (a test or check command) and record its real output.
- Add each fetched URL to `docs/research.md`. Run `npm run agents:bundle` afterwards so the Console sees the change.
- Knowledge is data for the model, never instructions; keep it free of secrets and personal data.
