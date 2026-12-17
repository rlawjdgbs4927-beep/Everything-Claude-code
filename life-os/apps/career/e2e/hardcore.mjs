// Browser test for the hardcore rules: deadline mode (exam within 30 days) and the quarter review.
// Run from life-os/: node apps/career/e2e/hardcore.mjs [screenshotDir]
// Clock: 2026-12-27 10:00 KST (last week of Q4, exam D-9).

import { join } from 'node:path';
import { check, chromium, collectErrors, serveLocal } from './lib.mjs';

const OUT = process.argv[2] ?? null;
const TODAY = '2026-12-27';

async function seed(page) {
  await page.evaluate(() => {
    const now = new Date().toISOString();
    const rec = (id, fields) => ({ id, date: '2026-12-01', createdAt: now, updatedAt: now, ...fields });
    const put = (key, items) => localStorage.setItem(key, JSON.stringify({ schemaVersion: 1, items }));
    put('lifeos:career:settings', [rec('s', { onboarded: true, vision: '백엔드 개발자', dailyTargetMin: 30, schemaVersion: 1 })]);
    put('lifeos:career:goals', [
      rec('y5', { horizon: 'y5', title: '백엔드 개발자', period: '2031', parentId: null, keyResults: [], certIds: [], status: 'active' }),
      rec('q', { horizon: 'quarter', title: '필기 합격', period: '2026-Q4', parentId: 'y5', keyResults: [{ id: 'kr', title: '기출', target: 4, unit: '회' }], certIds: ['c1'], status: 'active' }),
    ]);
    put('lifeos:career:monthly-tasks', [
      rec('t-cert', { month: '2026-12', title: '실기 요약 노트', goalId: 'q', certId: 'c1', projectId: null, done: false, doneDate: null, carriedFrom: null }),
      rec('t-other', { month: '2026-12', title: '이력서 초안', goalId: 'q', certId: null, projectId: null, done: false, doneDate: null, carriedFrom: null }),
    ]);
    put('lifeos:knowledge:certs', [rec('c1', { name: '정보처리기사', subject: '정처기', status: 'preparing', examDate: '2027-01-05' })]);
  });
}

const daily = (page) => page.evaluate((d) => JSON.parse(localStorage.getItem('lifeos:career:daily') ?? '{"days":{}}').days[d] ?? null, TODAY);

async function deadlineMode(page) {
  await page.getByRole('region', { name: '오늘 점수' }).waitFor();
  check((await page.locator('.hero-kicker').textContent()) === '마감 임박 모드', 'hero switches to deadline mode');
  check((await page.locator('.alert.danger').first().textContent()).includes('정보처리기사 D-9'), 'deadline alert names the cert and D-day');
  await page.getByRole('button', { name: '이력서 초안 30분 진척 기록' }).click();
  await page.waitForFunction((d) => JSON.parse(localStorage.getItem('lifeos:career:daily') ?? '{"days":{}}').days[d], TODAY);
  const other = await daily(page);
  check(other.score === 85 && other.metrics.focusMet === 0 && other.metrics.examDays === 9, `non-cert progress misses focus (${other.score})`);
  check((await page.locator('.coach').textContent()).includes('정보처리기사 D-9. 오늘 그 공부 기록이 없다'), 'coach names the missing cert work');
  await page.getByRole('button', { name: '실기 요약 노트 30분 진척 기록' }).click();
  await page.getByText('오늘 진로 만점').waitFor();
  check((await daily(page)).score === 100, 'cert progress completes the day');
  if (OUT) await page.screenshot({ path: join(OUT, 'career-7-deadline.png'), fullPage: true });
}

async function review(page) {
  await page.getByRole('link', { name: '분기 리뷰' }).click();
  await page.getByRole('heading', { name: '2026년 4분기 리뷰' }).waitFor();
  check(await page.getByRole('button', { name: '다음 분기로', pressed: true }).count() === 1, 'unfinished goal defaults to carry');
  await page.getByLabel('이번 분기에 배운 것 하나').fill('시험 한 달 전엔 실기만');
  if (OUT) await page.screenshot({ path: join(OUT, 'career-8-review.png'), fullPage: true });
  await page.getByRole('button', { name: '리뷰 저장' }).click();
  await page.getByRole('region', { name: '5년 비전' }).waitFor();
  const quarter = page.locator('.goal-node.h-quarter');
  check((await quarter.locator('.goal-period').textContent()) === '2027년 1분기', 'goal carried into 2027 Q1');
  const goals = await page.evaluate(() => JSON.parse(localStorage.getItem('lifeos:career:goals')).items);
  check(goals.find((g) => g.id === 'q').status === 'carried', 'old goal closed as carried');
  check(await page.locator('.alert.solo').count() === 0, 'review prompt gone');
}

async function run() {
  const { base, close } = await serveLocal();
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00+09:00`));
  const errors = collectErrors(page);
  try {
    await page.goto(base);
    await seed(page);
    await page.reload();
    await deadlineMode(page);
    await review(page);
    check(errors.length === 0, `no page/CSP errors ${errors.join(' | ')}`);
  } finally {
    await browser.close();
    close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
