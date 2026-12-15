# Worked example (illustrative, written 2026-12-14)

Safe collection store persistence:

```ts
const KEY = "khan.collections.v1";

export function loadCollections(): Collection[] {
  try {
    const raw = window.localStorage.getItem(KEY);       // may throw SecurityError
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);             // strings only
    return isCollectionArray(parsed) ? parsed : [];      // never trust stored shape
  } catch { return []; }
}

export function saveCollections(c: Collection[]): boolean {
  try { window.localStorage.setItem(KEY, JSON.stringify(c)); return true; }
  catch { return false; }                                // quota / blocked: UI shows "not saved"
}
```

Derived values (piece count, total budget) are computed in render/selectors, not stored.
The welcome.json validator lives in shared code so the function (server) and the UI both use
the same rules; the server's check is the one that counts.

## Accuracy check (2026-12-15)

Status: **illustrative** (written, not run). Built code differs in detail: one key `khan-planner:v1` holds all planner data (`src/domain/types.ts`), parsed by `parseAppData` in `src/domain/storage.ts`, with a storage probe before use. The principle (never trust stored shape; report save failures) matches.
