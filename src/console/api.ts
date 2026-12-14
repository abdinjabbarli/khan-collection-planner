/** Agent Console HTTP client. The access token is sent only as a Bearer header to same-origin functions. */
export interface ConsoleAgent {
  id: string;
  firstName: string;
  role: string;
  description: string;
  model: string;
  apiModel: string | null;
}

export interface ConsoleStatus {
  auth: boolean;
  anthropic: boolean;
  github: boolean;
  store: boolean;
  missing: string[];
}

export interface AgentsResponse {
  agents: ConsoleAgent[];
  status: ConsoleStatus;
  editablePath: string;
  limits: { headline: number; message: number; instructionChars: number; chatMessageChars: number };
}

export interface DiffLine {
  op: ' ' | '-' | '+';
  text: string;
}

export interface ProposalResponse {
  proposalId: string;
  agentId: string;
  repo: string;
  branch: string;
  path: string;
  originalSha: string;
  proposedHash: string;
  expiresAt: string;
  diff: DiffLine[];
}

export interface CommitResponse {
  status: 'committed';
  commitSha: string;
  commitUrl: string;
  path: string;
  branch: string;
}

export class ConsoleError extends Error {
  constructor(public status: number, public code: string, message: string, public missing: string[] = []) {
    super(message);
  }
}

type TokenSource = () => Promise<string | null>;

async function call<T>(getToken: TokenSource, name: string, body?: unknown): Promise<T> {
  const token = await getToken();
  if (!token) throw new ConsoleError(401, 'unauthenticated', 'Sign in first.');
  let res: Response;
  try {
    res = await fetch(`/.netlify/functions/${name}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      credentials: 'omit',
    });
  } catch {
    throw new ConsoleError(0, 'network', 'Could not reach the server. Check your connection.');
  }
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    if (res.status === 404) throw new ConsoleError(404, 'no_functions', 'The Agent Console functions are not deployed on this site.');
  }
  if (!res.ok) {
    const missing = Array.isArray(data.missing) ? data.missing.filter((m): m is string => typeof m === 'string') : [];
    throw new ConsoleError(res.status, String(data.error ?? 'error'), String(data.message ?? `Request failed (${res.status}).`), missing);
  }
  return data as T;
}

export const consoleApi = (getToken: TokenSource) => ({
  agents: () => call<AgentsResponse>(getToken, 'agents'),
  chat: (agentId: string, messages: { role: 'user' | 'assistant'; content: string }[]) =>
    call<{ reply: string; model: string }>(getToken, 'agent-chat', { agentId, messages }),
  propose: (agentId: string, instruction: string) => call<ProposalResponse>(getToken, 'agent-propose', { agentId, instruction }),
  approve: (proposalId: string, proposedHash: string) =>
    call<CommitResponse>(getToken, 'agent-approve', { proposalId, proposedHash, confirm: true }),
});
