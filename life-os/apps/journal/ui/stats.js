// Stats: 7/30-day mood and score trends, streak, promise rate, recurring mistakes.

import { formatKoreanDate } from '../logic/dates.js';
import { recurringClusters } from '../logic/patterns.js';
import { average, keptRate, moodSeries, scoreSeries, writingStreak } from '../logic/stats.js';
import { MOOD_MAX, MOOD_MIN } from '../logic/constants.js';
import { barChart, lineChart } from './chart.js';
import { h, section } from './dom.js';

const RANGES = [7, 30];
let range = RANGES[0];

function rangeToggle(onChange) {
  return h('div', { class: 'toggle-row', role: 'group', 'aria-label': '기간' }, RANGES.map((days) => h('button', {
    type: 'button', class: 'toggle', 'aria-pressed': String(days === range), text: `${days}일`,
    onclick: () => { range = days; onChange(); },
  })));
}

function headline(ctx) {
  const streak = writingStreak(ctx.entries, ctx.today, ctx.settings.minChars);
  const kept = keptRate(ctx.entries, ctx.today, range);
  const stat = (label, value) => h('div', { class: 'stat' }, h('span', { class: 'stat-value num', text: value }), h('span', { class: 'stat-label', text: label }));
  return h('div', { class: 'stat-row' },
    stat('연속 작성', `${streak.current}일`),
    stat('최고 연속', `${streak.best}일`),
    stat(`다짐 지킴 (${kept.kept}/${kept.kept + kept.missed})`, kept.rate === null ? '—' : `${kept.rate}%`));
}

function clusters(ctx) {
  const list = recurringClusters(ctx.entries, ctx.today);
  if (!list.length) return h('p', { class: 'hint', text: '30일 안에 3번 넘게 반복된 실수는 없다. 유지해라.' });
  return h('ul', { class: 'cluster-list' }, list.map((c) => h('li', { class: 'cluster' },
    h('span', { class: 'cluster-count num', text: `${c.count}번` }),
    h('span', { class: 'cluster-label', text: c.label }),
    h('span', { class: 'cluster-dates', text: `마지막 ${formatKoreanDate(c.dates[c.dates.length - 1])}` }))));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, entries: any[]}} ctx
 */
export function renderStats(main, ctx) {
  const draw = () => renderStats(main, ctx);
  const moods = moodSeries(ctx.entries, ctx.today, range);
  const scores = scoreSeries(ctx.entries, ctx.today, range, ctx.settings.minChars);
  const avgMood = average(moods.map((p) => p.value));
  const avgScore = average(scores.map((p) => p.value ?? 0));
  main.replaceChildren(
    rangeToggle(draw),
    headline(ctx),
    section(`감정 점수 · 평균 ${avgMood ?? '—'}`,
      lineChart(moods, { min: MOOD_MIN, max: MOOD_MAX, label: `최근 ${range}일 감정 점수, 평균 ${avgMood ?? '없음'}` })),
    section(`회고 점수 · 평균 ${avgScore ?? 0}점`,
      barChart(scores, { max: 100, goal: 100, label: `최근 ${range}일 회고 점수, 평균 ${avgScore ?? 0}점` }),
      h('p', { class: 'hint', text: '빈 칸은 안 쓴 날이다. 허브에선 0점이다.' })),
    section('반복되는 실수 (30일)', clusters(ctx)),
  );
}
