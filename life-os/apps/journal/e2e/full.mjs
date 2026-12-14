// Full feature test for the journal app in a 390×844 browser.
// Run from life-os/:
//   node apps/journal/e2e/full.mjs                      (local server)
//   BASE_URL=https://…/life-os/apps/journal/ node apps/journal/e2e/full.mjs   (deployed site)
// Each run uses a fresh browser profile, so it never touches real user data.

import { readFile } from 'node:fs/promises';
import { check, chromium, collectErrors, serveLocal } from './lib.mjs';

const VIEWPORT = { width: 390, height: 844 };

const tabs = (page) => page.getByRole('navigation', { name: '화면 이동' });
const message = (page) => page.locator('#message');
const headerScore = async (page) => (await page.locator('#header-score').textContent()).trim();
const journalKeys = (page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('lifeos:journal:')));
const dailyOf = (page, date) => page.evaluate((d) => JSON.parse(localStorage.getItem('lifeos:journal:daily') ?? '{"days":{}}').days[d] ?? null, date);

function shiftDate(key, days) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10); // UTC math on a pure date key: no time-zone shift
}

async function fillEntry(page, { good, bad, fix, mood }) {
  await page.getByLabel('잘한 것').fill(good);
  await page.getByLabel('못한 것').fill(bad);
  await page.getByLabel('내일 고칠 것').fill(fix);
  if (mood !== undefined) await page.getByLabel('감정 점수').fill(String(mood));
}

async function onboarding(page) {
  await page.getByRole('heading', { name: '하루 3줄. 매일.' }).waitFor();
  check(await page.locator('#tabbar').isHidden(), 'onboarding hides the tab bar');
  await page.getByLabel('한 줄 최소 글자 수').fill('10');
  await page.getByRole('button', { name: '시작' }).click();
  await page.getByLabel('잘한 것').waitFor();
  check(await page.locator('#tabbar').isVisible(), 'start opens the today screen with tabs');
}

async function partialToday(page) {
  check((await page.locator('.coach').textContent()).includes('감정 점수 안 찍었다'), 'coach lists missing mood');
  await page.getByLabel('잘한 것').fill('아침 7시에 일어나서 운동했다');
  await page.getByLabel('못한 것').fill('점심 이후 집중력이 바닥났다');
  await page.getByLabel('내일 고칠 것').fill('짧다');
  check((await page.locator('.coach').textContent()).includes('내일 고칠 것 8자 더 써라'), 'coach counts missing characters');
  await page.getByRole('button', { name: '저장 · 50점' }).click();
  await message(page).getByText('저장했다. 50점').waitFor();
  check(await headerScore(page) === '50점', 'partial entry scores 50 (2 lines, no mood)');
}

async function pastEntry(page, date, entry) {
  await tabs(page).getByRole('link', { name: '기록' }).click();
  await page.getByLabel('날짜 골라서 쓰기').fill(date);
  await page.getByRole('button', { name: '열기' }).click();
  await page.locator('.edit-title').waitFor();
  check(await page.getByText('마감 점수 10점은 없다').isVisible(), `late notice on past date ${date}`);
  await fillEntry(page, entry);
  await page.getByRole('button', { name: '저장 · 90점' }).click();
  await message(page).getByText('저장했다. 90점').waitFor();
}

async function pastDays(page, today) {
  const bad = '늦잠 잤다 결국 아침 운동 빼먹음';
  await pastEntry(page, shiftDate(today, -3), { good: '책 30쪽 읽고 메모했다', bad, fix: '알람을 침대 밖에 둔다', mood: 5 });
  await pastEntry(page, shiftDate(today, -2), { good: '단백질 목표 다 채웠다', bad, fix: '알람을 침대 밖에 둔다', mood: 4 });
  await pastEntry(page, shiftDate(today, -1), { good: '과제 마감 하루 전에 냈다', bad: '밤에 유튜브 보다가 늦게 잤다', fix: '자정 전에 폰 끄고 잔다', mood: 6 });
  await tabs(page).getByRole('link', { name: '기록' }).click();
  await page.locator('.day-list').waitFor();
  check(await page.locator('.badge.late').count() === 3, 'history marks the 3 back-filled days as 지각');
  check((await dailyOf(page, shiftDate(today, -1))).score === 90, 'past day summary is written (90)');
}

