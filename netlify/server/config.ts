export interface ServerConfig {
  anthropicKey: string | null;
  githubToken: string | null;
  githubRepo: string | null;
  githubBranch: string | null;
  supabaseUrl: string | null;
  supabasePublishableKey: string | null;
}

type Env = Record<string, string | undefined>;
const clean = (v: string | undefined) => (typeof v === 'string' && v.trim() ? v.trim() : null);

export function readConfig(env: Env): ServerConfig {
  const repo = clean(env.GITHUB_REPO);
  const branch = clean(env.GITHUB_BRANCH);
  const url = clean(env.SUPABASE_URL);
  return {
    anthropicKey: clean(env.ANTHROPIC_API_KEY),
    githubToken: clean(env.AGENT_GITHUB_TOKEN),
    githubRepo: repo && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo) ? repo : null,
    githubBranch: branch && /^[A-Za-z0-9._\/-]{1,100}$/.test(branch) && !branch.includes('..') ? branch : null,
    supabaseUrl: url && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ? url : null,
    supabasePublishableKey: clean(env.SUPABASE_PUBLISHABLE_KEY),
  };
}

/** Which integrations are usable. Reports variable NAMES only, never values. */
export function configStatus(c: ServerConfig) {
  const missing: string[] = [];
  if (!c.supabaseUrl) missing.push('SUPABASE_URL');
  if (!c.supabasePublishableKey) missing.push('SUPABASE_PUBLISHABLE_KEY');
  if (!c.anthropicKey) missing.push('ANTHROPIC_API_KEY');
  if (!c.githubToken) missing.push('AGENT_GITHUB_TOKEN');
  if (!c.githubRepo) missing.push('GITHUB_REPO');
  if (!c.githubBranch) missing.push('GITHUB_BRANCH');
  return {
    auth: Boolean(c.supabaseUrl && c.supabasePublishableKey),
    anthropic: Boolean(c.anthropicKey),
    github: Boolean(c.githubToken && c.githubRepo && c.githubBranch),
    missing,
  };
}
