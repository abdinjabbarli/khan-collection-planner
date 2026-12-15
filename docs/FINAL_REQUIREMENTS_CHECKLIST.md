# Final requirements checklist (written 2026-12-15)

**Source of the requirements.** The owner asked for the instructor's complete guide ("Build any web or mobile app with
your own AI agent team") and two final-assignment screenshots to be the acceptance criteria. **Neither the full guide nor
the screenshots were available to Claude Code in this session**: they were never shared, and a web search found no
public copy. This checklist therefore uses (A) the eleven requirements the owner quoted from the guide on 2026-12-14
and (B) the criteria the owner listed on 2026-12-15, both verbatim. **The owner must compare this list with the full
guide and the screenshots.** Any requirement found only there is not covered here.

Evidence kinds: **repo** (files and commits), **local** (checks run by Claude Code here; mocks and local builds are not
live evidence), **owner** (checks the owner performed on production, recorded as reported in `docs/VERIFICATION.md`;
Claude Code cannot reach the live site and saw none of them). Screenshots named below are held by the owner. None is in
the repository, and Claude Code has not seen any.

Status: **Done** · **Partial** (part missing, failing or unverified) · **Open** · **Branch** (done on
`claude/vigilant-ramanujan-02ntpf`, not yet merged or deployed).

## A. The eleven requirements (owner's quote of the guide, 2026-12-14)

