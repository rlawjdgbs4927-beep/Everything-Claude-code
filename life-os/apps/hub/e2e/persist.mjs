// Persistence test: the hub's own state (settings, locked days, titles, featured title, profile)
// survives a reload, a full browser restart, backup → full reset → import, and the hub opens offline.
// Run from life-os/:
//   node apps/hub/e2e/persist.mjs                                    (local server)
//   BASE_URL=https://…/life-os/apps/hub/ node apps/hub/e2e/persist.mjs     (deployed site)
// Uses a throwaway browser profile, so it never touches real user data.

import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check, chromium, collectErrors, serveLocal } from './lib.mjs';

const TODAY = '2026-12-17';
const OPTIONS = { viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR', acceptDownloads: true };
const PASS = (d) => [['body', d, 100], ['knowledge', d, 100], ['planner', d, 100], ['money', d, 50]];

const tabs = (page) => page.getByRole('navigation', { name: '화면 이동' });
const headerScore = async (page) => (await page.locator('#header-score').textContent()).trim();
const hubState = (page) => page.evaluate(() => {
  const items = (key) => JSON.parse(localStorage.getItem(key) ?? '{"items":[]}').items;
  return {
    settings: items('lifeos:hub:settings')[0] ?? null,
    ledger: items('lifeos:hub:ledger').map((r) => `${r.date}:${Object.values(r.scores).join(',')}`).sort(),
    titles: items('lifeos:hub:titles').map((r) => r.titleId).sort(),
    profile: JSON.parse(localStorage.getItem('lifeos:profile') ?? '{}'),
  };
});

function seed(page, rows) {
  return page.evaluate((list) => list.forEach(([app, date, score]) => {
    const key = `lifeos:${app}:daily`;
    const data = JSON.parse(localStorage.getItem(key) ?? '{"schemaVersion":1,"days":{}}');
    data.days[date] = { score, metrics: {}, note: '', updatedAt: new Date().toISOString() };
    localStorage.setItem(key, JSON.stringify(data));
  }), rows);
}

async function open(profileDir, base) {
  const context = await chromium.launchPersistentContext(profileDir, OPTIONS);
  const page = context.pages()[0] ?? await context.newPage();
  await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00+09:00`));
  const errors = collectErrors(page);
  await page.goto(base);
  return { context, page, errors };
}

async function setUp(page) {
  await seed(page, [...PASS('2026-12-14'), ...PASS('2026-12-15'), ...PASS('2026-12-16'), ['journal', TODAY, 100], ['body', TODAY, 80]]);
  await page.reload();
  await page.getByLabel(/첫 앱 기록일부터/).check();
  await page.getByRole('button', { name: '시작' }).click();
  await page.getByRole('region', { name: '오늘 점수' }).waitFor();
  // A late edit to a locked day must never move it, before or after a restart.
  await seed(page, [['money', '2026-12-14', 0]]);
  await tabs(page).getByRole('link', { name: '칭호' }).click();
  await page.getByLabel('오늘 화면에 걸 칭호').selectOption({ label: '시동' });
  await page.getByText('대표 칭호를 바꿨다.').waitFor();
  await tabs(page).getByRole('link', { name: '설정' }).click();
  await page.getByLabel('키 (cm)').fill('183.5');
  await page.getByRole('button', { name: '프로필 저장' }).click();
  await page.getByText(/프로필을 저장했다/).waitFor();
  await tabs(page).getByRole('link', { name: '오늘' }).click();
  return hubState(page);
}

async function verify(page, expected, label) {
  await page.getByRole('region', { name: '오늘 점수' }).waitFor();
  const state = await hubState(page);
  check(state.settings?.onboarded === true && state.settings.startDate === '2026-12-14', `${label}: onboarding + start date kept`);
  check(JSON.stringify(state.ledger) === JSON.stringify(expected.ledger) && state.ledger.length === 3, `${label}: 3 locked days kept unchanged`);
  check(JSON.stringify(state.titles) === JSON.stringify(expected.titles) && state.titles.includes('streak-3'), `${label}: earned titles kept`);
  check(state.profile.heightCm === 183.5, `${label}: profile kept (183.5cm)`);
  check(await headerScore(page) === '25점', `${label}: today score 25점`);
  check((await page.locator('.featured').textContent()) === '시동', `${label}: featured title shown`);
  check((await page.locator('.stat.hot strong').first().textContent()) === '3일', `${label}: streak 3일`);
}

async function backupResetImport(page, expected) {
  await tabs(page).getByRole('link', { name: '설정' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '전체 백업 내보내기' }).click()]);
  const file = await download.path();
  check(JSON.parse(await readFile(file, 'utf8')).data['lifeos:hub:ledger'] !== undefined, 'backup file holds the hub ledger');
  await page.getByRole('button', { name: 'Life OS 전체 초기화' }).click();
  await page.getByRole('button', { name: '한 번 더 누르면 모든 앱 기록이 사라진다' }).click();
  await page.getByRole('heading', { name: '하루를 점수로 판정한다' }).waitFor();
  check((await hubState(page)).ledger.length === 0, 'full reset wiped every app (back to onboarding)');
  // Import from the onboarding screen is not offered, so start, import, and check the old state is back.
  await page.getByRole('button', { name: '시작' }).click();
  await tabs(page).getByRole('link', { name: '설정' }).click();
  await page.getByLabel('백업 파일 가져오기').setInputFiles(file);
  await page.getByRole('button', { name: '이 백업으로 덮어쓰기' }).click();
  await page.getByRole('button', { name: '한 번 더 누르면 덮어쓴다' }).click();
  await page.getByText(/항목을 가져왔다/).waitFor();
  await tabs(page).getByRole('link', { name: '오늘' }).click();
  await verify(page, expected, 'after backup → reset → import');
}

async function offline(context, page) {
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, null, { timeout: 10000 }).catch(() => null);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('region', { name: '오늘 점수' }).waitFor();
  check(await headerScore(page) === '25점', 'offline: hub opens from the service worker cache');
  await context.setOffline(false);
}

async function run() {
  const local = process.env.BASE_URL ? null : await serveLocal();
  const base = process.env.BASE_URL ?? local.base;
  const profileDir = await mkdtemp(join(tmpdir(), 'hub-persist-'));
  process.stdout.write(`# target ${base}\n`);
  try {
    let { context, page, errors } = await open(profileDir, base);
    const expected = await setUp(page);
    await verify(page, expected, 'right after recording');
    await page.reload();
    await verify(page, expected, 'after reload');
    await context.close();
    ({ context, page, errors } = await open(profileDir, base));
    await verify(page, expected, 'after browser restart');
    await backupResetImport(page, expected);
    await offline(context, page);
    check(errors.length === 0, `no console errors${errors.length ? `: ${errors.join(' | ')}` : ''}`);
    await context.close();
  } finally {
    local?.close();
    await rm(profileDir, { recursive: true, force: true });
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