async function fullToday(page, today) {
  await tabs(page).getByRole('link', { name: '오늘' }).click();
  check(await page.locator('.promise-text').textContent() === '자정 전에 폰 끄고 잔다', "yesterday's fix shown as 어제 다짐");
  await page.getByRole('button', { name: '지켰다', exact: true }).click();
  await fillEntry(page, { good: '아침 7시에 일어나서 운동했다', bad: '또 늦잠을 잤다 결국 아침 운동 빼먹음', fix: '알람 울리면 바로 물 한 잔 마신다', mood: 8 });
  await page.locator('.repeat-warning').getByText('같은 실수 3번째다').waitFor();
  check(true, 'repeat warning appears on the 3rd similar mistake');
  for (const tag of ['뿌듯', '집중', '평온', '의욕', '감사']) await page.getByRole('button', { name: tag, exact: true }).click();
  await page.getByRole('button', { name: '설렘', exact: true }).click();
  await message(page).getByText('태그는 5개까지다').waitFor();
  check(await page.getByRole('button', { name: '설렘', exact: true }).getAttribute('aria-pressed') === 'false', '6th tag is refused');
  await page.getByRole('button', { name: '저장 · 100점' }).click();
  await message(page).getByText('저장했다. 100점').waitFor();
  const daily = await dailyOf(page, today);
  check(await headerScore(page) === '100점' && daily.score === 100, 'complete on-time entry scores 100');
  check(daily.metrics.prevFixKept === 1 && daily.metrics.mood === 8, 'hub metrics carry mood and kept promise');
  check((await page.locator('.stat-label', { hasText: '연속' }).locator('..').textContent()).includes('1일'), 'streak counts only on-time days (1일)');
  check(await page.locator('.app-row').count() === 6, 'today shows the 6 other apps (read-only)');
}

const SWEAR = /씨발|새끼|지랄|좆/;

// Simulates the money app's ban record (journal only reads it).
const seedBan = (page, ban) => page.evaluate((b) => {
  const now = new Date().toISOString();
  localStorage.setItem('lifeos:money:trade-ban', JSON.stringify({ schemaVersion: 1, updatedAt: now, items: [{ id: 'ban', date: b.since, createdAt: now, updatedAt: now, ...b }] }));
}, ban);

async function dayTrade(page, today) {
  const card = page.locator('.trade-card');
  check((await card.textContent()).includes('300만원 날렸다') && SWEAR.test(await card.locator('.trade-line').textContent()), 'no ban yet: card swears with the default 300만원 loss');
  check(await card.getByRole('link', { name: '돈 앱 열기 →' }).getAttribute('href') === '../money/', 'card links to the money app to turn the ban on');
  await seedBan(page, { since: shiftDate(today, -9), lossWon: 3_000_000, relapses: [] });
  await page.reload();
  check((await card.locator('.trade-count').textContent()) === '9일째 단타 안 침', 'reads the money ban: 9일째 단타 안 침');
  check(SWEAR.test(await card.locator('.trade-line').textContent()), "today's line swears");
  await seedBan(page, { since: shiftDate(today, -9), lossWon: 3_000_000, relapses: [today] });
  await page.reload();
  check(await card.evaluate((el) => el.classList.contains('relapse')) && (await card.locator('.trade-count').textContent()).includes('0일'), 'relapse today turns the card red at 0일');
  check((await card.locator('.trade-line').textContent()).includes('쳤') && (await card.textContent()).includes('1336'), 'relapse line + 1336 help line');
  await page.getByLabel('못한 것').fill('단타 쳐서 20만원 잃음');
  await page.locator('.trade-warning', { hasText: '숨기지 않은 건 잘했다' }).waitFor();
  await page.getByLabel('잘한 것').fill('코인 단타로 10만원 벌었다');
  await page.locator('.trade-warning', { hasText: '운이다' }).waitFor();
  check(true, 'writing 단타 in the journal triggers a warning');
  await page.evaluate(() => localStorage.removeItem('lifeos:money:trade-ban'));
  await page.reload();
}

