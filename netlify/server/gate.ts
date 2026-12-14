import { createClient } from '@supabase/supabase-js';
import type { ServerConfig } from './config';
import { HttpError } from './http';

export type QuotaKind = 'chat' | 'propose' | 'approve';

/** Server-side identity + role + quota checks, always performed with the caller's own token. */
export interface Gate {
  /** Validates the JWT with Supabase Auth (not just decoding it). null if invalid/expired. */
  userIdFor(token: string): Promise<string | null>;
  isSuperAdmin(token: string): Promise<boolean>;
  /** true = allowed and recorded; false = rate limited. */
  consumeQuota(token: string, kind: QuotaKind): Promise<boolean>;
}

export function supabaseGate(cfg: ServerConfig): Gate | null {
  if (!cfg.supabaseUrl || !cfg.supabasePublishableKey) return null;
  const url = cfg.supabaseUrl;
  const key = cfg.supabasePublishableKey;
  const clientFor = (token: string) =>
    createClient(url, key, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  return {
    async userIdFor(token) {
      const { data, error } = await clientFor(token).auth.getUser(token);
      return error || !data.user ? null : data.user.id;
    },
    async isSuperAdmin(token) {
      const { data, error } = await clientFor(token).rpc('is_super_admin');
      if (error) throw new HttpError(503, 'role_check_unavailable', 'Role check is unavailable. Has the SQL migration been run?');
      return data === true;
    },
    async consumeQuota(token, kind) {
      const { data, error } = await clientFor(token).rpc('consume_agent_quota', { p_kind: kind });
      if (error) {
        if (error.code === '42501') throw new HttpError(403, 'forbidden', 'Super admin only.');
        throw new HttpError(503, 'quota_unavailable', 'Rate limiting is unavailable, so the request was refused.');
      }
      return data === true;
    },
  };
}

export interface Caller {
  userId: string;
  token: string;
}

/** Authenticate, authorise (super_admin) and optionally charge a quota. Runs on every privileged request. */
export async function requireSuperAdmin(gate: Gate | null, token: string, kind?: QuotaKind): Promise<Caller> {
  if (!gate) throw new HttpError(503, 'auth_unavailable', 'Server sign-in checks are not configured.', { missing: ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'] });
  const userId = await gate.userIdFor(token);
  if (!userId) throw new HttpError(401, 'unauthenticated', 'Your session is not valid. Sign in again.');
  if (!(await gate.isSuperAdmin(token))) throw new HttpError(403, 'forbidden', 'Super admin only.');
  if (kind) await chargeQuota(gate, token, kind);
  return { userId, token };
}

/** Server-side rate limit; charged only after the request has been validated. */
export async function chargeQuota(gate: Gate | null, token: string, kind: QuotaKind): Promise<void> {
  if (!gate) throw new HttpError(503, 'auth_unavailable', 'Server sign-in checks are not configured.');
  if (!(await gate.consumeQuota(token, kind)))
    throw new HttpError(429, 'rate_limited', 'Too many requests. Wait a few minutes and try again.');
}
