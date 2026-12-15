import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

/**
 * Stamps dist/sw.js with this build's hashed /assets/* files and a BUILD_ID derived from them and index.html,
 * so the service worker can precache the public app shell and every deploy gets a fresh shell cache.
 * Fails the build if the placeholders are missing (never ship an unstamped worker by accident).
 */
export function stampServiceWorker(outDir: string): void {
  const swPath = join(outDir, 'sw.js');
  const assets = readdirSync(join(outDir, 'assets')).sort().map((f) => `/assets/${f}`);
  const index = readFileSync(join(outDir, 'index.html'), 'utf8');
  const buildId = createHash('sha256').update(index).update(assets.join('\n')).digest('hex').slice(0, 12);
  const sw = readFileSync(swPath, 'utf8');
  const idLine = "const BUILD_ID = 'dev'; // replaced at build time";
  const listLine = 'const SHELL_ASSETS = []; // replaced at build time with the build\'s /assets/* URLs';
  if (!sw.includes(idLine) || !sw.includes(listLine)) throw new Error('sw.js placeholders not found');
  writeFileSync(
    swPath,
    sw
      .replace(idLine, `const BUILD_ID = '${buildId}';`)
      .replace(listLine, `const SHELL_ASSETS = ${JSON.stringify(assets)};`),
  );
}

function serviceWorkerStamp(): Plugin {
  let outDir = 'dist';
  return {
    name: 'khan-sw-stamp',
    apply: 'build',
    configResolved(config) {
      outDir = join(config.root, config.build.outDir);
    },
    closeBundle() {
      stampServiceWorker(outDir);
    },
  };
}

export default defineConfig({
  plugins: [react(), serviceWorkerStamp()],
  test: { environment: 'jsdom' },
});
