// Full browser test: every screen and flow beyond the smoke test.
// Run: node apps/money/e2e/full.mjs

import { check, chromium, collectErrors, serveLocal } from './lib.mjs';

const HOUR = 3600e3;
const text = (page, sel) => page.locator(sel).first().textContent();
const go = async (page, tab, ready) => { await page.click(`a[data-tab="${tab}"]`); await page.waitForSelector(ready); };
const lastMessage = (page) => page.textContent('#message');

async function onboard(page, startDay = '1') {
  await page.getByRole('button', { name: '시작' }).click();
  check((await lastMessage(page)).includes('월 예산'), 'onboarding refuses empty budget');
  await page.fill('#ob-budget', '30');
  await page.selectOption('select', startDay);
  await page.fill('#ob-living', '10');
  await page.fill('#ob-emergency', '5');
  await page.getByRole('button', { name: '시작' }).click();
  await page.waitForSelector('.hero-label');
}

async function entryFlows(page) {
  await page.getByRole('button', { name: '필요로 저장' }).click();
  check((await lastMessage(page)).includes('금액'), 'save without amount is refused with a message');
  await page.fill('#entry-amount', '0.3');
  await page.getByRole('button', { name: '욕구로 저장' }).click();
  check((await lastMessage(page)).includes('카테고리'), 'save without category is refused');
  await page.getByRole('button', { name: '카페·간식' }).click();
  await page.getByRole('button', { name: '욕구로 저장' }).click();
  check(await page.locator('.tx-list .tag.want').isVisible(), 'want expense tagged 욕구');

  await page.getByRole('button', { name: '수입', exact: true }).click();
  await page.fill('#entry-amount', '5');
  await page.getByRole('button', { name: '알바' }).click();
  await page.getByRole('button', { name: '수입 저장' }).click();
  check(await page.locator('.tx-row.in').isVisible(), 'income recorded');

  await page.getByRole('button', { name: '칸 옮기기' }).click();
  await page.fill('#entry-amount', '1');
  const selects = page.locator('.entry select');
  await selects.nth(0).selectOption({ label: '비상금' });
  await selects.nth(1).selectOption({ label: '생활금' });
  await page.getByRole('button', { name: '옮기기', exact: true }).click();
  check((await lastMessage(page)).includes('이유'), 'emergency withdrawal needs a reason');
  await page.fill('#entry-reason', '병원비');
  await page.getByRole('button', { name: '옮기기', exact: true }).click();
  check(await page.locator('.tx-row.move').isVisible(), 'transfer recorded');

  await page.getByRole('button', { name: '지출', exact: true }).click();
  await page.fill('#entry-amount', '0.1');
  await page.getByText('다른 날짜에 기록').click();
  const yesterday = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  await page.fill('#entry-date', yesterday);
  await page.getByRole('button', { name: '교통' }).click();
  await page.getByRole('button', { name: '필요로 저장' }).click();
  const daily = await page.evaluate(() => JSON.parse(localStorage.getItem('lifeos:money:daily')).days);
  check(Boolean(daily[yesterday]), 'past-date record writes that day summary');
  return yesterday;
}

async function closeFlow(page) {
  check((await text(page, '#header-score')) === '50점', 'spent within budget, not closed = 50점');
  await page.getByRole('button', { name: '오늘 기록 끝' }).click();
  check((await text(page, '#header-score')) === '100점', 'closed = 100점');
  await page.getByRole('button', { name: '마감 취소' }).click();
  check((await text(page, '#header-score')) === '50점', 'reopen drops to 50점');
  await page.getByRole('button', { name: '오늘 기록 끝' }).click();
}

async function historyFlows(page) {
  await go(page, 'history', '.period-nav');
  check(await page.getByRole('button', { name: '다음 달' }).isDisabled(), 'cannot browse future periods');
  await page.fill('#tx-search', '병원');
  check((await page.locator('.tx-row').count()) === 1, 'search finds by reason');
  await page.fill('#tx-search', '');
  await page.locator('.tx-row', { hasText: '카페·간식' }).click();
  await page.waitForSelector('#edit-amount');
  await page.fill('#edit-amount', '0.45');
  await page.locator('select').nth(1).selectOption('need');
  await page.getByRole('button', { name: '저장' }).click();
  await page.waitForSelector('.period-nav');
  check(await page.locator('.tx-row', { hasText: '카페·간식' }).getByText('-0.45만원').isVisible(), 'edit changes amount');
  check((await page.locator('.tag.want').count()) === 0, 'edit changes need/want');
  await page.locator('.tx-row', { hasText: '교통' }).click();
  await page.waitForSelector('#edit-amount');
  const del = page.getByRole('button', { name: '삭제' });
  await del.click();
  check(await page.getByRole('button', { name: /정말 삭제/ }).isVisible(), 'delete needs a second tap');
  await page.getByRole('button', { name: /정말 삭제/ }).click();
  await page.waitForSelector('.period-nav');
  check((await page.locator('.tx-row', { hasText: '교통' }).count()) === 0, 'delete removes record');
}

