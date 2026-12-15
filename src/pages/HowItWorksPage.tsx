import { ROUTES } from '../routes';
import { PageShell } from './PageShell';

export function HowItWorksPage() {
  return (
    <PageShell title="How it works">
      <section className="stack" aria-labelledby="hiw-planner">
        <h2 id="hiw-planner">The planner</h2>
        <p>
          Collections, products and saved palettes are stored in this browser (localStorage). They are never uploaded. Clearing site data or
          switching browsers starts fresh; use export/import in the Data panel to move them.
        </p>
        <p>The Colour Studio asks The Color API for a five-colour scheme from your seed colour. Only the colour value is sent.</p>
      </section>
      <section className="stack" aria-labelledby="hiw-accounts">
        <h2 id="hiw-accounts">Accounts</h2>
        <p>
          Signing in is optional, with Google or with an email and password (Supabase Auth). An account stores only a small profile: display name
          and brand name. Password reset sends a one-time link that must be opened in the same browser. Database rules let each person read and
          change only their own profile; nobody can give themselves extra permissions from the website.
        </p>
      </section>
      <section className="stack" aria-labelledby="hiw-offline">
        <h2 id="hiw-offline">Install and offline</h2>
        <p>
          The app can be installed from the browser menu. A service worker keeps the app's public files and an offline page. It never stores
          sign-in responses, profiles or Agent Console requests. Offline, the planner, How it works, Resources and Privacy still open after
          one online visit, with your planner data from this browser. Signing in, the Colour Studio and the Agent Console need a connection;
          the account, password and Console pages show the offline page instead.
        </p>
      </section>
      <section className="stack" aria-labelledby="hiw-agents">
        <h2 id="hiw-agents">Agents and the Agent Console</h2>
        <p>
          The project is built with a team of named Claude Code agents (orchestrator, architect, security, PWA, auth, UI/UX, QA and more), each
          with its own instructions, model and sourced knowledge notes in the repository.
        </p>
        <ol>
          <li>The super admin opens the <a href={ROUTES.console}>Agent Console</a>. Every request carries their sign-in token; the server checks the token, the super-admin role and a rate limit each time.</li>
          <li>Chat goes to Anthropic's API from a Netlify Function, using the chosen agent's instructions and knowledge. Keys never reach the browser.</li>
          <li>An agent can only propose a new welcome headline and message. The server validates it against a strict schema, stores the proposal, and shows a diff.</li>
          <li>Approval sends only the proposal's id. The server re-checks role, expiry, owner and that the file has not changed, then commits that one file to GitHub. Netlify then redeploys the site.</li>
        </ol>
      </section>
    </PageShell>
  );
}
