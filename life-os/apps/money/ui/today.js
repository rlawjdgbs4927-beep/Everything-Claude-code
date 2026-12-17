// 오늘 화면: 오늘 쓸 수 있는 돈, 마감, 고정비 확인, 빠른 기록, 오늘 기록.

import { todayBudgetStatus, periodBudgetStatus } from '../logic/budget.js';
import { formatKoreanDate } from '../logic/dates.js';
import { upcomingFixed } from '../logic/fixed.js';
import { formatWon } from '../logic/format.js';
import { isClosed } from '../logic/score.js';
import { noSpendStreak } from '../logic/streak.js';
import { savedByDropping, waitingItems } from '../logic/wishlist.js';
import {
  closeDay, confirmFixed, loadCloses, loadFixed, loadPendingFixed, loadTxs, loadWishes, reopenDay, scoreOn, skipFixed,
  livingBucket,
} from '../data/repo.js';
import { guard, h, section, showMessage, mount } from './dom.js';
import { entryForm } from './entry.js';
import { tradeCard } from './trade.js';
import { txList } from './tx-list.js';

const UPCOMING_DAYS = 3;

function cashLine(status) {
  const { cash } = status;
  if (!cash) return null;
  const held = cash.unpaidFixed > 0 ? ` − 나갈 고정 지출 ${formatWon(cash.unpaidFixed)}` : '';
  const text = `생활금 잔고 ${formatWon(cash.current)}${held} · 남은 날 하루 ${formatWon(cash.perDay)}`;
  return h('p', { class: `cash-line${status.limitedBy === 'cash' ? ' binding' : ''}` },
    status.limitedBy === 'cash' ? h('strong', { text: '잔고 기준 ' }) : null, text);
}

function emptyWarning(status) {
  if (!status.cash || status.cash.current - status.cash.unpaidFixed > 0) return null;
  return h('p', { class: 'notice warning', text: '생활금에 쓸 돈이 없다. 수입을 기록하거나 다른 칸에서 옮겨라. 잔고가 다르면 자산 탭 "잔액 맞추기".' });
}

function hero(status, period) {
  const over = status.left < 0;
  return h('section', { class: 'hero', 'aria-label': '오늘 예산' },
    h('p', { class: 'hero-label', text: over ? '오늘 예산 초과' : '오늘 쓸 수 있는 돈' }),
    h('p', { class: `hero-value num${over ? ' bad' : ''}` }, formatWon(Math.abs(status.left))),
    h('p', { class: 'hero-sub' },
      `오늘 예산 ${formatWon(status.budget)} · 쓴 돈 ${formatWon(status.spent)} · 이번 달 남은 변동예산 ${formatWon(period.left)} (${period.daysLeft}일)`),
    cashLine(status),
    emptyWarning(status));
}

function stat(label, value, ok) {
  return h('div', { class: `stat${ok === true ? ' ok' : ok === false ? ' bad' : ''}` },
    h('span', { class: 'stat-value num', text: value }), h('span', { class: 'stat-label', text: label }));
}

function coachLine(closed, status) {
  if (status.over) return `예산 ${formatWon(-status.left)} 초과. 남은 날 예산이 줄어든다. 오늘은 더 쓰지 마라.`;
  if (!closed) return '다 적었으면 "오늘 기록 끝"으로 마감해라. 마감해야 50점이 붙는다.';
  return '오늘 끝. 내일도 마감까지 가라.';
}

function closeCard(ctx, closed, status) {
  if (closed) {
    return h('section', { class: 'card close done' },
      h('p', { class: 'close-state', text: '✓ 오늘 마감 완료' }),
      h('button', { type: 'button', class: 'small ghost', text: '마감 취소', onclick: guard(() => { reopenDay(ctx.today); ctx.refresh(); }) }));
  }
  const noSpend = status.spent === 0;
  const close = guard(() => {
    closeDay(ctx.today);
    showMessage(noSpend ? '무지출 마감. 잘했다' : '오늘 마감했다', 'success');
    ctx.refresh();
  });
  return h('section', { class: 'card close' },
    h('p', { class: 'hint', text: '마감은 오늘 23:59까지. 지난 날은 마감할 수 없다.' }),
    h('button', { type: 'button', class: 'primary', onclick: close, text: noSpend ? '무지출로 마감' : '오늘 기록 끝' }));
}