async function wishBuyFlow(page) {
  await page.goto(`${page.url().split('#')[0]}#/wish`);
  await page.waitForSelector('#wish-name');
  await page.fill('#wish-name', '키보드');
  await page.fill('#wish-price', '8.9');
  await page.getByRole('button', { name: '위시리스트에 올리기' }).click();
  await page.evaluate((hour) => {
    const key = 'lifeos:money:wishlist';
    const data = JSON.parse(localStorage.getItem(key));
    data.items = data.items.map((w) => ({ ...w, addedAt: w.addedAt - 25 * hour }));
    localStorage.setItem(key, JSON.stringify(data));
  }, HOUR);
  await page.reload();
  await page.waitForSelector('#wish-name');
  await page.getByRole('button', { name: '산다', exact: true }).click();
  check((await lastMessage(page)).includes('샀다'), 'wish can be bought after the wait');
  check(await page.locator('.tag.want', { hasText: '샀다' }).isVisible(), 'bought wish listed');
}

async function assetsFlows(page) {
  await go(page, 'assets', '.bucket.living');
  await page.getByText('+ 저축 칸 추가').click();
  await page.fill('#bucket-name', '여행');
  await page.fill('#bucket-target', '60');
  await page.getByRole('button', { name: '칸 만들기' }).click();
  await page.waitForSelector('.bucket.saving');
  check(await page.locator('.bucket.saving .progress').isVisible(), 'saving bucket shows goal progress');
  const width = await page.locator('.bucket.saving .progress-fill').evaluate((el) => el.style.transform);
  check(width === 'scaleX(0)', 'progress uses CSSOM transform (CSP safe)');
  await page.locator('.bucket.saving summary', { hasText: '이름' }).click();
  await page.fill('.bucket.saving input[id^="name-"]', '여름 여행');
  await page.locator('.bucket.saving').getByRole('button', { name: '저장' }).first().click();
  await page.waitForSelector('.bucket.saving');
  check((await page.locator('.bucket.saving .bucket-name').textContent()) === '여름 여행', 'bucket renamed inline');
  await page.locator('.bucket.saving').getByRole('button', { name: '지우기' }).click();
  await page.locator('.bucket.saving').getByRole('button', { name: '정말 지운다?' }).click();
  await page.waitForTimeout(100);
  check((await page.locator('.bucket.saving').count()) === 0, 'empty saving bucket can be removed');
}

async function onceFixedFlow(page) {
  await page.goto(`${page.url().split('#')[0]}#/fixed`);
  await page.waitForSelector('#fx-name');
  await page.getByRole('button', { name: '특정 날짜 한 번' }).click();
  await page.fill('#fx-name', '콘서트');
  await page.fill('#fx-amount', '9.9');
  const inThree = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 3); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  await page.fill('#fx-date', inThree);
  await page.getByRole('button', { name: '고정 지출 추가', exact: true }).click();
  check(await page.locator('.fixed-row', { hasText: '콘서트' }).getByText('한 번').isVisible(), 'one-time fixed cost listed with its date');
  await page.goto(`${page.url().split('#')[0]}#/today`);
  await page.waitForSelector('.hero-label');
  check(await page.getByText(/콘서트 9.9만원 나간다/).isVisible(), 'upcoming one-time cost shown on today');
  check(await page.getByRole('link', { name: /다음 .* 콘서트/ }).isVisible(), 'today banner names the next fixed cost');
}

async function tradeBanFlow(page) {
  await page.goto(`${page.url().split('#')[0]}#/today`);
  await page.waitForSelector('.hero-label');
  await page.getByText('단타 금지 모드 켜기').click();
  await page.fill('#trade-loss', '300');
  await page.getByRole('button', { name: '오늘부터 단타 끊는다' }).click();
  check(await page.locator('.trade-count').getByText('0').isVisible(), 'ban card shows day 0');
  check((await page.locator('.trade-line').textContent()).length > 5, 'ban card shows a warning line');
  await page.getByRole('button', { name: '칸 옮기기' }).click();
  await page.fill('#entry-amount', '1');
  await page.locator('.entry select').nth(1).selectOption({ label: '투자금' });
  await page.getByRole('button', { name: '옮기기', exact: true }).click();
  check(await page.getByRole('button', { name: /단타 자금 아니지/ }).isVisible(), 'moving money into 투자금 asks twice');
  await page.getByRole('button', { name: /단타 자금 아니지/ }).click();
  await page.waitForSelector('.trade');
  await page.getByRole('button', { name: '오늘 단타 쳤다' }).click();
  await page.getByRole('button', { name: /진짜 쳤냐/ }).click();
  check(await page.locator('.trade.broke').isVisible(), 'relapse recorded honestly');
  check((await lastMessage(page)).includes('1336'), 'relapse message points to the helpline');
  await page.screenshot({ path: `${process.env.SHOT_DIR ?? '/tmp'}/money-trade.png`, fullPage: false });
}

