// Browser smoke test (SPEC 10): first run → one record → score, then every screen.
// Run: node apps/money/e2e/smoke.mjs  (screenshots go to $SHOT_DIR or the OS temp dir)

import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check, chromium, collectErrors, serveLocal } from './lib.mjs';

const SHOT_DIR = process.env.SHOT_DIR ?? tmpdir();
const shot = (page, name) => page.screenshot({ path: join(SHOT_DIR, `money-${name}.png`), fullPage: true });

async function onboard(page) {
  check(await page.getByRole('heading', { name: '돈 관리 시작' }).isVisible(), 'onboarding shows on first run');
  await page.fill('#ob-budget', '31');
  await page.fill('#ob-living', '15');
  await page.fill('#ob-emergency', '30');
  await page.fill('#ob-invest', '50');
  await shot(page, '0-onboarding');
  await page.getByRole('button', { name: '시작' }).click();
  check(await page.getByText('오늘 쓸 수 있는 돈').isVisible(), 'today screen after onboarding');
}

async function recordExpense(page) {
  // 3 taps: amount field (+ typing), category chip, save.
  await page.fill('#entry-amount', '0.65');
  await page.getByRole('button', { name: '식비', exact: true }).click();
  await page.getByRole('button', { name: '필요로 저장' }).click();
  check(await page.locator('.tx-list').getByText('식비').isVisible(), 'expense appears in today list');
  check((await page.textContent('#header-score')) === '50점', 'open day with spend in budget = 50점');
  await page.getByRole('button', { name: '오늘 기록 끝' }).click();
  check((await page.textContent('#header-score')) === '100점', 'closing the day = 100점');
  const daily = await page.evaluate(() => JSON.parse(localStorage.getItem('lifeos:money:daily')));
  const [day] = Object.values(daily.days);
  check(day.score === 100 && day.metrics.spentWon === 6500, 'hub summary written via writeDaily');
  await shot(page, '1-today');
}

async function wishAndFixed(page) {
  await page.getByRole('link', { name: /위시리스트/ }).click();
  await page.waitForSelector('#wish-name');
  await page.fill('#wish-name', '무선 이어폰');
  await page.fill('#wish-price', '18.9');
  await page.getByRole('button', { name: '위시리스트에 올리기' }).click();
  check(await page.getByRole('button', { name: '대기 중' }).isDisabled(), 'wish cannot be bought before the wait');
  await page.getByRole('button', { name: '안 산다' }).click();
  check(await page.locator('.hero-value').textContent() === '18.9만원', 'dropped wish counts as saved');
  await shot(page, '2-wish');

  await page.click('a[data-tab="today"]');
  await page.waitForSelector('.hero-label');
  await page.getByRole('link', { name: /고정 지출/ }).click();
  await page.waitForSelector('#fx-name');
  await page.fill('#fx-name', '넷플릭스');
  await page.fill('#fx-amount', '1.35');
  const today = await page.evaluate(() => new Date().getDate());
  await page.fill('#fx-day', String(today));
  await page.getByRole('button', { name: '고정 지출 추가', exact: true }).click();
  check((await page.locator('.hero-value').textContent()) === '1.35만원', 'fixed screen shows this month total');
  await page.click('a[data-tab="today"]');
  await page.waitForSelector('.hero-label');
  await page.getByRole('button', { name: '결제 확인' }).click();
  check(await page.locator('.tx-list').getByText('고정비').first().isVisible(), 'fixed cost confirmed with one tap');
}

async function assets(page) {
  await page.click('a[data-tab="assets"]');
  await page.waitForSelector('.bucket.living');
  const total = await page.locator('.hero-value').textContent();
  check(total === '93만원', `total assets ${total}`);
  await page.locator('.bucket.living').getByText('잔액 맞추기').click();
  await page.fill('.bucket.living input', '12.9');
  await page.locator('.bucket.living').getByRole('button', { name: '저장' }).click();
  check(await page.locator('.bucket.living .bucket-value').textContent() === '12.9만원', 'reconcile sets living balance');
  await page.locator('.bucket.invest').getByText('평가액 입력').click();
  await page.fill('.bucket.invest input', '54');
  await page.locator('.bucket.invest').getByRole('button', { name: '저장' }).click();
  check(await page.locator('.bucket.invest').getByText('+8%').isVisible(), 'investment return shown');
  await page.locator('.bucket.invest summary', { hasText: '잔액 맞추기' }).click();
  await page.fill('.bucket.invest input[id^="rec-"]', '45');
  await page.locator('.bucket.invest details[open]').getByRole('button', { name: '저장' }).click();
  await page.waitForSelector('.bucket.invest');
  check(await page.locator('.bucket.invest').getByText('45만원').first().isVisible(), '투자금 잔액 맞추기 sets the principal');
  check(await page.locator('.bucket.invest').getByText('+20%').isVisible(), 'return recomputed from the corrected principal');
  await shot(page, '3-assets');
}

async function main() {
  const server = await serveLocal();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const errors = collectErrors(page);
    await page.goto(server.base);
    await onboard(page);
    await recordExpense(page);
    await wishAndFixed(page);
    await assets(page);
    for (const tab of ['history', 'stats', 'settings']) {
      await page.click(`a[data-tab="${tab}"]`);
      await page.waitForTimeout(100);
      await shot(page, `4-${tab}`);
      if (tab === 'stats') check(await page.locator('.chart').count() >= 2, 'stats charts render');
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    check(!overflow, 'no horizontal overflow at 390px');
    check(errors.length === 0, `no console/page errors ${errors.join(' | ')}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
