// Browser smoke test (SPEC §10): 390×844, first run → records → score reaches the hub summary.
// Run from life-os/: node apps/body/e2e/smoke.mjs [screenshotDir]
// Not picked up by `npm test` (file name has no .test). The clock is pinned to a
// Monday (upper-body day) in Asia/Seoul so the plan is deterministic.

import { join } from 'node:path';
import { check, chromium, collectErrors, serveLocal } from './lib.mjs';

const OUT = process.argv[2] ?? null;
const MONDAY = '2026-12-14';
const LAST_MONDAY = '2026-12-07';

async function shot(page, name) {
  if (OUT) await page.screenshot({ path: join(OUT, `body-${name}.png`), fullPage: true });
}

const daily = (page) => page.evaluate((d) => JSON.parse(localStorage.getItem('lifeos:body:daily') ?? '{"days":{}}').days[d] ?? null, MONDAY);
const headerScore = async (page) => (await page.locator('#header-score').textContent()).trim();

async function onboarding(page) {
  await page.getByRole('heading', { name: '몸 만들기 시작' }).waitFor();
  check(await page.locator('#tabbar').isHidden(), 'onboarding hides the tab bar');
  check((await page.locator('.profile-line').textContent()).includes('182cm · 19세'), 'profile shows age from birth year');
  await shot(page, '0-onboarding');
  await page.getByRole('button', { name: '시작' }).click();
  await page.getByRole('region', { name: '오늘 점수' }).waitFor();
  check((await page.locator('.hero-kicker').textContent()) === '상체 데이', 'Monday is upper-body day');
}

async function quickRecords(page) {
  await page.getByRole('button', { name: '닭가슴살 100g 단백질 23g 추가' }).click();
  await page.getByText('닭가슴살 100g +23g').waitFor();
  const afterProtein = await daily(page);
  check(afterProtein?.metrics.proteinG === 23, 'one tap protein writes the daily summary');
  await page.getByLabel('오늘 체중').fill('71.8');
  await page.getByRole('button', { name: '기록', exact: true }).click();
  await page.getByText('오늘 71.8kg 기록함').waitFor();
  const afterWeight = await daily(page);
  check(afterWeight.metrics.weightKg === 71.8 && afterWeight.score === 25, `weight adds 20 points (score ${afterWeight.score})`);
  check(await headerScore(page) === '25점', 'header shows today score');
  await shot(page, '1-today');
}

async function workout(page) {
  // Last week's bench session maxed the range -> app should recommend +2.5kg.
  await page.evaluate((d) => {
    const now = new Date().toISOString();
    const sets = [10, 10, 10, 10].map((reps, i) => ({ id: `seed-${i}`, date: d, exerciseId: 'bench', kg: 60, reps, createdAt: now, updatedAt: now }));
    localStorage.setItem('lifeos:body:sets', JSON.stringify({ schemaVersion: 1, updatedAt: now, items: sets }));
  }, LAST_MONDAY);
  await page.getByRole('navigation', { name: '화면 이동' }).getByRole('link', { name: '운동' }).click();
  const bench = page.locator('[data-exercise="bench"]');
  await bench.waitFor();
  check((await bench.locator('.rec').textContent()).includes('62.5kg로 올려라'), 'double progression recommends +2.5kg');
  check(await bench.getByLabel('무게').inputValue() === '62.5', 'weight input is prefilled with the recommendation');
  await bench.getByRole('button', { name: '벤치프레스 세트 기록' }).click();
  await page.getByText(/벤치프레스 PR! 최고 무게 62.5kg/).waitFor();
  check(true, 'PR message after beating last week');
  check((await bench.locator('.set-list li').count()) === 1, 'set listed');
  check(await page.evaluate(() => document.activeElement?.classList.contains('log-set')), 'focus stays on the set button');
  const day = await daily(page);
  check(day.metrics.sets === 1 && day.note.includes('벤치프레스 PR'), 'summary note carries the PR for the hub');
  await shot(page, '2-workout');
}

async function run() {
  const { base, close } = await serveLocal();
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(`${MONDAY}T10:00:00+09:00`));
  const errors = collectErrors(page);
  const tabs = page.getByRole('navigation', { name: '화면 이동' });
  try {
    await page.goto(base);
    await onboarding(page);
    await quickRecords(page);
    await workout(page);
    for (const [tab, name] of [['식단', '3-food'], ['기록', '4-stats'], ['설정', '5-settings']]) {
      await tabs.getByRole('link', { name: tab }).click();
      await page.waitForTimeout(150);
      await shot(page, name);
    }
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