async function settingsFlows(page) {
  await go(page, 'settings', '#set-budget');
  await page.fill('#new-cat', '데이트');
  await page.getByRole('button', { name: '추가', exact: true }).click();
  check(await page.locator('.chip.static', { hasText: '데이트' }).isVisible(), 'category added');
  await page.getByRole('button', { name: '데이트 삭제' }).click();
  check((await page.locator('.chip.static', { hasText: '데이트' }).count()) === 0, 'category removed');
  await page.fill('#set-budget', 'abc');
  await page.getByRole('button', { name: '저장', exact: true }).click();
  check((await lastMessage(page)).includes('월 예산'), 'bad budget refused');
  await page.fill('#set-budget', '40');
  await page.getByRole('button', { name: '저장', exact: true }).click();
  check((await page.inputValue('#set-budget')) === '40', 'budget saved in 만원');

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '돈 앱 데이터 내보내기' }).click()]);
  const backup = JSON.parse(await (await download.createReadStream()).toArray().then((c) => Buffer.concat(c).toString()));
  check(Object.keys(backup.data).every((k) => k.startsWith('lifeos:money:')), 'export contains only money data');

  await page.setInputFiles('#import-file', { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"x"}') });
  await page.waitForTimeout(150);
  check((await lastMessage(page)).includes('가져오기 실패'), 'invalid import refused');

  await page.evaluate(() => localStorage.setItem('lifeos:body:workouts', '{"items":[1]}'));
  await page.getByRole('button', { name: '돈 앱 데이터 초기화' }).click();
  await page.getByRole('button', { name: /정말/ }).click();
  await page.waitForSelector('#ob-budget');
  check(await page.evaluate(() => localStorage.getItem('lifeos:body:workouts') !== null), 'reset keeps other apps');

  await page.setInputFiles('#ob-budget', []).catch(() => {});
  return backup;
}

async function restore(page, backup) {
  await page.evaluate((b) => { Object.entries(b.data).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); }, backup);
  await page.reload();
  await page.waitForSelector('.hero-label');
  check((await page.locator('.tx-list .tx-row').count()) >= 3, 'restored backup shows records again');
}

async function zeroBalance(page) {
  await go(page, 'assets', '.bucket.living');
  await page.locator('.bucket.living summary', { hasText: '잔액 맞추기' }).click();
  await page.fill('.bucket.living input[id^="rec-"]', '0');
  await page.locator('.bucket.living details[open]').getByRole('button', { name: '저장' }).click();
  await go(page, 'today', '.stat-row');
  const label = await page.locator('.hero-label').textContent();
  const value = await page.locator('.hero-value').textContent();
  check(value === '0만원' || label === '오늘 예산 초과', `balance 0 -> nothing left to spend (${label} ${value})`);
  check(await page.locator('.hero .notice', { hasText: '쓸 돈이 없다' }).isVisible(), 'empty balance warning shown');
  check(await page.locator('.cash-line.binding').isVisible(), 'shows the balance is the limit');
  await page.getByRole('button', { name: '수입', exact: true }).click();
  await page.fill('#entry-amount', '15');
  await page.getByRole('button', { name: '용돈' }).click();
  await page.getByRole('button', { name: '수입 저장' }).click();
  check((await page.locator('.cash-line').textContent()).includes('생활금 잔고 15만원'), 'income updates the balance at once');
}

async function layout(page) {
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 800 });
    for (const [tab, ready] of [['today', '.hero'], ['history', '.period-nav'], ['assets', '.bucket'], ['stats', '.chart'], ['settings', '#set-budget']]) {
      await go(page, tab, ready);
      const over = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      check(!over, `no horizontal overflow: ${tab} @${width}px`);
    }
  }
  const small = await page.$$eval('button, a, input, select', (els) => els
    .filter((el) => el.offsetParent && !el.closest('.chip.static'))
    .map((el) => el.getBoundingClientRect()).filter((r) => r.height < 36).length);
  check(small === 0, 'touch targets are at least 36px (44px for main controls)');
}

async function main() {
  const server = await serveLocal();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
    const errors = collectErrors(page);
    await page.goto(server.base);
    await onboard(page);
    await entryFlows(page);
    await closeFlow(page);
    await historyFlows(page);
    await wishBuyFlow(page);
    await assetsFlows(page);
    await onceFixedFlow(page);
    await tradeBanFlow(page);
    const backup = await settingsFlows(page);
    await restore(page, backup);
    await zeroBalance(page);
    await layout(page);

    const page25 = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors25 = collectErrors(page25);
    await page25.goto(server.base);
    await page25.evaluate(() => localStorage.clear());
    await page25.reload();
    await onboard(page25, '25');
    await go(page25, 'stats', '.chart');
    const title = await page25.locator('.period-title').textContent();
    check(/^\d+\.25 ~ \d+\.24$/.test(title), `payday 25 period shown as ${title}`);
    check(errors.length + errors25.length === 0, `no console/page errors ${[...errors, ...errors25].join(' | ')}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
