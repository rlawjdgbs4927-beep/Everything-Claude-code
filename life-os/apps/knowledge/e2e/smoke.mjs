// Browser smoke test (SPEC §10): 390×844, first run → records → score reaches the hub summary.
// Run from life-os/: node apps/knowledge/e2e/smoke.mjs [screenshotDir]
// Not picked up by `npm test` (file name has no .test).

import { join } from 'node:path';
import { check, chromium, collectErrors, serveLocal } from './lib.mjs';

const OUT = process.argv[2] ?? null;

async function shot(page, name) {
  if (OUT) await page.screenshot({ path: join(OUT, `knowledge-${name}.png`), fullPage: true });
}

const headerScore = (page) => page.locator('#header-score').textContent();
const daily = (page) => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('lifeos:knowledge:daily')).days)[0]);

async function studyAndTil(page) {
  await page.getByText('직접 입력').click();
  await page.getByLabel('분', { exact: true }).fill('45');
  await page.getByLabel('과목', { exact: true }).fill('영어');
  await page.getByRole('button', { name: '기록', exact: true }).click();
  await page.getByText('영어 45분 기록했다').waitFor();
  check((await headerScore(page)) === '49점', 'manual 45분 → 19 + nothing due 30 = 49점');

  await page.getByRole('textbox', { name: '오늘 배운 것' }).fill('이분 탐색은 정렬된 배열에서만 쓴다');
  await page.getByRole('button', { name: '적기' }).click();
  await page.getByText('이분 탐색은 정렬된 배열에서만 쓴다').waitFor();
  check((await headerScore(page)) === '69점', 'TIL adds 20점');

  check(await page.locator('.to-card').isHidden(), 'to-card form starts hidden');
  await page.getByRole('button', { name: '카드로' }).click();
  await page.getByLabel('뒷면 (답, 비워도 된다)').fill('정렬 안 되면 결과가 틀린다');
  await page.getByRole('button', { name: '카드 만들기' }).click();
  await page.getByText('카드 있음').waitFor();
  check(true, 'TIL turned into a card');
}

async function timer(page) {
  await page.getByLabel('타이머 과목').fill('수학');
  await page.getByRole('button', { name: '타이머 시작' }).click();
  await page.getByText('수학 공부 중').waitFor();
  await page.waitForTimeout(1200);
  check(/00:00:0[1-9]/.test(await page.locator('.timer-clock').textContent()), 'timer clock ticks');
  await shot(page, '1-timer');
  await page.getByRole('button', { name: '정지 · 기록' }).click();
  await page.getByText('1분 미만이라 기록하지 않았다').waitFor();
  check(true, 'short timer run is not recorded');
}

async function cards(page, tabs) {
  await tabs.getByRole('link', { name: '카드' }).click();
  await page.getByLabel('앞면 (질문)').fill('HTTP 304의 뜻?');
  await page.getByLabel('뒷면 (답)').fill('Not Modified');
  await page.getByRole('button', { name: '추가', exact: true }).click();
  await page.getByText('기본에 추가했다').waitFor();
  await shot(page, '2-cards');
  await page.getByRole('link', { name: /복습 시작 · 2장/ }).click();
  for (let i = 0; i < 2; i += 1) {
    check(await page.locator('.review-back').isHidden(), `card ${i + 1}: answer hidden until revealed`);
    await page.getByRole('button', { name: '답 보기' }).click();
    if (i === 0) await shot(page, '3-review');
    await page.getByRole('button', { name: /보통/ }).click();
  }
  await page.getByText('복습 끝').waitFor();
  const day = await daily(page);
  check(day.metrics.reviewed === 2 && day.metrics.dueLeft === 0, 'two new cards reviewed, queue empty');
}

