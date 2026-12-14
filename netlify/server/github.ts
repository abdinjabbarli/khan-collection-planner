import { HttpError } from './http';

export interface RepoFile {
  sha: string;
  text: string;
}

export interface Repo {
  getFile(path: string): Promise<RepoFile>;
  /** Updates the file only if its blob sha is still `sha` (GitHub enforces this). */
  putFile(args: { path: string; text: string; sha: string; message: string }): Promise<{ commitSha: string; commitUrl: string }>;
}

const b64encode = (s: string) => Buffer.from(s, 'utf8').toString('base64');
const b64decode = (s: string) => Buffer.from(s.replace(/\n/g, ''), 'base64').toString('utf8');

const isRateLimited = (res: Response) =>
  (res.status === 403 || res.status === 429) && (res.headers.get('x-ratelimit-remaining') === '0' || res.headers.has('retry-after'));

async function readJson(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    throw new HttpError(502, 'github_unreachable', 'GitHub response could not be read.');
  }
}

export function githubRepo(opts: { token: string; repo: string; branch: string; timeoutMs: number; fetchImpl?: typeof fetch }): Repo {
  const f = opts.fetchImpl ?? fetch;
  const base = `https://api.github.com/repos/${opts.repo}/contents/`;
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${opts.token}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'khan-agent-console',
  };
  const call = async (url: string, init: RequestInit) => {
    try {
      return await f(url, { ...init, headers: { ...headers, ...(init.headers ?? {}) }, signal: AbortSignal.timeout(opts.timeoutMs) });
    } catch {
      throw new HttpError(502, 'github_unreachable', 'GitHub could not be reached.');
    }
  };
  const encPath = (p: string) => p.split('/').map(encodeURIComponent).join('/');
  return {
    async getFile(path) {
      const res = await call(`${base}${encPath(path)}?ref=${encodeURIComponent(opts.branch)}`, { method: 'GET' });
      if (isRateLimited(res)) throw new HttpError(429, 'github_rate_limited', 'GitHub rate limit reached. Try again later.');
      if (res.status === 401 || res.status === 403) throw new HttpError(502, 'github_denied', 'GitHub refused the token (check AGENT_GITHUB_TOKEN permissions).');
      if (!res.ok) throw new HttpError(502, 'github_error', `GitHub returned ${res.status} reading the file.`);
      const body = (await readJson(res)) as { sha?: unknown; content?: unknown; encoding?: unknown; type?: unknown };
      if (body.type !== 'file' || typeof body.sha !== 'string' || typeof body.content !== 'string' || body.encoding !== 'base64')
        throw new HttpError(502, 'github_error', 'Unexpected GitHub response.');
      return { sha: body.sha, text: b64decode(body.content) };
    },
    async putFile({ path, text, sha, message }) {
      const res = await call(`${base}${encPath(path)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, content: b64encode(text), sha, branch: opts.branch }),
      });
      if (res.status === 409) throw new HttpError(409, 'stale', 'The file changed on GitHub after this proposal was made. Create a new proposal.');
      if (res.status === 422) throw new HttpError(502, 'github_rejected', 'GitHub rejected the commit (422). Check GITHUB_BRANCH and the token.');
      if (isRateLimited(res)) throw new HttpError(429, 'github_rate_limited', 'GitHub rate limit reached. Try again later.');
      if (res.status === 401 || res.status === 403) throw new HttpError(502, 'github_denied', 'GitHub refused the commit (token permissions or branch protection).');
      if (!res.ok) throw new HttpError(502, 'github_error', `GitHub returned ${res.status} on commit.`);
      const body = (await readJson(res)) as { commit?: { sha?: unknown; html_url?: unknown } };
      const commitSha = typeof body.commit?.sha === 'string' ? body.commit.sha : '';
      const rawUrl = typeof body.commit?.html_url === 'string' ? body.commit.html_url : '';
      const commitUrl = rawUrl.startsWith('https://github.com/') ? rawUrl : '';
      if (!commitSha) throw new HttpError(502, 'github_error', 'Commit response was incomplete.');
      return { commitSha, commitUrl };
    },
  };
}
