// Browser smoke test (SPEC 10): 390×844, first run → warning mode → another app's record
// reaches the hub → every tab → backup round trip. Run from life-os/:
//   node apps/hub/e2e/smoke.mjs [screenshotDir]
// Not picked up by `npm test`. The clock is pinned to Thursday 2026-12-17 10:00 Asia/Seoul.

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { check, chromium, collectErrors, serveLocal } from './lib.mjs';

const OUT = process.argv[2] ?? null;
const TODAY = '2026-12-17';

async function shot(page, name) {
  if (OUT) await page.screenshot({ path: join(OUT, `hub-${name}.png`), fullPage: true });
}

/** Writes daily summaries the way other apps do (shared/store.js format). */
function seed(page, rows) {
  return page.evaluate((list) => {
    list.forEach(([app, date, score, note]) => {
      const key = `lifeos:${app}:daily`;
      const data = JSON.parse(localStorage.getItem(key) ?? '{"schemaVersion":1,"days":{}}');
      data.days[date] = { score, metrics: app === 'body' ? { volumeKg: 9000, sets: 12, plannedSets: 16, proteinG: 120, proteinTargetG: 140 } : {}, note, updatedAt: new Date().toISOString() };
      localStorage.setItem(key, JSON.stringify(data));
    });
  }, rows);
}

const PASS_DAY = (date) => [['body', date, 100, '하체'], ['knowledge', date, 100, '공부'], ['planner', date, 100, 'MIT 1/1'], ['money', date, 50, '예산 내']];
const FAIL_DAY = (date) => [['knowledge', date, 60, '공부 조금'], ['planner', date, 80, ''], ['money', date, 100, '']];

async function onboarding(page) {
  await page.getByRole('heading', { name: '하루를 점수로 판정한다' }).waitFor();
  check(await page.locator('#tabbar').isHidden(), 'onboarding hides the tab bar');
  await shot(page, '0-onboarding');
  await page.getByLabel(/첫 앱 기록일부터/).check();
  await page.getByRole('button', { name: '시작' }).click();
  await page.getByRole('region', { name: '오늘 점수' }).waitFor();
}

async function warningMode(page) {
  const alert = page.getByRole('alert').filter({ hasText: '경고 모드' });
  await alert.waitFor();
  check((await alert.textContent()).includes('몸'), 'red warning mode names the weakest app (몸)');
  check(await page.evaluate(() => document.body.dataset.alert) === 'red', 'whole screen switches to warning mode');
  check((await page.locator('#header-score').textContent()).trim() === '0점', 'header shows today 0점');
  await page.getByRole('region', { name: '통과 경로' }).waitFor();
  await shot(page, '1-today-red');
}

async function liveUpdate(page) {
  await seed(page, PASS_DAY(TODAY).concat([['journal', TODAY, 100, '내일: 일찍 자기']]));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.locator('#header-score', { hasText: '75점' }).waitFor();
  check(true, 'records written by other apps show up: 75점');
  check(await page.getByText('오늘 통과선 넘었다. 자정에 경고 해제된다.').isVisible(), 'passing today softens the warning');
  check(await page.getByRole('region', { name: '만점까지' }).isVisible(), 'route card switches to the biggest gap');
  check((await page.locator('.stat.hot strong').first().textContent()) === '1일', 'today extends the streak to 1');
  await shot(page, '2-today-pass');
}

async function lockedHistory(page) {
  // Change a locked day afterwards: the hub must keep the locked score.
  await seed(page, [['body', '2026-12-14', 100, '뒤늦게 기록']]);
  const tabs = page.getByRole('navigation', { name: '화면 이동' });
  await tabs.getByRole('link', { name: '기록' }).click();
  await page.getByRole('link', { name: /2026-12-14 \d+점 미달/ }).click();
  await page.getByText(/마감 뒤에 앱 기록이 바뀌었다/).waitFor();
  check(true, 'late edits on a locked day are shown but not counted');
  await shot(page, '3-history');
  await page.getByRole('button', { name: '30일' }).click();
  check(await page.getByRole('button', { name: '30일' }).getAttribute('aria-pressed') === 'true', '30-day range toggle');
}

async function otherTabs(page) {
  const tabs = page.getByRole('navigation', { name: '화면 이동' });
  await tabs.getByRole('link', { name: '리포트' }).click();
  await page.getByRole('region', { name: '코치' }).waitFor();
  check((await page.locator('.coach').textContent()).includes('다음 주 집중'), 'weekly report names next week\'s focus');
  await shot(page, '4-report');
  await tabs.getByRole('link', { name: '칭호' }).click();
  await page.getByRole('region', { name: '기록실' }).waitFor();
  await shot(page, '5-titles');
}

async function backupRoundTrip(page) {
  const tabs = page.getByRole('navigation', { name: '화면 이동' });
  await tabs.getByRole('link', { name: '설정' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '전체 백업 내보내기' }).click()]);
  const file = await download.path();
  const backup = JSON.parse(await readFile(file, 'utf8'));
  check(backup.format === 'lifeos-backup' && backup.data['lifeos:body:daily'], 'export holds every app');
  await shot(page, '6-settings');
  await page.evaluate(() => localStorage.removeItem('lifeos:journal:daily'));
  await page.getByLabel('백업 파일 가져오기').setInputFiles(file);
  const button = page.getByRole('button', { name: '이 백업으로 덮어쓰기' });
  await button.click();
  await page.getByRole('button', { name: '한 번 더 누르면 덮어쓴다' }).click();
  await page.getByText(/항목을 가져왔다/).waitFor();
  check(await page.evaluate(() => Boolean(localStorage.getItem('lifeos:journal:daily'))), 'import restores deleted data');
}

async function run() {
  const { root, base, close } = await serveLocal();
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, timezoneId: 'Asia/Seoul', locale: 'ko-KR', acceptDownloads: true,
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00+09:00`));
  const errors = collectErrors(page);
  try {
    await page.goto(root);
    await page.waitForURL(/apps\/hub\/$/);
    check(true, 'life-os/index.html redirects to the hub');
    await seed(page, [...PASS_DAY('2026-12-13'), ...FAIL_DAY('2026-12-14'), ...FAIL_DAY('2026-12-15'), ...FAIL_DAY('2026-12-16')]);
    await page.reload();
    await onboarding(page);
    await warningMode(page);
    await liveUpdate(page);
    await lockedHistory(page);
    await otherTabs(page);
    await backupRoundTrip(page);
    check(errors.length === 0, `no console errors${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  } finally {
    await browser.close();
    close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
