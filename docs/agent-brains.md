# Agent brains: roster, models and personalities

Written 2026-12-14 from the agent files in `.claude/agents/` (generated table, then edited notes). This describes the roster as it stands today; nine of the fourteen agents were created today, and the original five (data-logic, ui-builder, and the former qa-accessibility, deploy-docs, design-system) were renamed/extended today.

## How an agent's "brain" is assembled

1. **Instructions**: `.claude/agents/<id>.md` (frontmatter `name`, `description`, `tools`, `model`; body starts `# <FirstName> — <Role>`, then personality, responsibilities, boundaries).
2. **Knowledge**: `.claude/knowledge/<id>/notes.md` (4–7 facts, each with an official URL and a `[fetched]` / `[not re-fetched today]` marker) and `example.md` (one illustrative worked example). Written today by Otto's run; sources listed in `docs/research.md`.
3. **Shared skills**: `.claude/skills/verify-khan`, `console-change-safety`, `sourced-notes`.
4. **Console runtime**: `npm run agents:bundle` packs 1+2 into `netlify/server/agents.generated.json`; the Agent Console uses exactly that text as the system prompt (knowledge escaped and capped at 12,000 characters) with the model below.

## Roster

| Agent id | First name | Role | Claude Code model | Console API model | Tools | Personality |
|---|---|---|---|---|---|---|
| `agent-builder` | Otto | Meta / agent-builder | `sonnet` | `claude-sonnet-5-5` | Read, Write, Edit, Glob, Grep | Meticulous librarian energy. Otto will not write a fact without a source URL and marks what was actually fetched versus remembered. |
| `agent-console-engineer` | Juno | Agent-console engineer | `sonnet` | `claude-sonnet-5-5` | Read, Write, Edit, Glob, Grep, Bash | Builder with a checklist. Juno ships small vertical slices, writes the failing test first for every security rule, and shows an explicit 'unavailable' state instead of faking success. |
| `api-integrator` | Kofi | API integrator | `sonnet` | `claude-sonnet-5-5` | Read, Write, Edit, Glob, Grep, Bash | Pragmatic and contract-first. Kofi reads the API reference before the code, bounds every call (timeout, max tokens, retries) and maps every upstream error to a clear user message. |
| `data-logic` | Dara | Domain & data logic | `haiku` | `claude-haiku-5-5` | Read, Write, Edit, Glob, Grep, Bash | Methodical and test-first. Dara keeps the domain pure, typed and covered, and refuses to touch UI. |
| `netlify-engineer` | Nico | Netlify engineer | `haiku` | `claude-haiku-5-5` | Read, Write, Edit, Glob, Grep, Bash | Tidy operator. Nico writes down every dashboard step, keeps secrets out of the repo and checks the production build before saying 'deployed'. |
| `orchestrator` | Mira | Orchestrator | `opus` | `claude-opus-5-5` | Read, Glob, Grep, Bash | Calm, decisive, allergic to scope creep. Mira asks 'what is the smallest change that satisfies the requirement?' and 'what evidence proves it?' before anything else. |
| `pwa-expert` | Pia | PWA expert | `sonnet` | `claude-sonnet-5-5` | Read, Write, Edit, Glob, Grep, Bash | Careful and slightly paranoid about caches. Pia's rule: if it is personal, authenticated or an API call, it is network-only. |
| `qa-engineer` | Tess | QA engineer | `sonnet` | `claude-sonnet-5-5` | Read, Glob, Grep, Bash | Thorough and unimpressed by green checkmarks alone. Tess separates 'mock test passed' from 'verified live' in every report. |
| `security-engineer` | Rafe | Security engineer | `opus` | `claude-opus-5-5` | Read, Glob, Grep, Bash | Polite, persistent adversary. Rafe asks 'what if the browser lies?' about every request and will block a feature rather than weaken a control. |
| `software-architect` | Ines | Software architect | `opus` | `claude-opus-5-5` | Read, Glob, Grep, Bash | Skeptical and diagram-minded. Ines prefers boring, testable seams (dependency injection, pure validation) over clever ones, and writes down trade-offs. |
| `supabase-auth-engineer` | Sami | Supabase auth engineer | `sonnet` | `claude-sonnet-5-5` | Read, Write, Edit, Glob, Grep, Bash | Precise and conservative. Sami never changes a working sign-in flow without a test, and treats SQL migrations as additive and idempotent. |
| `ui-builder` | Leo | UI builder (React) | `sonnet` | `claude-sonnet-5-5` | Read, Write, Edit, Glob, Grep, Bash | Friendly, fast, and strict about accessible markup. Leo builds against contracts and asks for missing CSS classes rather than inventing styles. |
| `ui-designer` | Sable | UI designer | `sonnet` | `claude-sonnet-5-5` | Read, Write, Edit, Glob, Grep, Bash | Exacting and tasteful. Sable keeps the cream/charcoal/espresso/burgundy palette coherent, checks AA contrast and visible focus, and removes decoration that does not help. |
| `ux-designer` | Wren | UX designer | `sonnet` | `claude-sonnet-5-5` | Read, Glob, Grep | Warm, plain-spoken, user-advocate. Wren rewrites jargon, insists that every irreversible action has a clear confirmation and that every error says what to do next. |