function fixedCards(ctx) {
  const pending = loadPendingFixed(ctx.today);
  const upcoming = upcomingFixed(loadFixed(), ctx.today, UPCOMING_DAYS);
  if (!pending.length && !upcoming.length) return null;
  const rows = pending.map(({ fixed, dueDate, daysLate }) => h('li', { class: 'fixed-row' },
    h('div', {},
      h('strong', { text: fixed.name }), ' ', h('span', { class: 'num', text: formatWon(fixed.amount) }),
      h('p', { class: 'hint', text: `${formatKoreanDate(dueDate)} 결제${daysLate > 0 ? ` · ${daysLate}일 지남` : ' · 오늘'}` })),
    h('div', { class: 'button-row' },
      h('button', { type: 'button', class: 'small accent', text: '결제 확인', onclick: guard(() => { confirmFixed(fixed.id, dueDate, ctx.today); showMessage(`${fixed.name} 결제 기록했다`, 'success'); ctx.refresh(); }) }),
      h('button', { type: 'button', class: 'small ghost', text: '이번엔 안 나감', onclick: guard(() => { skipFixed(fixed.id, dueDate); ctx.refresh(); }) }))));
  const soon = upcoming.map(({ fixed, dueDate }) => h('li', { class: 'hint', text: `${formatKoreanDate(dueDate)} ${fixed.name} ${formatWon(fixed.amount)} 나간다` }));
  return section('고정비 결제', h('ul', { class: 'plain-list' }, rows, soon));
}

function fixedBanner(ctx) {
  const fixed = loadFixed();
  const next = upcomingFixed(fixed, ctx.today, 31)[0];
  return h('a', { class: 'banner', href: '#/fixed' },
    `고정 지출 ${fixed.length}건`,
    next ? ` · 다음 ${formatKoreanDate(next.dueDate)} ${next.fixed.name}` : ' · 추가하기', ' →');
}

function wishBanner(ctx) {
  const wishes = loadWishes();
  const waiting = waitingItems(wishes).length;
  const saved = savedByDropping(wishes);
  return h('a', { class: 'banner', href: '#/wish' },
    `위시리스트 대기 ${waiting}개`, saved > 0 ? ` · 참아서 아낀 돈 ${formatWon(saved)}` : '', ' →');
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, refresh: () => void}} ctx
 */
export function renderToday(main, ctx) {
  const txs = loadTxs();
  const closes = loadCloses();
  const fixedCosts = loadFixed();
  const status = todayBudgetStatus(txs, ctx.today, ctx.settings, fixedCosts, livingBucket());
  const period = periodBudgetStatus(txs, ctx.today, ctx.settings, fixedCosts);
  const closed = isClosed(ctx.today, closes);
  const streak = noSpendStreak(ctx.today, txs, closes);
  const todays = txs.filter((tx) => tx.date === ctx.today).reverse();
  mount(main, 
    tradeCard(ctx),
    hero(status, period),
    h('div', { class: 'stat-row' },
      stat('마감', closed ? '완료' : '안 함', closed),
      stat('예산', status.over ? '초과' : '지킴', !status.over),
      stat('무지출 연속', `${streak}일`),
      stat('오늘 점수', `${scoreOn(ctx.today) ?? 0}점`)),
    h('p', { class: `coach${status.over ? ' bad' : ''}`, text: coachLine(closed, status) }),
    fixedCards(ctx),
    entryForm(ctx),
    closeCard(ctx, closed, status),
    fixedBanner(ctx),
    wishBanner(ctx),
    section('오늘 기록', todays.length ? txList(todays) : h('p', { class: 'hint', text: '아직 없다. 쓴 돈은 바로 적어라.' })),
  );
}
