// Browser smoke test (SPEC §10): 390×844, first run → records → score reaches the hub summary.
// Run from life-os/: node apps/body/e2e/smoke.mjs [screenshotDir]
// Not picked up by `npm test` (file name has no .test). The clock is pinned to a
// Monday (home program: 상체 A) in Asia/Seoul so the plan is deterministic.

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
  check((await page.locator('.hero-kicker').textContent()) === '상체 A 데이', 'default home program: Monday is 상체 A');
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
  // Last week: push-ups 4×20 (top of 8-20) and 3 pull-up negatives of 3 reps.
  await page.evaluate((d) => {
    const now = new Date().toISOString();
    const rec = (i, exerciseId, reps) => ({ id: `seed-${i}`, date: d, exerciseId, kg: 0, reps, createdAt: now, updatedAt: now });
    const sets = [20, 20, 20, 20].map((reps, i) => rec(i, 'push-up', reps)).concat([3, 3, 3].map((reps, i) => rec(10 + i, 'negative-pull-up', reps)));
    localStorage.setItem('lifeos:body:sets', JSON.stringify({ schemaVersion: 1, updatedAt: now, items: sets }));
  }, LAST_MONDAY);
  await page.getByRole('navigation', { name: '화면 이동' }).getByRole('link', { name: '운동' }).click();
  const push = page.locator('[data-exercise="push-up"]');
  await push.waitFor();
  check((await push.locator('.rec').textContent()).includes('발 의자 푸시업으로 올라가라'), 'maxed push-ups -> advance to the harder variant');
  check((await push.locator('.exercise-name').textContent()) === '발 의자 푸시업', 'card switches to the new variant');
  check(await push.getByLabel('단계').inputValue() === 'decline-push-up', 'variant picker shows the step');
  check(await push.getByLabel('추가 중량').inputValue() === '0', 'bodyweight: added load prefilled 0');
  await push.getByRole('button', { name: '발 의자 푸시업 세트 기록' }).click();
  await push.locator('.set-list li').first().waitFor();
  check((await push.locator('.set-list li').first().textContent()).includes('맨몸 × 8'), 'set listed as 맨몸 × 8');
  check(await page.evaluate(() => document.activeElement?.classList.contains('log-set')), 'focus stays on the set button');

  const pull = page.locator('[data-exercise="negative-pull-up"]');
  await pull.getByLabel('횟수').fill('5');
  await pull.getByRole('button', { name: /세트 기록/ }).click();
  await page.getByText(/턱걸이 네거티브 \(5초 내리기\) PR! 최고 5회/).waitFor();
  check(true, 'bodyweight reps PR message');
  const day = await daily(page);
  check(day.metrics.sets === 2 && day.metrics.volumeKg > 0 && day.note.includes('PR'), `summary: 2 sets, bodyweight volume ${day.metrics.volumeKg}kg, PR note`);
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
