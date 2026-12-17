// Helpers for the hub browser tests (same approach as apps/body/e2e/lib.mjs).

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Playwright is installed globally (not a project dependency), so resolve it via require.
export const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = resolve(fileURLToPath(new URL('../../../', import.meta.url))); // life-os/
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json', '.json': 'application/json',
};

/**
 * Serves life-os/ on a random local port.
 * @returns {Promise<{root: string, base: string, close: () => void}>} base = URL of the hub
 */
export async function serveLocal() {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    const file = join(ROOT, path.endsWith('/') ? `${path}index.html` : path);
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const root = `http://127.0.0.1:${server.address().port}/`;
  return { root, base: `${root}apps/hub/`, close: () => server.close() };
}

/**
 * @param {boolean} condition
 * @param {string} message
 */
export function check(condition, message) {
  if (!condition) throw new Error(`FAIL: ${message}`);
  process.stdout.write(`ok - ${message}\n`);
}

/**
 * Collects page errors and console errors (network failures such as the font CDN ignored).
 * @param {import('playwright').Page} page
 * @returns {string[]}
 */
export function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/pretendard|cdn\.jsdelivr|net::ERR_/i.test(m.text())) errors.push(m.text());
  });
  return errors;
}
