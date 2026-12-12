// Browser smoke test (SPEC §10): 390×844, first run → one entry → score reaches the hub summary.
// Run from life-os/: node apps/journal/e2e/smoke.mjs [screenshotDir]
// Not picked up by `npm test` (file name has no .test).

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

// Playwright is installed globally (not a project dependency), so resolve it via require.
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = resolve(fileURLToPath(new URL('../../../', import.meta.url))); // life-os/
const OUT = process.argv[2] ?? null;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };

function serve() {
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
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

function check(condition, message) {
  if (!condition) throw new Error(`SMOKE FAIL: ${message}`);
  process.stdout.write(`ok - ${message}\n`);
}

async function shot(page, name) {
  if (OUT) await page.screenshot({ path: join(OUT, `journal-${name}.png`), fullPage: true });
}

async function run() {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/apps/journal/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/pretendard|cdn\.jsdelivr|ERR_/i.test(m.text())) errors.push(m.text()); });
  try {
    await page.goto(base);
    await page.getByRole('heading', { name: '하루 3줄. 매일.' }).waitFor();
    await shot(page, '0-onboarding');
    await page.getByRole('button', { name: '시작' }).click();

    await page.getByLabel('잘한 것').fill('스쿼트 5세트 끝까지 다 했다');
    await page.getByLabel('못한 것').fill('오후에 유튜브 쇼츠 1시간 봤다');
    await page.getByLabel('내일 고칠 것').fill('공부할 때 폰은 거실에 두고 간다');
    await page.getByLabel('감정 점수').fill('7');
    await page.getByRole('button', { name: '뿌듯' }).click();
    await page.getByRole('button', { name: /저장 · 100점/ }).click();
    await page.getByText('저장했다. 100점').waitFor();
    check((await page.locator('#header-score').textContent()) === '100점', 'header shows 100점 after one entry');
    const daily = await page.evaluate(() => JSON.parse(localStorage.getItem('lifeos:journal:daily')));
    const day = Object.values(daily.days)[0];
    check(day.score === 100 && day.metrics.mood === 7, 'daily summary written for the hub');
    await shot(page, '1-today');

    await page.getByRole('navigation', { name: '화면 이동' }).getByRole('link', { name: '노트' }).click();
    await page.getByRole('group', { name: '노트 종류' }).getByRole('button', { name: '있으면 좋겠다' }).click();
    await page.getByLabel('노트 내용').fill('버스 도착 5분 전에 알려주는 앱');
    await page.getByRole('button', { name: '적기' }).click();
    await page.getByText('버스 도착 5분 전에 알려주는 앱').waitFor();
    check(true, 'note saved and listed');
    await shot(page, '2-notes');

    for (const [tab, name] of [['기록', '3-history'], ['통계', '4-stats'], ['설정', '5-settings']]) {
      await page.getByRole('navigation', { name: '화면 이동' }).getByRole('link', { name: tab }).click();
      await page.waitForTimeout(150);
      await shot(page, name);
    }
    await page.goto(`${base}#/week`);
    await page.getByLabel('이번 주 한 줄').waitFor();
    await shot(page, '6-weekly');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    check(!overflow, 'no horizontal overflow at 390px');
    check(errors.length === 0, `no page errors${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
