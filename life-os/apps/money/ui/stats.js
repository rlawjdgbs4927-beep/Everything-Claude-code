// 통계: 7일/30일 지출, 카테고리 비중, 월말 결산, 총자산 추이.

import { dailyBudget } from '../logic/budget.js';
import { assetsAt } from '../logic/buckets.js';
import { formatPeriod, nextPeriod, periodFor, previousPeriod } from '../logic/dates.js';
import { formatPercent, formatSigned, formatWon } from '../logic/format.js';
import { categoryBreakdown, compareSummaries, dailySpendSeries, periodSummary } from '../logic/stats.js';
import { loadBuckets, loadCloses, loadFixed, loadTxs, loadValuations } from '../data/repo.js';
import { h, progressBar, section, mount } from './dom.js';
import { lineChart, spendBars } from './chart.js';

const TREND_PERIODS = 6;
let range = 7;
let viewPeriod = null;

function spendSection(ctx, data, redraw) {
  const points = dailySpendSeries(data.txs, ctx.today, range)
    .map((p) => ({ ...p, budget: dailyBudget(data.txs, p.date, ctx.settings, data.fixed, data.buckets.find((b) => b.kind === 'living') ?? null) }));
  const over = points.filter((p) => p.value > p.budget).length;
  const total = points.reduce((s, p) => s + p.value, 0);
  const toggle = h('div', { class: 'segmented', role: 'group', 'aria-label': '기간' }, [7, 30].map((days) => h('button', {
    type: 'button', 'aria-pressed': String(days === range), text: `${days}일`, onclick: () => { range = days; redraw(); },
  })));
  return section('변동 지출', toggle,
    h('p', { class: 'summary-line' }, h('strong', { class: 'num', text: formatWon(total) }), ` · 하루 평균 ${formatWon(Math.round(total / range))} · 예산 초과 ${over}일`),
    spendBars(points, `최근 ${range}일 지출 막대, 가로선은 그날 예산`),
    h('p', { class: 'hint', text: '빨간 막대 = 그날 예산 초과. 가로선 = 그날 예산.' }));
}

function breakdownList(rows) {
  if (!rows.length) return h('p', { class: 'hint', text: '지출이 없다.' });
  return h('ul', { class: 'bars' }, rows.map((r) => h('li', {},
    h('div', { class: 'bar-head' }, h('span', { text: r.category }), h('span', { class: 'num', text: `${formatWon(r.amount)} · ${formatPercent(r.ratio)}` })),
    progressBar(r.ratio, `${r.category} 비중`))));
}

function delta(value, { goodWhenDown = false } = {}) {
  if (!value) return h('span', { class: 'delta', text: '지난달과 같음' });
  const good = goodWhenDown ? value < 0 : value > 0;
  return h('span', { class: `delta ${good ? 'up' : 'down'}`, text: `지난달 대비 ${formatSigned(value)}` });
}

function settlement(ctx, data, period, redraw) {
  const start = ctx.settings.monthStartDay;
  const cur = periodSummary(data.txs, data.closes, period);
  const prev = periodSummary(data.txs, data.closes, previousPeriod(period, start));
  const diff = compareSummaries(cur, prev);
  const row = (label, value, extra) => h('div', { class: 'kv-row' }, h('dt', { text: label }), h('dd', { class: 'num' }, value, extra ?? ''));
  const nav = h('div', { class: 'period-nav' },
    h('button', { type: 'button', 'aria-label': '이전 달', text: '‹', onclick: () => { viewPeriod = previousPeriod(period, start); redraw(); } }),
    h('p', { class: 'period-title num', text: formatPeriod(period) }),
    h('button', { type: 'button', 'aria-label': '다음 달', text: '›', disabled: period.end >= ctx.today, onclick: () => { viewPeriod = nextPeriod(period, start); redraw(); } }));
  return section('월말 결산', nav,
    h('p', { class: 'settle-big' }, h('span', { class: 'hint', text: '저축률' }),
      cur.savingRate === null
        ? h('span', { class: 'hint', text: '이 달 수입 기록 없음' })
        : h('strong', { class: `num${cur.savingRate < 0 ? ' bad' : ''}`, text: formatPercent(cur.savingRate) })),
    h('dl', { class: 'kv' },
      row('수입', formatWon(cur.income), delta(diff.income)),
      row('지출', formatWon(cur.expense), delta(diff.expense, { goodWhenDown: true })),
      row('  고정비', formatWon(cur.fixed)),
      row('  변동', formatWon(cur.variable)),
      row('남긴 돈', formatSigned(cur.saved)),
      row('욕구 지출', `${formatWon(cur.want)}${cur.wantRatio === null ? '' : ` (${formatPercent(cur.wantRatio)})`}`, delta(diff.want, { goodWhenDown: true })),
      row('무지출 데이', `${cur.noSpendDays}일`),
      row('마감한 날', `${cur.closedDays}일`),
      row('가장 많이 쓴 곳', cur.topCategory ?? '-')),
    h('h3', { class: 'card-sub', text: '카테고리 비중' }),
    breakdownList(categoryBreakdown(data.txs, period)));
}

function assetTrend(ctx, data) {
  const start = ctx.settings.monthStartDay;
  // Only periods since the app was started (the first bucket's creation date).
  const startedOn = data.buckets.reduce((min, b) => (b.date < min ? b.date : min), ctx.today);
  const periods = [periodFor(ctx.today, start)];
  while (periods.length < TREND_PERIODS && previousPeriod(periods[0], start).end >= startedOn) {
    periods.unshift(previousPeriod(periods[0], start));
  }
  const points = periods.map((p) => {
    const at = p.end < ctx.today ? p.end : ctx.today;
    return { label: formatPeriod(p).split(' ~ ')[1], value: assetsAt(at, data.buckets, data.txs, data.valuations) };
  });
  return section('총자산 추이 (달 마지막 날)', lineChart(points, '최근 6달 총자산 추이'));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any}} ctx
 */
export function renderStats(main, ctx) {
  const data = { txs: loadTxs(), closes: loadCloses(), fixed: loadFixed(), buckets: loadBuckets(), valuations: loadValuations() };
  const period = viewPeriod ?? periodFor(ctx.today, ctx.settings.monthStartDay);
  const redraw = () => renderStats(main, ctx);
  mount(main, spendSection(ctx, data, redraw), settlement(ctx, data, period, redraw), assetTrend(ctx, data));
}
