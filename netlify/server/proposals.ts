import { getStore } from '@netlify/blobs';

export type ProposalStatus = 'pending' | 'approving' | 'committed' | 'failed' | 'stale';

/** Server-stored proposal. The browser only ever holds its random id; this record is the approval authority. */
export interface Proposal {
  id: string;
  userId: string;
  agentId: string;
  repo: string;
  branch: string;
  path: string;
  originalSha: string;
  originalText: string;
  proposedText: string;
  proposedHash: string;
  createdAt: number;
  expiresAt: number;
  status: ProposalStatus;
  commitSha?: string;
  commitUrl?: string;
}

export interface ProposalStore {
  create(p: Proposal): Promise<boolean>;
  get(id: string): Promise<{ proposal: Proposal; etag: string } | null>;
  /** Compare-and-swap: succeeds only if the record is unchanged since `etag` was read. */
  replaceIf(id: string, etag: string, next: Proposal): Promise<boolean>;
  put(next: Proposal): Promise<void>;
}

export function blobProposalStore(): ProposalStore {
  const store = getStore({ name: 'agent-console-proposals', consistency: 'strong' });
  return {
    async create(p) {
      const r = await store.setJSON(p.id, p, { onlyIfNew: true });
      return r.modified;
    },
    async get(id) {
      const r = await store.getWithMetadata(id, { type: 'json', consistency: 'strong' });
      if (!r || !r.etag) return null;
      return { proposal: r.data as Proposal, etag: r.etag };
    },
    async replaceIf(id, etag, next) {
      const r = await store.setJSON(id, next, { onlyIfMatch: etag });
      return r.modified;
    },
    async put(next) {
      await store.setJSON(next.id, next);
    },
  };
}

/** In-memory store with the same CAS semantics (tests and local dev without Netlify). */
export function memoryProposalStore(): ProposalStore & { dump(): Map<string, Proposal> } {
  const data = new Map<string, { p: Proposal; etag: number }>();
  let n = 0;
  return {
    async create(p) {
      if (data.has(p.id)) return false;
      data.set(p.id, { p: structuredClone(p), etag: ++n });
      return true;
    },
    async get(id) {
      const r = data.get(id);
      return r ? { proposal: structuredClone(r.p), etag: String(r.etag) } : null;
    },
    async replaceIf(id, etag, next) {
      const r = data.get(id);
      if (!r || String(r.etag) !== etag) return false;
      data.set(id, { p: structuredClone(next), etag: ++n });
      return true;
    },
    async put(next) {
      data.set(next.id, { p: structuredClone(next), etag: ++n });
    },
    dump: () => new Map([...data].map(([k, v]) => [k, v.p])),
  };
}