async function weekly(page) {
  await page.goto(`${page.url().split('#')[0]}#/week`);
  await page.getByLabel('이번 주 한 줄').fill('늦잠이 반복됐다. 알람 위치부터 바꾼다.');
  await page.getByRole('button', { name: '저장', exact: true }).click();
  await message(page).getByText('주간 한 줄 저장했다').waitFor();
  await page.reload();
  check(await page.getByLabel('이번 주 한 줄').inputValue() === '늦잠이 반복됐다. 알람 위치부터 바꾼다.', 'weekly line persists after reload');
  check(await page.locator('.week-day').count() === 7, 'week strip has 7 days');
  const title = await page.locator('.week-title').textContent();
  await page.getByRole('link', { name: '지난 주' }).click();
  await page.waitForFunction((t) => document.querySelector('.week-title')?.textContent !== t, title);
  check(await page.getByRole('link', { name: '다음 주' }).isVisible(), 'previous week opens and can go forward again');
}

async function stats(page) {
  await tabs(page).getByRole('link', { name: '통계' }).click();
  await page.locator('.cluster').first().waitFor();
  check((await page.locator('.cluster-count').first().textContent()) === '3번', 'stats lists the recurring mistake (3번)');
  check(await page.locator('svg.chart').count() === 2, 'mood and score charts render');
  await page.getByRole('button', { name: '30일' }).click();
  check(await page.getByRole('button', { name: '30일' }).getAttribute('aria-pressed') === 'true', '30-day range toggles');
  check(await page.locator('.chart-bar').count() === 30, '30 bars in 30-day view');
}

async function notes(page) {
  await tabs(page).getByRole('link', { name: '노트' }).click();
  const add = async (kind, text) => {
    await page.getByRole('group', { name: '노트 종류' }).getByRole('button', { name: kind }).click();
    await page.getByLabel('노트 내용').fill(text);
    await page.getByRole('button', { name: '적기' }).click();
    await page.getByText(text).waitFor();
  };
  await add('내 불편', '지하철 환승 동선이 너무 길다');
  await add('남들 불평', '친구가 단톡방 공지 찾기 어렵다고 함');
  await add('있으면 좋겠다', '버스 도착 5분 전 알림');
  check(await page.locator('.note').count() === 3, '3 notes of different kinds saved');
  await page.getByRole('group', { name: '노트 거르기' }).getByRole('button', { name: /남들 불평/ }).click();
  check(await page.locator('.note').count() === 1, 'filter by kind shows 1 note');
  await page.getByRole('group', { name: '노트 거르기' }).getByRole('button', { name: /전체/ }).click();
  await page.locator('.note', { hasText: '지하철' }).getByRole('button', { name: '해결함' }).click();
  await page.getByLabel('해결한 것 숨기기').check();
  check(await page.locator('.note').count() === 2, 'done note hidden by the checkbox');
  const target = page.locator('.note', { hasText: '버스 도착' });
  await target.getByRole('button', { name: '삭제' }).click();
  check(await target.getByRole('button', { name: '진짜 삭제' }).isVisible(), 'delete asks for a second tap');
  await target.getByRole('button', { name: '진짜 삭제' }).click();
  await page.getByLabel('해결한 것 숨기기').uncheck();
  check(await page.locator('.note').count() === 2, 'note deleted after confirmation');
}