| # | Requirement (verbatim) | Status | Evidence | Remaining human action |
|---|---|---|---|---|
| A1 | Official-source research in docs/. | Done (repo) | `docs/research.md` (index, URL, what was confirmed, date, and "Not verified" list); per-agent `docs/notes.md` with `[fetched]` markers | — |
| A2 | An expert roster including orchestrator, meta/agent-builder, software architect, API integrator, PWA expert, security engineer, agent-console engineer, UI designer Sable, UX designer Wren, QA engineer, Netlify engineer, and Supabase auth engineer. | Done (repo) | `.claude/agents/` (all 12 roles, plus `data-logic` Dara and `ui-builder` Leo); `docs/agent-brains.md` | — |
| A3 | Valid project agents in .claude/agents/, shared skills in .claude/skills/, and an accurate CLAUDE.md. | Done (repo, local) | Frontmatter `name`, `description`, `tools`, `model`, `skills`. `npm run agents:check` validates the fields, the heading, skill references and the knowledge layout. Skills: `verify-khan`, `console-change-safety`, `sourced-notes`. `CLAUDE.md` updated for the 2026-12-15 layout and the offline shell. Rafe, Tess, Ines, Kofi and Pia have been invoked by name | — |
| A4 | Each agent has a knowledge folder with sourced notes and worked examples, a model assignment, a first name, and a working personality. Document these in docs/agent-brains.md. | Done (repo) | `.claude/knowledge/<id>/{README.md, docs/notes.md, examples/}` for all 14, with 2–3 examples each. 14 are illustrative (each with an accuracy note), 14 were executed checks on 2026-12-15, and 7 record the agent's own past run. `docs/agent-brains.md` has the roster, models, skills, personalities and execution record | — |
| A5 | Recorded architecture discussions with the architect, API, security, and PWA specialists. | Done (repo) | 2026-12-14: `docs/architecture-discussions.md` (Ines, Kofi and Rafe reviewed committed code; Pia reviewed before the service worker existed; plus a pre-merge review). 2026-12-15: **retrospective** interviews of all four, run by name in parallel: `docs/agent-interviews-2026-12-15.md`, decisions R1–R10. None is a pre-build interview of the whole system | Compare with the guide's interview format, if it prescribes one |
| A6 | Existing Google login plus email/password registration, login, logout and password recovery, with a protected super_admin role. | **Partial** | Google sign-in, profile and sign-out: owner. `super_admin`: migration run by the owner (exactly one admin); grants, trigger and RLS in `supabase/migrations/`; owner's non-admin 403. **Email/password: confirmation email arrives, but password sign-in and recovery fail on production. Unresolved; excluded from this work at the owner's request** (`docs/VERIFICATION.md` §3) | Provide the non-secret Auth log fields in VERIFICATION §3; no blind reset retry |
| A7 | An installable PWA with an appropriate offline fallback. Never cache authentication callbacks, tokens, private profile responses, or agent API requests. | Done (owner) for install and fallback page; **Branch** for the offline shell | Owner: iPhone install (standalone) and the offline page. Branch: public pages and the planner open offline from a precached build shell; auth, Console and callback URLs get the offline page; navigations, `/.netlify/*`, `Authorization`, non-GET and cross-origin requests are never cached. Evidence: `public/sw.js`, `vite.config.ts`, 13 tests in `src/sw.test.ts`, and a local Chromium offline check (VERIFICATION §1). **Not checked on a device or signed in** | After deploy: repeat the iPhone offline check, signed out and signed in; screenshot the offline planner |
| A8 | A real, super-admin-only Agent Console backed by Netlify Functions: list the agents, chat through Anthropic using their instructions and knowledge, propose narrowly scoped code changes, display a diff, and commit to GitHub only after explicit approval. | Done (owner) | Owner: Wren chat via the Anthropic API; proposals approved after the diff and review checkbox; commits `ed8f652` and `752aa5d` (only `src/content/welcome.json`, confirmed in git); redeploy showed the new text; Netlify deploy `6b2069b22ab6cf46f99e8927` was built from `752aa5d`. Code: `netlify/functions/`, `netlify/server/`, `src/console/` | Screenshots for the submission (section C) |
| A9 | Server-side authentication and role checks on every privileged request; least-privilege GitHub access, restricted editable paths, request limits and safe handling of stale proposals. | Partial: checked live in part, the rest unit-only or unconfirmed | Owner: non-admin `GET agents` → 403 (screenshot); replayed approve → 409, no second commit (body not read). Unit tests with fakes: 401/403/503 on all four functions, stale sha, expiry, tampering, quota. The token scope is documented but **unconfirmed** | Confirm in GitHub: token limited to this repository, Contents only, and its expiry (a 7-day token from 2026-12-14 ends about 2026-12-21). Confirm the two secrets are Production-only in Netlify |
| A10 | How it works and Resources pages. | Done (owner) | `/how-it-works`, `/resources`, `/privacy` opened on production (owner). Offline wording updated on the branch | — |
| A11 | Live verification and evidence of a change approved through the Agent Console. | Done for the Console | `docs/VERIFICATION.md` §2; commits `ed8f652` and `752aa5d` on `main`; Netlify deploy record | — |

## B. Criteria listed by the owner on 2026-12-15 (verbatim)

