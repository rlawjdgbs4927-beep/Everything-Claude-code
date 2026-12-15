// Persistence test: records survive reload, a full browser restart, backup → reset → import,
// and the app opens offline from the service worker cache.
// Run from life-os/:
//   node apps/body/e2e/persist.mjs                                   (local server)
//   BASE_URL=https://…/life-os/apps/body/ node apps/body/e2e/persist.mjs   (deployed site)
// Uses a throwaway browser profile, so it never touches real user data.

import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check, chromium, collectErrors, serveLocal } from './lib.mjs';

const MONDAY = '2026-12-14';
const OPTIONS = { viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' };

const tabs = (page) => page.getByRole('navigation', { name: '화면 이동' });
const headerScore = async (page) => (await page.locator('#header-score').textContent()).trim();
const bodyKeys = (page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('lifeos:body:')).sort());

async function open(profileDir, base) {
  const context = await chromium.launchPersistentContext(profileDir, OPTIONS);
  const page = context.pages()[0] ?? await context.newPage();
  await page.clock.setFixedTime(new Date(`${MONDAY}T10:00:00+09:00`));
  const errors = collectErrors(page);
  await page.goto(base);
  return { context, page, errors };
}

async function recordEverything(page) {
  await page.getByLabel('오늘 체중 (선택)').fill('71.8');
  await page.getByRole('button', { name: '시작' }).click();
  await page.getByRole('button', { name: '프로틴 1스쿱 단백질 24g 추가' }).click();
  await page.getByText('프로틴 1스쿱 +24g').waitFor();
  await tabs(page).getByRole('link', { name: '운동' }).click();
  const bench = page.locator('[data-exercise="bench"]');
  await bench.getByLabel('무게').fill('60');
  await bench.getByLabel('횟수').fill('8');
  await bench.getByRole('button', { name: '벤치프레스 세트 기록' }).click();
  await bench.locator('.set-list li').first().waitFor();
  await tabs(page).getByRole('link', { name: '식단' }).click();
  await page.getByLabel('음식 이름 (선택)').fill('참치캔');
  await page.getByLabel('단백질', { exact: true }).fill('20');
  await page.getByText('즐겨찾기에도 추가').click();
  await page.getByRole('button', { name: '기록', exact: true }).click();
  await page.getByText('단백질 +20g').waitFor();
  await tabs(page).getByRole('link', { name: '오늘' }).click();
  return headerScore(page);
}

async function verify(page, expectedScore, label) {
  await page.getByRole('region', { name: '오늘 점수' }).waitFor();
  check(await headerScore(page) === expectedScore, `${label}: score ${expectedScore} kept`);
  await page.getByText('오늘 71.8kg 기록함').waitFor({ timeout: 5000 });
  check(true, `${label}: weight kept`);
  check((await page.locator('.metric strong').nth(1).textContent()) === '44', `${label}: protein 24+20g kept`);
  await tabs(page).getByRole('link', { name: '운동' }).click();
  check((await page.locator('[data-exercise="bench"] .set-list li').textContent()).includes('60.0kg × 8'), `${label}: bench set kept`);
  await tabs(page).getByRole('link', { name: '식단' }).click();
  await page.getByRole('button', { name: '참치캔 단백질 20g 추가' }).waitFor({ timeout: 5000 });
  check(true, `${label}: favorite food kept`);
  await tabs(page).getByRole('link', { name: '오늘' }).click();
}

async function backupRoundTrip(page, expectedScore) {
  await tabs(page).getByRole('link', { name: '설정' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '내보내기' }).click()]);
  const file = await download.path();
  const backup = JSON.parse(await readFile(file, 'utf8'));
  check(backup.format === 'lifeos-backup' && Object.keys(backup.data).every((k) => k.startsWith('lifeos:body:')), 'export holds body keys only');
  await page.getByRole('button', { name: '데이터 초기화' }).click();
  await page.getByRole('button', { name: '한 번 더 누르면 몸 기록 전부 지운다' }).click();
  await page.getByRole('heading', { name: '몸 만들기 시작' }).waitFor();
  check((await bodyKeys(page)).length === 0, 'reset removes every body key');
  // Restore straight from the onboarding screen (new phone / after reset).
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByText('백업 가져오기', { exact: true }).click()]);
  await chooser.setFiles(file);
  await page.getByText(/가져오기 완료/).waitFor();
  check(await page.locator('#tabbar').isVisible(), 'import from onboarding restores settings and skips onboarding');
  await tabs(page).getByRole('link', { name: '오늘' }).click();
  await verify(page, expectedScore, 'after import');
}

async function offline(context, page) {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // second load is served through the active worker
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('region', { name: '오늘 점수' }).waitFor();
  check(true, 'opens offline from the service worker cache');
  await context.setOffline(false);
}

async function run() {
  const local = process.env.BASE_URL ? null : await serveLocal();
  const base = process.env.BASE_URL ?? local.base;
  const profileDir = await mkdtemp(join(tmpdir(), 'body-persist-'));
  process.stdout.write(`# target ${base}\n`);
  let context = null;
  try {
    let page;
    let errors;
    ({ context, page, errors } = await open(profileDir, base));
    const score = await recordEverything(page);
    check(/^\d+점$/.test(score) && score !== '0점', `records give a score (${score})`);
    check((await bodyKeys(page)).length >= 5, 'records stored under lifeos:body:*');

    await page.reload();
    await verify(page, score, 'after reload');

    await context.close(); // full browser restart, same profile
    ({ context, page, errors } = await open(profileDir, base));
    await verify(page, score, 'after browser restart');
    const daily = await page.evaluate((d) => JSON.parse(localStorage.getItem('lifeos:body:daily')).days[d], MONDAY);
    check(`${daily.score}점` === score && daily.metrics.proteinG === 44 && daily.metrics.weightKg === 71.8, 'hub summary kept');

    await backupRoundTrip(page, score);
    await offline(context, page);
    check(errors.length === 0, `no page errors${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  } finally {
    await context?.close(); // also on failure, or the process never exits
    local?.close();
    await rm(profileDir, { recursive: true, force: true });
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
