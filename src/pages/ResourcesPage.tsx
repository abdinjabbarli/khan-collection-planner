import { PageShell } from './PageShell';

const GROUPS: { title: string; links: [string, string][] }[] = [
  {
    title: 'Platform',
    links: [
      ['Netlify Functions', 'https://docs.netlify.com/build/functions/overview/'],
      ['Netlify Blobs', 'https://docs.netlify.com/build/data-and-storage/netlify-blobs/'],
      ['Netlify environment variables', 'https://docs.netlify.com/build/environment-variables/overview/'],
    ],
  },
  {
    title: 'Sign-in and data',
    links: [
      ['Supabase password-based auth', 'https://supabase.com/docs/guides/auth/passwords'],
      ['Supabase Row Level Security', 'https://supabase.com/docs/guides/database/postgres/row-level-security'],
      ['Supabase custom SMTP', 'https://supabase.com/docs/guides/auth/auth-smtp'],
    ],
  },
  {
    title: 'Agents and APIs',
    links: [
      ['Claude models overview', 'https://platform.claude.com/docs/en/about-claude/models/overview'],
      ['Claude structured outputs', 'https://platform.claude.com/docs/en/build-with-claude/structured-outputs'],
      ['Claude Code subagents', 'https://code.claude.com/docs/en/sub-agents'],
      ['Claude Code skills', 'https://code.claude.com/docs/en/skills'],
      ['GitHub repository contents API', 'https://docs.github.com/en/rest/repos/contents'],
      ['The Color API', 'https://www.thecolorapi.com/docs'],
    ],
  },
  {
    title: 'Web app and security',
    links: [
      ['Offline fallback page (web.dev)', 'https://web.dev/articles/offline-fallback-page'],
      ['Web app manifest (MDN)', 'https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest'],
      ['OWASP Authorization Cheat Sheet', 'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html'],
      ['WCAG 2.2 quick reference', 'https://www.w3.org/WAI/WCAG22/quickref/'],
    ],
  },
];

export function ResourcesPage() {
  return (
    <PageShell title="Resources">
      <p>Official documentation used to build and check this project. Links open the publisher's site.</p>
      {GROUPS.map((g) => (
        <section key={g.title} className="stack" aria-label={g.title}>
          <h2>{g.title}</h2>
          <ul>
            {g.links.map(([label, href]) => (
              <li key={href}>
                <a href={href} rel="noopener noreferrer">{label}</a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p>
        Project documentation lives in the repository: <code>docs/research.md</code> (sources checked), <code>docs/agent-brains.md</code> (the agent
        roster), <code>docs/architecture-discussions.md</code> and <code>docs/FINAL_SETUP.md</code>.
      </p>
    </PageShell>
  );
}
