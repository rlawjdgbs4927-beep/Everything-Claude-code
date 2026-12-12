// Stats screen: 7/30 day trends of score, completion and MIT.
import { h } from './dom.js';
import * as repo from './repo.js';
import { barChart } from './chart.js';
import { buildSeries, summarize, PASS_SCORE } from '../logic/stats.js';
import { lastNDays } from '../logic/dates.js';

const RANGES = [7, 30];

function rangeToggle(ctx) {
  return h('div', { class: 'segmented', role: 'group', 'aria-label': '기간' }, RANGES.map((n) =>
    h('button', {
      type: 'button', class: 'seg', 'aria-pressed': String(ctx.view.statsRange === n), text: `${n}일`,
      onclick: () => { ctx.view.statsRange = n; ctx.refresh(); },
    })));
}

function stat(label, value, unit = '') {
  return h('div', { class: 'stat' }, h('dt', { text: label }),
    h('dd', {}, h('span', { class: 'num', text: value }), unit ? h('span', { class: 'unit', text: unit }) : null));
}

/** @param {HTMLElement} root @param {object} ctx */
export function renderStats(root, ctx) {
  const n = ctx.view.statsRange;
  const series = buildSeries(lastNDays(ctx.today, n), repo.getDaily);
  const s = summarize(series, ctx.today);
  root.replaceChildren(
    rangeToggle(ctx),
    h('section', { class: 'hero' },
      h('p', { class: 'hero-label', text: `최근 ${n}일 평균` }),
      h('p', { class: 'hero-score' }, h('span', { class: 'num', text: s.avgScore }), h('span', { class: 'unit', text: '점' })),
      h('p', { class: 'coach', text: s.passDays < n / 2 ? `${PASS_SCORE}점 넘긴 날이 ${s.passDays}일뿐이다. MIT부터 지켜.` : `${PASS_SCORE}점 넘긴 날 ${s.passDays}일. 유지해.` })),
    h('dl', { class: 'stats-grid' },
      stat('통과한 날', `${s.passDays}/${n}`, '일'),
      stat('MIT 달성률', s.mitRate === null ? '–' : s.mitRate, s.mitRate === null ? '' : '%'),
      stat('MIT 연속 달성', s.mitStreak, '일'),
      stat('미룬 횟수', s.postponed, '번')),
    h('section', { class: 'card' },
      h('h2', { class: 'card-title', text: '일일 점수' }),
      barChart(series.map((p) => ({ date: p.date, value: p.score })), { label: `일일 점수 (기준선 ${PASS_SCORE}점)`, threshold: PASS_SCORE })),
    h('section', { class: 'card' },
      h('h2', { class: 'card-title', text: '할 일 완료율' }),
      barChart(series.map((p) => ({ date: p.date, value: p.completionPct })), { label: '할 일 완료율 (%)' })));
}
