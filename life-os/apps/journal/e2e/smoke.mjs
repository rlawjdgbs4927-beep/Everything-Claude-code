// Browser smoke test (SPEC §10): 390×844, first run → one entry → score reaches the hub summary.
// Run from life-os/: node apps/journal/e2e/smoke.mjs [screenshotDir]
// Not picked up by `npm test` (file name has no .test). Full feature test: e2e/full.mjs.

import { join } from 'node:path';
import { check, chromium, collectErrors, serveLocal } from './lib.mjs';

const OUT = process.argv[2] ?? null;

async function shot(page, name) {
  if (OUT) await page.screenshot({ path: join(OUT, `journal-${name}.png`), fullPage: true });
}

async function run() {
  const { base, close } = await serveLocal();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const errors = collectErrors(page);
  const tabs = page.getByRole('navigation', { name: '화면 이동' });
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

    await tabs.getByRole('link', { name: '노트' }).click();
    await page.getByRole('group', { name: '노트 종류' }).getByRole('button', { name: '있으면 좋겠다' }).click();
    await page.getByLabel('노트 내용').fill('버스 도착 5분 전에 알려주는 앱');
    await page.getByRole('button', { name: '적기' }).click();
    await page.getByText('버스 도착 5분 전에 알려주는 앱').waitFor();
    check(true, 'note saved and listed');
    await shot(page, '2-notes');

    for (const [tab, name] of [['기록', '3-history'], ['통계', '4-stats'], ['설정', '5-settings']]) {
      await tabs.getByRole('link', { name: tab }).click();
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
    close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
