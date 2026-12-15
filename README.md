# KHAN Collection Planner

A small single-page web app for planning clothing collections and tracking product ideas from first idea to ready. Planner data lives only in the browser. Signing in with Google is optional and adds a small cloud-saved profile (Supabase).

## Features

**Collections**
- Create, rename, select and delete collections.
- Deleting asks for confirmation and also removes the products in that collection.

**Products** (inside a selected collection)
- Fields: name, type, colour, design notes and status (Idea, Design, Sample, Ready).
- Add, edit and delete (delete asks for confirmation).
- Move a product to another collection from the edit form.
- Quick status change directly on each product card.

**All products overview**
- Shows products from every collection.
- Combined filters for collection, type and status.
- Shows a result count and a status summary, with a clear message when no product matches.

**Demo data**
- Optional, clearly labelled sample content (collections and products are marked "Demo").
- "Remove demo data" deletes only the sample content; your own items are kept.
- "Load demo data" can add it again at any time without touching your own items.

**Reset**
- "Reset all data" deletes everything after a confirmation dialog.

### Validation limits

| Field | Limit |
| --- | --- |
| Collection name | 40 characters |
| Product name | 60 characters |
| Colour | 40 characters |
| Design notes | 500 characters |

Product types: T-shirt, Hoodie, Sweatshirt, Jacket, Pants, Shorts, Accessory, Other (defined in `src/domain/types.ts`).

## Data and privacy

- All data is stored in this browser's `localStorage` only.
- It is not synced across devices or browsers.
- It is cleared when you clear site data for this site.
- In private browsing, or when storage is blocked, changes live only in memory and may be lost when the page closes. When storage is blocked the app shows a notice that your changes are NOT saved and may be lost when the page closes. Some private windows still allow `localStorage`, so the notice may not appear there.
- Optional Google sign-in (via Supabase Auth) stores only a profile in the cloud: display name and optional brand name. Collections, products and palettes are never uploaded, synced or made private to the account.
- Palette generation sends the seed colour and palette mode to The Color API.

## Google sign-in and profile

- "Continue with Google" uses Supabase Auth (PKCE OAuth) and requests only `openid email profile`.
- Config is two public Vite variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (see `.env.example`). Without them the app runs as guest-only.
- The `profiles` table and Row Level Security live in `supabase/migrations/20261107000000_create_profiles.sql` (run it in the Supabase SQL Editor).
- Setup steps for Netlify, Supabase and Google: [docs/AUTH_SETUP.md](docs/AUTH_SETUP.md).
- Never add a Google client secret, Supabase secret/service_role key or database password to this repository.

## Accessibility notes

- Everything can be used with the keyboard alone; form fields and filters have visible labels, and errors are linked to their fields.
- Confirmations (delete collection, delete product, reset) use native dialogs. Cancel receives focus first, Esc cancels, and focus returns to the control that opened the dialog.
- When an action removes the control you were using, focus moves to a sensible heading so you do not lose your place.
- Status changes, counts and saved/removed messages are announced through status regions.
- Colour is never the only status cue: every status is also shown as text.

## Tech stack

- React 18 and TypeScript
- Vite for dev server and build
- Vitest and jsdom for tests
- Plain CSS with design tokens
- Netlify for static hosting

## Project structure

```
src/domain/      data types, validation, store, filters, demo data, localStorage persistence, unit tests
src/components/  React components (collections, products, overview, data panel, dialogs, storage notice)
src/styles/      design tokens, base/layout/component CSS, CONVENTIONS.md (shared styling contract)
src/App.tsx      page composition
docs/            DEPLOY.md and TESTING.md
.claude/agents/  specialist agent definitions
netlify.toml     Netlify build and header configuration
```

## Scripts

```bash
npm install         # install dependencies
npm run dev         # start the dev server
npm run build       # type-check and create the production build in dist/
npm run preview     # serve the production build locally
npm test            # run unit tests once (vitest)
npm run typecheck   # TypeScript check only
```

Node 22 is recommended (it is what Netlify uses).

## Testing

`npm test` runs the unit tests in `src/domain/`. They cover collection and product validation, name and limit rules, create/update/delete, moving products, status changes, deleting a collection together with its products, demo data ownership (loading, removing and reloading without touching your own items), reset, filters and status counts, and persistence including storage failure states.

The user interface is not covered by automated tests. Use the manual checklist in [docs/TESTING.md](docs/TESTING.md).

## Deployment

Production: https://timely-sunflower-ea28d3.netlify.app/ (Netlify builds `main`: `npm run build`, publish `dist`, Node 22;
configured in `netlify.toml`).