async function settingsGoal(page) {
  await tabs(page).getByRole('link', { name: '설정' }).click();
  await page.getByLabel('한 줄 최소 글자 수').fill('30');
  await page.getByRole('button', { name: '저장', exact: true }).click();
  await message(page).getByText('목표 저장했다').waitFor();
  check(await headerScore(page) === '15점', 'raising min chars to 30 re-scores today (15점)');
  await page.getByLabel('한 줄 최소 글자 수').fill('0');
  await page.getByRole('button', { name: '저장', exact: true }).click();
  check(await page.getByLabel('한 줄 최소 글자 수').evaluate((el) => !el.checkValidity()), 'min chars 0 is rejected');
  await page.getByLabel('한 줄 최소 글자 수').fill('10');
  await page.getByRole('button', { name: '저장', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('#header-score')?.textContent === '100점');
  check(true, 'back to 10 restores 100점');
}

async function backupResetRestore(page, today) {
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: '내보내기' }).click();
  const file = await (await download).path();
  const backup = JSON.parse(await readFile(file, 'utf8'));
  check(Object.keys(backup.data).every((k) => k.startsWith('lifeos:journal:')), 'export contains only journal keys');
  check(backup.data['lifeos:journal:entries'].items.length === 4 && backup.data['lifeos:journal:notes'].items.length === 2, 'export has 4 entries and 2 notes');

  await page.getByRole('button', { name: '회고 데이터 초기화' }).click();
  await page.getByRole('button', { name: '진짜 전부 지운다' }).click();
  await page.getByRole('heading', { name: '하루 3줄. 매일.' }).waitFor();
  check((await journalKeys(page)).length === 0 && (await dailyOf(page, today)) === null, 'reset removes every journal key and the hub summary');

  await page.getByRole('button', { name: '시작' }).click();
  await tabs(page).getByRole('link', { name: '설정' }).click();
  await page.locator('#import-file').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"lifeos-backup","data":{"lifeos:body:workouts":{"items":[]}}}') });
  await message(page).getByText('회고 앱 백업이 아니다').waitFor();
  check(true, 'import rejects another app backup');
  await page.locator('#import-file').setInputFiles({ name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('not json') });
  await message(page).getByText('JSON 파일이 아니다').waitFor();
  check(true, 'import rejects a non-JSON file');
  await page.locator('#import-file').setInputFiles(file);
  await message(page).getByText('가져오기 완료').waitFor();
  check(await headerScore(page) === '100점' && (await dailyOf(page, today)).score === 100, 'import restores entries and today summary');
}

async function offline(page, context) {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await page.locator('#header-score').waitFor();
  check(await headerScore(page) === '100점', 'app loads offline from the service worker cache');
  await context.setOffline(false);
}

async function noOverflow(page) {
  for (const hash of ['#/today', '#/history', '#/week', '#/notes', '#/stats', '#/settings']) {
    await page.goto(`${page.url().split('#')[0]}${hash}`);
    await page.locator('main > *').first().waitFor();
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (wide) throw new Error(`FAIL: horizontal overflow on ${hash}`);
  }
  check(true, 'no horizontal overflow on any screen at 390px');
}

async function run() {
  const local = process.env.BASE_URL ? null : await serveLocal();
  const base = process.env.BASE_URL ?? local.base;
  process.stdout.write(`# testing ${base}\n`);
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: VIEWPORT, acceptDownloads: true });
  const page = await context.newPage();
  const errors = collectErrors(page);
  try {
    await page.goto(base);
    const today = await page.evaluate(() => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
    await onboarding(page);
    await partialToday(page);
    await pastDays(page, today);
    await fullToday(page, today);
    await dayTrade(page, today);
    await weekly(page);
    await stats(page);
    await notes(page);
    await settingsGoal(page);
    await backupResetRestore(page, today);
    await offline(page, context);
    await noOverflow(page);
    // The two deliberately bad imports log "[journal] import failed"; anything else is a bug.
    const unexpected = errors.filter((e) => !e.startsWith('[journal] import failed'));
    check(unexpected.length === 0, `no unexpected page or console errors${unexpected.length ? `: ${unexpected.join(' | ')}` : ''}`);
  } finally {
    await browser.close();
    local?.close();
  }
}

run().catch((error) => {
  console.error(error.message.split('\n').slice(0, 6).join('\n'));
  process.exitCode = 1;
});
