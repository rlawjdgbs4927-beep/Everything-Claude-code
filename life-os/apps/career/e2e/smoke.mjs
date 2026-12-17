// Browser smoke test (SPEC 10): 390×844, first run → goals → one log → score reaches the hub summary.
// Run from life-os/: node apps/career/e2e/smoke.mjs [screenshotDir]
// Not picked up by `npm test` (no .test in the name). The clock is pinned to 2026-12-17 10:00 KST.

import { join } from 'node:path';
import { check, chromium, collectErrors, serveLocal } from './lib.mjs';

const OUT = process.argv[2] ?? null;
const TODAY = '2026-12-17';

async function shot(page, name) {
  if (OUT) await page.screenshot({ path: join(OUT, `career-${name}.png`), fullPage: true });
}

const daily = (page) => page.evaluate((d) => JSON.parse(localStorage.getItem('lifeos:career:daily') ?? '{"days":{}}').days[d] ?? null, TODAY);
const headerScore = async (page) => (await page.locator('#header-score').textContent()).trim();

async function seedKnowledgeCert(page) {
  await page.evaluate(() => {
    const now = new Date().toISOString();
    const cert = { id: 'cert-1', date: '2026-12-01', createdAt: now, updatedAt: now, name: '정보처리기사', subject: '정처기', issuer: '산업인력공단', status: 'preparing', examDate: '2027-03-07', targetHours: 100 };
    localStorage.setItem('lifeos:knowledge:certs', JSON.stringify({ schemaVersion: 1, items: [cert] }));
    localStorage.setItem('lifeos:knowledge:sessions', JSON.stringify({ schemaVersion: 1, items: [{ id: 's1', date: '2026-12-10', subject: '정처기', minutes: 600 }] }));
  });
}

async function onboarding(page) {
  await page.getByRole('heading', { name: '진로 설계 시작' }).waitFor();
  check(await page.locator('#tabbar').isHidden(), 'onboarding hides the tab bar');
  check((await page.locator('.profile-line').textContent()).includes('182cm · 19세'), 'profile shows age from birth year');
  await shot(page, '0-onboarding');
  await page.getByLabel('5년 뒤 나는').fill('연봉 6천 백엔드 개발자');
  await page.getByLabel(/2027년 안에 반드시 이룰 것/).fill('정보처리기사 + 첫 인턴');
  await page.getByRole('button', { name: '시작' }).click();
  await page.getByRole('region', { name: '5년 비전' }).waitFor();
  check((await page.locator('.vision-text').textContent()) === '연봉 6천 백엔드 개발자', 'vision shown on goals');
  check(await page.locator('.goal-node.h-y5 .goal-node.h-y1').count() === 1, '1-year goal nested under the 5-year goal');
}

async function quarterGoal(page) {
  await page.locator('.goal-node.h-y1').getByRole('link', { name: '+ 분기 목표' }).click();
  await page.getByLabel('분기 목표').fill('필기 합격 준비');
  await page.getByLabel('핵심 결과 1').fill('기출 회독');
  await page.locator('input[name="kr-target-0"]').fill('5');
  await page.locator('input[name="kr-unit-0"]').fill('회');
  await page.getByLabel(/정보처리기사 · D-80/).check();
  await shot(page, '1-goal-form');
  await page.getByRole('button', { name: '저장' }).click();
  const q = page.locator('.goal-node.h-quarter');
  await q.waitFor();
  check((await q.locator('.kr-head').first().textContent()).includes('0/5회'), 'key result listed with 0/5');
  check(await q.locator('.badge', { hasText: '정보처리기사 D-80' }).count() === 1, 'linked knowledge cert shows D-day');
  check((await page.locator('.cert').textContent()).includes('10%'), 'knowledge study hours vs target (10h of 100h)');
  await shot(page, '2-goals');
}