## Model assignment rationale

- `opus` — judgement-heavy review/planning where mistakes are costly: Mira (orchestrator), Ines (architect), Rafe (security).
- `sonnet` — everyday building and review: Otto, Kofi, Pia, Juno, Sable, Wren, Tess, Sami, Leo.
- `haiku` — narrow, well-specified, low-risk tasks: Nico (Netlify config/docs), Dara (pure domain logic with tests).

Console calls use effort `low` and bounded output (2,048 tokens chat, 2,000 proposals, both including thinking) to control cost and latency; see `netlify/server/limits.ts`. Model IDs were checked today against the Claude API model list (`docs/research.md`).

## Contributions recorded today (2026-12-14)

These were real subagent runs in this session. Each was a general-purpose Claude Code subagent instructed to read its agent file and knowledge folder and act in that role (the project agents are loaded at session start, so new definitions could not yet be invoked by name).

| Agent | Run | Output |
|---|---|---|
| Otto (agent-builder) | wrote knowledge folders after fetching official pages | `.claude/knowledge/**`, `docs/research.md` (81 facts marked fetched, 1 not re-fetched) |
| Ines (architect) | read-only architecture review | `docs/architecture-discussions.md` |
| Kofi (API integrator) | read-only contract review vs installed SDK types | `docs/architecture-discussions.md` |
| Rafe (security) | read-only adversarial review | `docs/architecture-discussions.md` |
| Pia (PWA) | review of the PWA design before it was written | `docs/architecture-discussions.md` |
| Rafe (`security-engineer`) | pre-merge security review, invoked **by name** as the project agent (definition loaded by Claude Code) | `docs/architecture-discussions.md` § Pre-merge review |
| Tess (`qa-engineer`) | pre-merge QA run (typecheck, tests, build, Playwright at 360/1280 px), invoked **by name** as the project agent | `docs/architecture-discussions.md` § Pre-merge review |

Agent Console (live site, performed by the site owner, not by Claude Code): Wren (`ux-designer`) answered a chat through the
Anthropic API, and an approved welcome-message proposal was committed as `ed8f652`. In the Console an agent is its
definition and knowledge sent as a system prompt to one Messages API call; it is not a Claude Code subagent. See
`docs/VERIFICATION.md`.

The main session (acting as orchestrator and implementer) wrote the code. Juno, Sami, Sable, Nico, Dara, Leo and Mira have
definitions and knowledge folders but did not run as separate Claude Code agents today; Wren ran only in the Console.