async function books(page, tabs) {
  await tabs.getByRole('link', { name: '책·자격증' }).click();
  await page.getByLabel('제목').fill('코스모스');
  await page.getByLabel('전체 페이지').fill('700');
  await page.getByRole('button', { name: '추가', exact: true }).click();
  await page.getByLabel('지금 페이지').fill('120');
  await page.getByLabel('읽은 시간(분)').fill('30');
  await page.getByRole('button', { name: '기록', exact: true }).click();
  await page.getByText('120쪽 읽었다').waitFor();
  check((await headerScore(page)) === '81점', 'reading 30분 counts as study time (75분 → 31 + 30 + 20)');
  await page.getByText('메모 0개').click();
  await page.getByLabel('메모·밑줄').fill('우리는 별의 먼지로 만들어졌다');
  await page.getByLabel('페이지 (선택)').fill('12');
  await page.getByRole('button', { name: '메모 추가' }).click();
  await page.getByText('p.12 — 우리는 별의 먼지로 만들어졌다').waitFor();
  await page.getByRole('button', { name: '카드로' }).click();
  await page.getByRole('button', { name: '카드 만들기' }).click();
  await page.getByText('카드 있음').waitFor();
  check(true, 'book note turned into a card');
  await shot(page, '4-books');
}

async function certs(page, tabs) {
  await tabs.getByRole('link', { name: '책·자격증' }).click();
  await page.getByRole('navigation', { name: '책·자격증 화면' }).getByRole('link', { name: '자격증' }).click();
  await page.getByLabel('자격증 이름').fill('정보처리기사');
  const exam = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 30); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  await page.getByLabel('시험일 (선택)').fill(exam);
  await page.getByLabel('목표 공부 시간 (시간, 선택)').fill('100');
  await page.getByRole('button', { name: '추가', exact: true }).click();
  await page.getByText('정보처리기사 추가했다').waitFor();
  check((await page.locator('.cert .cert-dday').textContent()) === 'D-30', 'preparing cert shows D-30');
  check(await page.locator('#cert-acquired').isHidden(), 'acquired-only fields hidden while status is 준비 중');
  await page.getByLabel('자격증 이름').fill('TOEIC');
  await page.getByLabel('상태').selectOption('acquired');
  await page.locator('#cert-grade').fill('900점');
  await page.getByRole('button', { name: '추가', exact: true }).click();
  await page.getByText('TOEIC 추가했다').waitFor();
  check((await page.locator('.cert-grade').textContent()) === ' · 900점', 'acquired cert listed with grade');
  await shot(page, '5b-certs');
  await tabs.getByRole('link', { name: '오늘' }).click();
  await page.getByRole('region', { name: '다음 자격증 시험' }).getByText('D-30').waitFor();
  check(true, 'today shows the next exam D-day');
}

async function run() {
  const { base, close } = await serveLocal();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const errors = collectErrors(page);
  const tabs = page.getByRole('navigation', { name: '화면 이동' });
  try {
    await page.goto(base);
    await page.getByRole('heading', { name: '매일 배우고, 매일 복습한다.' }).waitFor();
    await shot(page, '0-onboarding');
    await page.getByRole('button', { name: '시작' }).click();
    await page.getByText('오늘 기록 0건').waitFor();
    check((await headerScore(page)) === '0점', 'no records → 0점');

    await studyAndTil(page);
    await timer(page);
    await cards(page, tabs);
    await tabs.getByRole('link', { name: '오늘' }).click();
    await page.getByRole('region', { name: '학습 시간' }).waitFor();
    await shot(page, '5-today');
    await books(page, tabs);
    await certs(page, tabs);

    const day = await daily(page);
    check(day.score === 81 && day.metrics.studyMin === 75 && day.metrics.tilCount === 1, 'hub summary: 81점, 75분, TIL 1');
    check(/공부 1시간 15분 · 복습 완료 · 배운 것 1개/.test(day.note), 'hub note');

    for (const [tab, name] of [['기록', '6-stats'], ['설정', '7-settings']]) {
      await tabs.getByRole('link', { name: tab }).click();
      await page.waitForTimeout(150);
      await shot(page, name);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      check(!overflow, `no horizontal overflow on ${tab}`);
    }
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