async function todayFlow(page, tabs) {
  await tabs.getByRole('link', { name: '오늘' }).click();
  await page.getByRole('region', { name: '오늘 점수' }).waitFor();
  check((await page.locator('.big').textContent()) === '0', 'score 0 before any progress');
  await page.getByLabel('할 일', { exact: true }).fill('2023년 기출 1회독');
  await page.getByLabel('자격증').selectOption({ label: '정보처리기사' });
  await page.getByRole('button', { name: '추가', exact: true }).click();
  await page.getByText('2023년 기출 1회독').waitFor();
  check(await daily(page) === null, 'adding a task alone writes no summary');

  await page.getByRole('button', { name: '2023년 기출 1회독 30분 진척 기록' }).click();
  await page.getByText('100점').first().waitFor();
  const day = await daily(page);
  check(day.score === 100 && day.metrics.minutes === 30 && day.metrics.focusMet === 1, `one tap: 60 + 25 + 15 = ${day.score}`);
  check(await headerScore(page) === '100점', 'header shows today score');
  check(await page.evaluate(() => document.activeElement?.classList.contains('quick-log')), 'focus stays on the quick button');

  await page.getByRole('button', { name: '2023년 기출 1회독 자세히 기록' }).click();
  await page.getByRole('button', { name: '15분' }).click();
  await page.getByLabel('무엇을 했나 (선택)').fill('오답 12개 정리');
  await page.getByLabel('핵심 결과에 반영 (선택)').selectOption({ index: 1 });
  await page.getByRole('button', { name: '진척 저장' }).click();
  await page.getByText('오답 12개 정리').waitFor();
  check((await daily(page)).metrics.minutes === 45, 'detailed log adds 15 minutes');
  await shot(page, '3-today');
}

async function portfolio(page, tabs) {
  await tabs.getByRole('link', { name: '포트폴리오' }).click();
  await page.getByRole('link', { name: '+ 프로젝트 추가' }).click();
  await page.getByLabel('프로젝트 이름').fill('취업용 포트폴리오 사이트');
  await page.getByLabel(/링크/).fill('javascript:alert(1)');
  await page.getByRole('button', { name: '저장' }).click();
  await page.getByText('링크는 http:// 또는 https:// 주소').waitFor();
  check(true, 'unsafe link rejected');
  await page.getByLabel(/링크/).fill('https://github.com/example/portfolio');
  await page.getByLabel(/결과물 체크리스트/).fill('README 작성\n배포');
  await page.getByRole('button', { name: '저장' }).click();
  const card = page.locator('[data-project]');
  await card.waitFor();
  await card.getByRole('button', { name: 'README 작성' }).click();
  await page.locator('[data-deliverable][aria-pressed="true"]').waitFor();
  check((await card.locator('.deliverables .kr-head').textContent()).includes('1/2'), 'deliverable checked 1/2');
  await shot(page, '4-portfolio');
}

async function run() {
  const { base, close } = await serveLocal();
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00+09:00`));
  const errors = collectErrors(page);
  const tabs = page.getByRole('navigation', { name: '화면 이동' });
  try {
    await page.goto(base);
    await seedKnowledgeCert(page);
    await page.reload();
    await onboarding(page);
    await quarterGoal(page);
    await todayFlow(page, tabs);
    await portfolio(page, tabs);
    await tabs.getByRole('link', { name: '기록' }).click();
    check((await page.locator('.heat-cell.now').getAttribute('aria-label')).includes('45분'), 'heat map shows today 45분');
    await shot(page, '5-stats');
    await tabs.getByRole('link', { name: '설정' }).click();
    await page.getByRole('region', { name: 'Life OS 앱 목록' }).waitFor();
    await shot(page, '6-settings');
    // guard() logs the deliberately rejected javascript: link; anything else is a real error.
    const unexpected = errors.filter((e) => !e.includes('링크는 http:// 또는 https:// 주소'));
    check(unexpected.length === 0, `no page/CSP errors ${unexpected.join(' | ')}`);
  } finally {
    await browser.close();
    close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
