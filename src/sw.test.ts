// @vitest-environment node
/**
 * Unit tests for public/sw.js, run in a sandbox with fake caches and fetch (no browser, no network).
 * These are mock tests: they check the worker's decisions, not real Cache Storage or a real device.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const ORIGIN = 'https://khan.example';
const source = readFileSync(join(__dirname, '..', 'public', 'sw.js'), 'utf8');

class FakeCache {
  store = new Map<string, Response>();
  key(r: Request | string) {
    return new URL(typeof r === 'string' ? r : r.url, ORIGIN).href;
  }
  async match(r: Request | string) {
    const hit = this.store.get(this.key(r));
    return hit ? hit.clone() : undefined;
  }
  async put(r: Request | string, res: Response) {
    this.store.set(this.key(r), res);
  }
  async addAll(list: string[]) {
    for (const p of list) this.store.set(this.key(p), new Response(`precached ${p}`, { status: 200 }));
  }
  async keys() {
    return [...this.store.keys()].map((k) => new Request(k));
  }
  async delete(r: Request | string) {
    return this.store.delete(this.key(r));
  }
}

function response(body: string, init: ResponseInit & { type?: string; redirected?: boolean } = {}) {
  const res = new Response(body, { status: 200, ...init });
  Object.defineProperty(res, 'type', { value: init.type ?? 'basic' });
  Object.defineProperty(res, 'redirected', { value: init.redirected ?? false });
  return res;
}

function load(opts: { stamped?: boolean; online?: boolean; fetchImpl?: (r: Request) => Response } = {}) {
  const caches = new Map<string, FakeCache>();
  const fetched: string[] = [];
  const listeners: Record<string, (e: unknown) => void> = {};
  const cacheStorage = {
    async open(name: string) {
      if (!caches.has(name)) caches.set(name, new FakeCache());
      return caches.get(name)!;
    },
    async keys() {
      return [...caches.keys()];
    },
    async delete(name: string) {
      return caches.delete(name);
    },
    async match(r: Request, o?: { cacheName?: string }) {
      const names = o?.cacheName ? [o.cacheName] : [...caches.keys()];
      for (const n of names) {
        const hit = await caches.get(n)?.match(r);
        if (hit) return hit;
      }
      return undefined;
    },
  };
  const fetchFn = async (input: Request | string) => {
    const req = typeof input === 'string' ? new Request(new URL(input, ORIGIN)) : input;
    fetched.push(req.url);
    if (opts.online === false) throw new TypeError('Failed to fetch');
    return opts.fetchImpl
      ? opts.fetchImpl(req)
      : response(`network ${new URL(req.url).pathname}`, { headers: { 'content-security-policy': "default-src 'self'" } });
  };
  let code = source;
  if (opts.stamped) {
    code = code
      .replace("const BUILD_ID = 'dev';", "const BUILD_ID = 'abc123';")
      .replace('const SHELL_ASSETS = [];', "const SHELL_ASSETS = ['/assets/index-1.js', '/assets/index-1.css'];");
  }
  const self = {
    location: new URL(ORIGIN),
    registration: {},
    clients: { claim: async () => undefined },
    skipWaiting: async () => undefined,
    addEventListener: (type: string, fn: (e: unknown) => void) => {
      listeners[type] = fn;
    },
  };
  // Inside a worker, relative URLs resolve against the worker's origin; Node's Request needs that made explicit.
  class WorkerRequest extends Request {
    constructor(input: string | Request, init?: RequestInit) {
      super(typeof input === 'string' ? new URL(input, ORIGIN) : input, init);
    }
  }
  const sandbox = { self, caches: cacheStorage, fetch: fetchFn, Request: WorkerRequest, Response, URL, Error, TypeError, console };
  runInNewContext(`${code}\nself.__shellAllowed = shellAllowed;`, sandbox);
  const setOnline = (v: boolean) => {
    opts.online = v;
  };
  async function install() {
    let p: Promise<unknown> = Promise.resolve();
    listeners.install({ waitUntil: (x: Promise<unknown>) => (p = x) });
    await p;
  }
  async function activate() {
    let p: Promise<unknown> = Promise.resolve();
    listeners.activate({ waitUntil: (x: Promise<unknown>) => (p = x) });
    await p;
  }
  async function dispatch(path: string, init: RequestInit & { mode?: RequestMode } = {}) {
    const { mode, ...rest } = init;
    const request = new Request(new URL(path, ORIGIN), rest);
    if (mode) Object.defineProperty(request, 'mode', { value: mode }); // 'navigate' cannot be set via the constructor
    let result: Promise<Response> | undefined;
    listeners.fetch({ request, preloadResponse: Promise.resolve(undefined), respondWith: (r: Promise<Response>) => (result = r) });
    return result ? await result : undefined;
  }
  const shellAllowed = (self as unknown as { __shellAllowed: (u: URL) => boolean }).__shellAllowed;
  return { caches, fetched, install, activate, dispatch, shellAllowed, setOnline };
}

describe('service worker: shell allow-list', () => {
  const { shellAllowed } = load();
  it('allows only public planner paths without a query', () => {
    for (const p of ['/', '/how-it-works', '/resources/', '/privacy']) expect(shellAllowed(new URL(p, ORIGIN))).toBe(true);
  });
  it('refuses auth, console, unknown paths and any query string (auth callbacks)', () => {
    for (const p of ['/account', '/reset-password', '/console', '/unknown', '/?code=abc', '/?error=access_denied', '/reset-password?code=x'])
      expect(shellAllowed(new URL(p, ORIGIN))).toBe(false);
    expect(shellAllowed(new URL('https://other.example/'))).toBe(false);
  });
});

describe('service worker: install', () => {
  it('unstamped (dev) worker precaches only the fallback page and icons', async () => {
    const sw = load();
    await sw.install();
    const keys = [...sw.caches.get('khan-shell-dev')!.store.keys()].map((k) => new URL(k).pathname);
    expect(keys.sort()).toEqual(['/icons/icon-192.png', '/icons/icon-512.png', '/offline.html']);
  });

  it('stamped worker precaches the shell and the build assets in a per-build cache', async () => {
    const sw = load({ stamped: true });
    await sw.install();
    const keys = [...sw.caches.get('khan-shell-abc123')!.store.keys()].map((k) => new URL(k).pathname);
    expect(keys).toEqual(expect.arrayContaining(['/', '/assets/index-1.js', '/assets/index-1.css', '/offline.html']));
  });

  it('fails install (old worker stays) if a shell file is redirected or not cacheable', async () => {
    const sw = load({ stamped: true, fetchImpl: () => response('x', { redirected: true }) });
    await expect(sw.install()).rejects.toThrow(/shell precache failed/);
    const sw2 = load({ stamped: true, fetchImpl: () => response('x', { headers: { 'cache-control': 'no-store' } }) });
    await expect(sw2.install()).rejects.toThrow(/shell precache failed/);
  });

  it('activate deletes caches from other builds', async () => {
    const sw = load({ stamped: true });
    sw.caches.set('khan-shell-old', new FakeCache());
    await sw.install();
    await sw.activate();
    expect([...sw.caches.keys()].sort()).toEqual(['khan-assets', 'khan-shell-abc123']);
  });
});

describe('service worker: navigations', () => {
  it('online: returns the network response and never caches it, even with ?code=', async () => {
    const sw = load({ stamped: true });
    await sw.install();
    const before = JSON.stringify([...sw.caches.entries()].map(([n, c]) => [n, [...c.store.keys()]]));
    const res = await sw.dispatch('/?code=secret-code', { mode: 'navigate' });
    expect(await res!.text()).toBe('network /');
    const after = JSON.stringify([...sw.caches.entries()].map(([n, c]) => [n, [...c.store.keys()]]));
    expect(after).toBe(before);
    expect(after).not.toContain('secret-code');
  });

  it('offline: public paths get the cached shell with its original headers (CSP kept)', async () => {
    const sw = load({ stamped: true });
    await sw.install();
    sw.setOnline(false);
    for (const p of ['/', '/how-it-works', '/resources', '/privacy']) {
      const res = await sw.dispatch(p, { mode: 'navigate' });
      expect(await res!.text()).toBe('network /');
      expect(res!.headers.get('content-security-policy')).toBe("default-src 'self'");
    }
  });

  it('offline: auth, console, callbacks and unknown paths get /offline.html', async () => {
    const sw = load({ stamped: true });
    await sw.install();
    sw.setOnline(false);
    for (const p of ['/account', '/reset-password', '/console', '/?code=x', '/reset-password?code=x', '/nope']) {
      const res = await sw.dispatch(p, { mode: 'navigate' });
      expect(await res!.text()).toBe('precached /offline.html');
    }
  });

  it('offline before a stamped install: everything gets /offline.html', async () => {
    const sw = load();
    await sw.install();
    sw.setOnline(false);
    const res = await sw.dispatch('/', { mode: 'navigate' });
    expect(await res!.text()).toBe('precached /offline.html');
  });
});

describe('service worker: bypass rules (unchanged)', () => {
  it('does not answer non-GET, functions, Authorization or cross-origin requests', async () => {
    const sw = load({ stamped: true });
    await sw.install();
    expect(await sw.dispatch('/.netlify/functions/agents')).toBeUndefined();
    expect(await sw.dispatch('/assets/index-1.js', { method: 'POST', body: 'x' })).toBeUndefined();
    expect(await sw.dispatch('/assets/index-1.js', { headers: { Authorization: 'Bearer abc' } })).toBeUndefined();
    expect(await sw.dispatch('https://project.supabase.co/auth/v1/user')).toBeUndefined();
  });

  it('fails install if a build asset comes back as HTML (SPA fallback poisoning)', async () => {
    const sw = load({ stamped: true, fetchImpl: () => response('<html>', { headers: { 'content-type': 'text/html' } }) });
    await expect(sw.install()).rejects.toThrow(/shell precache failed for \/assets\//);
  });

  it('serves pinned shell assets offline and never stores HTML as a runtime asset', async () => {
    const sw = load({ stamped: true });
    await sw.install();
    sw.setOnline(false);
    expect(await (await sw.dispatch('/assets/index-1.js'))!.text()).toBe('network /assets/index-1.js');
    const html = load({ stamped: true });
    await html.install();
    const htmlSw = load({ fetchImpl: () => response('<html>', { headers: { 'content-type': 'text/html' } }) });
    await htmlSw.install();
    expect(await (await htmlSw.dispatch('/assets/missing-9.js'))!.text()).toBe('<html>');
    expect(htmlSw.caches.get('khan-assets')?.store.size ?? 0).toBe(0);
  });
});
