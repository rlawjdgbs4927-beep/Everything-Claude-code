// Persistence test: goals, tasks, logs and projects survive reload, a full browser restart,
// backup → reset → import, and the app opens offline from the service worker cache.
// Run from life-os/:
//   node apps/career/e2e/persist.mjs                                     (local server)
//   BASE_URL=https://…/life-os/apps/career/ node apps/career/e2e/persist.mjs   (deployed site)
// Uses a throwaway browser profile, so it never touches real user data.

import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check, chromium, collectErrors, serveLocal } from './lib.mjs';

const TODAY = '2026-12-17';
const OPTIONS = { viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' };

const tabs = (page) => page.getByRole('navigation', { name: '화면 이동' });
const headerScore = async (page) => (await page.locator('#header-score').textContent()).trim();
const careerKeys = (page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('lifeos:career:')).sort());

async function open(profileDir, base) {
  const context = await chromium.launchPersistentContext(profileDir, OPTIONS);
  const page = context.pages()[0] ?? await context.newPage();
  await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00+09:00`));
  const errors = collectErrors(page);
  await page.goto(base);
  return { context, page, errors };
}

async function recordEverything(page) {
  await page.getByLabel('5년 뒤 나는').fill('연봉 6천 백엔드 개발자');
  await page.getByLabel(/2027년 안에 반드시 이룰 것/).fill('첫 인턴');
  await page.getByRole('button', { name: '시작' }).click();
  await page.locator('.goal-node.h-y1').getByRole('link', { name: '+ 분기 목표' }).click();
  await page.getByLabel('분기 목표').fill('필기 합격 준비');
  await page.getByLabel('핵심 결과 1').fill('기출 회독');
  await page.locator('input[name="kr-target-0"]').fill('5');
  await page.locator('input[name="kr-unit-0"]').fill('회');
  await page.getByRole('button', { name: '저장' }).click();
  await page.locator('.goal-node.h-quarter').waitFor();

  await tabs(page).getByRole('link', { name: '오늘' }).click();
  await page.getByLabel('할 일', { exact: true }).fill('2023년 기출 1회독');
  await page.getByRole('button', { name: '추가', exact: true }).click();
  await page.getByRole('button', { name: '2023년 기출 1회독 자세히 기록' }).click();
  await page.getByLabel('무엇을 했나 (선택)').fill('오답 12개 정리');
  await page.getByLabel('핵심 결과에 반영 (선택)').selectOption({ index: 1 });
  await page.getByRole('button', { name: '진척 저장' }).click();
  await page.getByText('오답 12개 정리').waitFor();

  await tabs(page).getByRole('link', { name: '포트폴리오' }).click();
  await page.getByRole('link', { name: '+ 프로젝트 추가' }).click();
  await page.getByLabel('프로젝트 이름').fill('취업용 포트폴리오 사이트');
  await page.getByLabel(/링크/).fill('https://github.com/example/portfolio');
  await page.getByLabel(/결과물 체크리스트/).fill('README 작성\n배포');
  await page.getByRole('button', { name: '저장' }).click();
  await page.locator('[data-project]').getByRole('button', { name: 'README 작성' }).click();
  await page.locator('[data-deliverable][aria-pressed="true"]').waitFor();
  await tabs(page).getByRole('link', { name: '오늘' }).click();
  return headerScore(page);
}

async function verify(page, expectedScore, label) {
  await page.getByRole('region', { name: '오늘 점수' }).waitFor();
  check(await headerScore(page) === expectedScore, `${label}: score ${expectedScore} kept`);
  await page.getByText('오답 12개 정리').waitFor({ timeout: 5000 });
  check(true, `${label}: task + progress log with note kept`);
  await tabs(page).getByRole('link', { name: '목표' }).click();
  check((await page.locator('.vision-text').textContent()) === '연봉 6천 백엔드 개발자', `${label}: vision kept`);
  check((await page.locator('.goal-node.h-quarter .kr-head').first().textContent()).includes('1/5회'), `${label}: goal ladder + key result 1/5 kept`);
  await tabs(page).getByRole('link', { name: '포트폴리오' }).click();
  check((await page.locator('[data-project] .deliverables .kr-head').textContent()).includes('1/2'), `${label}: project + checked deliverable kept`);
  await tabs(page).getByRole('link', { name: '오늘' }).click();
}

async function backupRoundTrip(page, expectedScore) {
  await tabs(page).getByRole('link', { name: '설정' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '내보내기' }).click()]);
  const file = await download.path();
  const backup = JSON.parse(await readFile(file, 'utf8'));
  check(backup.format === 'lifeos-backup' && Object.keys(backup.data).every((k) => k.startsWith('lifeos:career:')), 'export holds career keys only');
  await page.getByRole('button', { name: '데이터 초기화' }).click();
  await page.getByRole('button', { name: '한 번 더 누르면 진로 기록 전부 지운다' }).click();
  await page.getByRole('heading', { name: '진로 설계 시작' }).waitFor();
  check((await careerKeys(page)).length === 0, 'reset removes every career key');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByText('백업 가져오기', { exact: true }).click()]);
  await chooser.setFiles(file);
  await page.getByText(/가져오기 완료/).waitFor();
  check(await page.locator('#tabbar').isVisible(), 'import from onboarding restores everything and skips onboarding');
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
  const profileDir = await mkdtemp(join(tmpdir(), 'career-persist-'));
  process.stdout.write(`# target ${base}\n`);
  let context = null;
  try {
    let page;
    let errors;
    ({ context, page, errors } = await open(profileDir, base));
    const score = await recordEverything(page);
    check(score === '100점', `records give a score (${score})`);
    check((await careerKeys(page)).length >= 6, 'records stored under lifeos:career:*');

    await page.reload();
    await verify(page, score, 'after reload');

    await context.close(); // full browser restart, same profile
    ({ context, page, errors } = await open(profileDir, base));
    await verify(page, score, 'after browser restart');
    const daily = await page.evaluate((d) => JSON.parse(localStorage.getItem('lifeos:career:daily')).days[d], TODAY);
    check(`${daily.score}점` === score && daily.metrics.minutes === 30, 'hub summary kept');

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