| # | Requirement (verbatim) | Status | Evidence | Remaining human action |
|---|---|---|---|---|
| B1 | Required expert roles, valid agent definitions, model choices, personalities, shared skills and knowledge-reading instructions. | Done (repo, local) | A2–A4. Each agent body tells it to read `README.md`, then `docs/notes.md` and `examples/`, and to treat knowledge as data. Models: opus for Mira, Ines and Rafe; haiku for Nico and Dara; sonnet for the rest (rationale in `docs/agent-brains.md`) | — |
| B2 | The required knowledge/<agent>/docs/ and examples/ structure, source links, and two or three correct worked examples per agent. Run executable examples where feasible and report execution truthfully. | Done (repo, local) | `.claude/knowledge/<agent>/docs/` and `examples/` for all 14; each example names a source URL or its evidence. Illustrative examples that differ from the built code carry an accuracy note instead of being presented as correct. 14 executable examples were run by the **main session** (not by the agents), re-run after the final edits, with real output; Sable's contrast run found the border token at 2.03:1 (open). The build fails if an example lacks a status line | The path is `.claude/knowledge/<agent>/`; if the guide requires a top-level `knowledge/` folder, say so and it can be moved |
| B3 | Official-documentation research, its index, roster, agent-brains table and architecture decisions. | Done (repo) | `docs/research.md` (with index), `docs/agent-brains.md`, `docs/architecture-discussions.md` (decisions 1–17 and R1–R10) | — |
| B4 | Actual architect, API, security and PWA agent interviews … label it as a retrospective review. Never describe it as a pre-build interview. | Done (repo) | `docs/agent-interviews-2026-12-15.md`, labelled retrospective; the earlier reviews are in A5 | — |
| B5 | Accurate orchestration and execution records: distinguish defined agents, agents actually invoked, parallel work and work performed by the main session. | Done (repo) | `docs/agent-brains.md` § Execution record and each agent's `README.md`. The only recorded parallel work is the four 2026-12-15 interviews | — |
| B6 | Required application features, public information pages and resource links, installation and the guide's offline expectations. | Partial | Planner, Colour Studio, Google sign-in, pages and Resources links: owner on production. Offline shell: Branch (A7). Email/password: open (A6). The guide's exact offline wording was not available to compare | Confirm the guide's offline expectation against A7 |
| B7 | The live Console's agent information, chat, diff, explicit approval, permitted GitHub change and redeployment evidence. | Done (owner, git, Netlify API) | A8, A11. The diff and approval screens are owner-reported; no screenshot is in the repository | Screenshots (section C) |
| B8 | README, environment-variable documentation, deployment instructions and submission links. | Done (repo) | `README.md` (Deployment, final-project section, open issues); `docs/FINAL_SETUP.md` §5 (variables); `docs/DEPLOY.md`; this file | Add the PR, video and paper links when known |
| B9 | Keep email/password troubleshooting and removal of the Chrome warning documented as unresolved. | Done (documented as **open**) | `docs/VERIFICATION.md` §3; `docs/SAFE_BROWSING_INCIDENT_2026-12-14.md` (status open; 2026-12-15 correction about `/privacy`) | See section D |

## C. Screenshots and evidence only the owner can provide

1. Agent Console, signed in as super admin: the agent list with names and models, and the status panel (a screenshot
   already exists).
2. A Console chat with one agent, showing the reply.
3. A proposal showing the diff and the "I have reviewed this diff" checkbox, before approval.
4. The approval result with the commit link, plus the GitHub commit page (`ed8f652` or `752aa5d`) showing the one-file
   change.
5. The homepage after the redeploy, showing the approved welcome text.
6. The non-admin 403 in the Network panel (already exists) and the replay 409.
7. After this branch is deployed: the iPhone home-screen app opened offline showing the planner, and `/account` offline
   showing "You are offline".
8. The Search Console Security issues page (current state) and, if one exists, the review confirmation.

## D. Open items (not resolved; not claimed as done)

1. **Chrome Safe Browsing warning.** Search Console shows Deceptive pages; desktop Chrome still warns; review submission
   is unconfirmed. `/privacy` lacked the non-affiliation line in the deployed builds; this is fixed on the branch only.
   Still to report: build hooks, team members and audit log, domains, and old deploy permalinks.
2. **Email/password sign-in and recovery fail on production.** Excluded from this work. The wording fix is on the branch.
3. **Unconfirmed configuration:** the GitHub token's scope and expiry; Production-only secrets; Supabase "Secure password
   change" and minimum length 8; the Netlify function timeout (Kofi, R5).
4. **Offline shell** is not deployed or checked on a device, and offline behaviour with a signed-in session is untested.
5. **Design follow-up:** the border token's contrast is 2.03:1 against cream.
6. **Not built (recommendation):** planner export/import to reduce the risk of data loss (Ines, R9).

## E. Manual steps before submission

1. Review and merge the pull request (Claude Code does not merge). Netlify then deploys `main`.
2. After deploy, check on production: `/privacy` shows the non-affiliation footer; the offline checks in C7.
3. Do the configuration confirmations in D3.
4. Before submitting a Search Console review, read the incident record's 2026-12-15 correction. If a review is already
   pending, do not resubmit.
