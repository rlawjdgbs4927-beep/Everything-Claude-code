// 기록 screen: 7/30-day study time, daily score, yearly heatmap, then record lists.

import { h, mount } from '../../../shared/dom.js';
import { formatMinutes } from '../../../shared/format.js';
import { readDaily } from '../../../shared/store.js';
import { listSessions } from '../data/repo.js';
import { APP_ID } from '../logic/constants.js';
import { lastNDays } from '../logic/dates.js';
import { average, goalStreak, heatmapCells, minutesByDate, series } from '../logic/stats.js';
import { heatmap, minutesBars, scoreLine } from './chart.js';
import { section, stat } from './common.js';
import { sessionHistory, tilHistory } from './history.js';

const LEGEND = ['없음', '목표 절반 미만', '목표 미만', '목표 달성', '1.5배 이상'];

function summary(byDate, goal, today) {
  const week = series(byDate, today, 7);
  const month = series(byDate, today, 30);
  const total30 = month.reduce((sum, p) => sum + p.value, 0);
  const met7 = week.filter((p) => p.value >= goal).length;
  return h('div', { class: 'stat-row two' },
    stat(formatMinutes(average(week)), '7일 평균'),
    stat(`${met7}/7`, '7일 목표 달성', met7 === 7 ? 'ok' : ''),
    stat(`${goalStreak(byDate, goal, today)}일`, '목표 연속'),
    stat(formatMinutes(total30), '30일 합계'));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: {dailyGoalMin: number}, refresh: () => void}} ctx
 */
export function renderStats(main, ctx) {
  const goal = ctx.settings.dailyGoalMin;
  const byDate = minutesByDate(listSessions());
  const week = series(byDate, ctx.today, 7);
  const month = series(byDate, ctx.today, 30);
  const scores = lastNDays(ctx.today, 30).map((date) => ({ date, value: readDaily(APP_ID, date)?.score ?? null }));
  const cells = heatmapCells(byDate, ctx.today, goal);
  const activeDays = cells.filter((c) => c.minutes > 0).length;
  mount(main,
    h('div', { class: 'hero compact' }, summary(byDate, goal, ctx.today)),
    section('최근 7일 학습 시간', minutesBars(week, goal, `최근 7일 평균 ${formatMinutes(average(week))}, 목표 ${formatMinutes(goal)}`)),
    section('최근 30일 학습 시간', minutesBars(month, goal, `최근 30일 평균 ${formatMinutes(average(month))}`)),
    section('최근 30일 점수', scoreLine(scores, '최근 30일 지식 점수. 점선은 통과선 70점'),
      h('p', { class: 'hint', text: '점선 70점 = 통과선. 회색 점은 기록 없는 날(0점).' })),
    section(`1년 잔디 · ${activeDays}일 공부`,
      h('div', { class: 'heatmap-wrap' }, heatmap(cells, `최근 1년 중 ${activeDays}일 공부`)),
      h('ul', { class: 'heat-legend' }, LEGEND.map((text, level) => h('li', {},
        h('span', { class: `heat-swatch heat-${level}`, 'aria-hidden': 'true' }), text)))),
    sessionHistory(ctx),
    tilHistory(ctx));
}