1. Base site and pull-request workflow: [docs/DEPLOY.md](docs/DEPLOY.md).
2. Final-project services (Supabase migration and `super_admin`, email auth, Anthropic key, GitHub token, the six
   Netlify Functions variables): [docs/FINAL_SETUP.md](docs/FINAL_SETUP.md). Every step there is done by the owner in a
   dashboard; no secret belongs in the repository or in chat.
3. Before merging: `npm run agents:check`, `npm run typecheck`, `npm test`, `npm run build` (the `verify-khan` skill).

Connecting Netlify, running migrations and setting variables are things only the repository owner can do.

## Milestones

- [x] **M0 - App shell**: project setup, design tokens, layout shell, storage notice, demo load/remove, confirmed reset, Netlify configuration
- [x] **M1 - Collections**: create, rename, select and delete collections with validation and persistence
- [x] **M2 - Products**: add, edit, move, change status and delete products
- [x] **M3 - Filters, demo data and empty states**: combined filters, result count, status summary, demo flows
- [x] **M4 - Polish and QA**: documentation, responsive and accessibility pass, final checks

## Built with specialist sub-agents

Historical (milestones M0–M4, before the final project): the project was built with Claude Code. The main agent coordinated five specialist agents defined in [`.claude/agents/`](.claude/agents/). They worked on separate sets of files in parallel, and a read-only QA agent reviewed each milestone in a real browser.

- `data-logic`: owns `src/domain` (store, validation, filters, demo data, persistence) and its unit tests.
- `ui-builder`: owns `src/components` and `src/App.tsx` (screens and behaviour).
- `design-system`: owns `src/styles` (tokens, responsive layout, component styles).
- `qa-accessibility`: read-only reviewer for acceptance criteria, accessibility, responsiveness and build health; reports findings and does not edit source.
- `deploy-docs`: owns `netlify.toml`, this README and `docs/`.

For the final project these five were renamed or extended and the roster grew to 14 named agents (2026-12-14); see
[docs/agent-brains.md](docs/agent-brains.md).

## Known limitations

Planner limits (the final-project limits and open issues are in `docs/VERIFICATION.md`):

- Data lives in a single browser on a single device; signing in does not sync planner data (only the profile is stored in Supabase).
- No sync, export or import.
- `localStorage` has a size limit (typically a few MB); very large amounts of data could fail to save.
- No undo; deletes and reset are permanent after confirmation.
- Demo data is in English only.
- Automated browser checks run in Chromium; the owner's production checks were done in desktop Firefox and on an iPhone.

## Colour Studio

Generate a five-colour palette from a seed colour with [The Color API](https://www.thecolorapi.com/docs)
(`/scheme`, no key or account), save it to a collection, and optionally apply one colour to a product.
Palettes are stored in the browser with the rest of the data and shown without any further request.
Colours are digital suggestions, not verified fabric or print matches. See `docs/COLOUR_STUDIO.md` and
`docs/COLOUR_STUDIO_VERIFICATION.md`; `node scripts/verify-color-api.mjs` checks the live API and CORS.

## Final-project additions (2026-12-14)

- Email/password accounts with password recovery, alongside Google sign-in.
- Installable PWA. After one online visit, the planner and the public pages open offline from a precached build shell (added 2026-12-15, not yet checked on a phone); other pages show an offline page.
- Super-admin Agent Console (`/console`) on Netlify Functions: chat with the project's agents and approve a single,
  schema-checked change to the welcome text, committed to GitHub.
- Pages: `/how-it-works`, `/resources`; privacy notice updated.
- Setup: `docs/FINAL_SETUP.md`. Agents: `docs/agent-brains.md`. Reviews: `docs/architecture-discussions.md`.
  Research index: `docs/research.md`. Evidence: `docs/VERIFICATION.md`.
- Requirement-by-requirement status with evidence and remaining human actions: [`docs/FINAL_REQUIREMENTS_CHECKLIST.md`](docs/FINAL_REQUIREMENTS_CHECKLIST.md). Specialist interviews: `docs/agent-interviews-2026-12-15.md`.

**Open issues (not resolved):** desktop Chrome shows a Safe Browsing "Dangerous site" warning (Search Console: Deceptive
pages; review submission unconfirmed; `docs/SAFE_BROWSING_INCIDENT_2026-12-14.md`), and email/password sign-in and
password recovery fail on production (`docs/VERIFICATION.md` §3). Google sign-in, the planner and the Agent Console were
checked on production by the owner.
