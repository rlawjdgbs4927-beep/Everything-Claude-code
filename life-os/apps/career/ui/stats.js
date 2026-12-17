// 기록 (SPEC 8.3): 7/30-day score + time, streaks, where the time went, month heat map, log history.

import { guard, h, mount, progressBar, showMessage } from '../../../shared/dom.js';
import { formatMinutes } from '../../../shared/format.js';
import { readDaily } from '../../../shared/store.js';
import { removeLog, snapshot } from '../data/repo.js';
import { APP_ID } from '../logic/constants.js';
import { addDays, dateRange, formatKoreanDate, monthKey, monthLabel } from '../logic/dates.js';
import { allocation, bestStreak, currentStreak, heatLevel, minutesSeries, monthGrid } from '../logic/stats.js';
import { barChart, scoreChart } from './chart.js';
import { card, stat } from './parts.js';

const RANGES = [7, 30];
let range = 7;
const HISTORY_DAYS = 30;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function rangeToggle(ctx) {
  return h('div', { class: 'toggle-row range', role: 'group', 'aria-label': '기간' }, RANGES.map((days) => h('button', {
    type: 'button', class: 'toggle', 'aria-pressed': String(days === range), text: `최근 ${days}일`,
    onclick: () => { range = days; ctx.refresh(); },
  })));
}

function trendCards(data, ctx) {
  const target = data.settings.dailyTargetMin;
  const minutes = minutesSeries(data.logs, ctx.today, range);
  const scores = dateRange(ctx.today, range).map((date) => ({ date, value: readDaily(APP_ID, date)?.score ?? null }));
  const active = minutes.filter((p) => p.value !== null).length;
  const total = minutes.reduce((s, p) => s + (p.value ?? 0), 0);
  const scored = scores.filter((p) => p.value !== null);
  const avg = Math.round(scored.reduce((s, p) => s + p.value, 0) / range);
  const max = Math.max(target * 2, ...minutes.map((p) => p.value ?? 0));
  return [
    h('div', { class: 'stat-row' },
      stat('총 시간', formatMinutes(total)), stat('진척한 날', `${active}/${range}일`, active === range),
      stat('평균 점수', `${avg}점`, avg >= 70), stat('연속', `${currentStreak(data.logs, ctx.today)}일`), stat('최고 연속', `${bestStreak(data.logs)}일`)),
    card('점수', scoreChart(scores, `최근 ${range}일 진로 점수`),
      h('p', { class: 'hint', text: '빈 날은 0점으로 친다. 평균도 빈 날 포함.' })),
    card('진척 시간', barChart(minutes, { max, goal: target, label: `최근 ${range}일 진척 시간`, format: (v) => `${Math.round(v)}` }),
      h('p', { class: 'legend' }, h('span', { class: 'key', text: '목표 달성' }), h('span', { class: 'key dim', text: '미달' }),
        h('span', { class: 'key empty', text: '기록 없음' }), h('span', { class: 'key target', text: `목표 ${formatMinutes(target)}` }))),
  ];
}

function allocationCard(data, ctx) {
  const from = addDays(ctx.today, -(HISTORY_DAYS - 1));
  const rows = allocation(data, from, ctx.today);
  if (rows.length === 0) return null;
  const total = rows.reduce((s, r) => s + r.minutes, 0);
  return card('최근 30일 시간은 어디로 갔나',
    h('ul', { class: 'alloc-list' }, rows.map((r) => h('li', { class: r.id ? '' : 'unlinked' },
      h('div', { class: 'kr-head' }, h('span', { text: r.title }), h('span', { class: 'num', text: `${formatMinutes(r.minutes)} · ${Math.round((r.minutes / total) * 100)}%` })),
      progressBar(r.minutes / total, `${r.title} 시간 비율`)))),
    h('p', { class: 'hint', text: '1년 목표 단위로 묶었다. "연결 없음"이 크면 할 일을 목표에 붙여라.' }));
}

function heatCard(data, ctx) {
  const month = monthKey(ctx.today);
  const grid = monthGrid(data.logs, month);
  const offset = new Date(`${month}-01T00:00:00Z`).getUTCDay();
  const cells = [
    ...WEEKDAYS.map((d) => h('span', { class: 'heat-wd', 'aria-hidden': 'true', text: d })),
    ...Array.from({ length: offset }, () => h('span', { class: 'heat-cell blank', 'aria-hidden': 'true' })),
    ...grid.map(({ date, minutes }) => h('span', {
      class: `heat-cell l${heatLevel(minutes, data.settings.dailyTargetMin)}${date === ctx.today ? ' now' : ''}${date > ctx.today ? ' future' : ''}`,
      role: 'img', 'aria-label': `${formatKoreanDate(date)} ${minutes ? formatMinutes(minutes) : '기록 없음'}`,
      text: String(Number(date.slice(8))),
    })),
  ];
  return card(`${monthLabel(month)} 진척 지도`, h('div', { class: 'heat' }, cells),
    h('p', { class: 'hint', text: '진할수록 오래 했다. 목표 시간 이상이면 꽉 찬 색.' }));
}

function historyCard(data, ctx) {
  const from = addDays(ctx.today, -(HISTORY_DAYS - 1));
  const logs = data.logs.filter((l) => l.date >= from).sort((a, b) => b.date.localeCompare(a.date) || String(b.createdAt).localeCompare(String(a.createdAt)));
  if (logs.length === 0) return card('진척 기록', h('p', { class: 'hint', text: '최근 30일 기록이 없다.' }));
  const taskById = new Map(data.tasks.map((t) => [t.id, t]));
  const remove = (id) => guard(APP_ID, () => {
    removeLog(id, ctx.today);
    showMessage('기록을 지웠다. 그날 점수 다시 계산', 'success');
    ctx.refresh();
  });
  return h('details', { class: 'card' },
    h('summary', { class: 'card-title', text: `최근 30일 진척 기록 ${logs.length}건` }),
    h('ul', { class: 'log-list' }, logs.map((log) => h('li', {},
      h('span', { class: 'log-name' }, h('strong', { text: taskById.get(log.taskId)?.title ?? '지운 할 일' }),
        h('span', { class: 'log-note', text: `${formatKoreanDate(log.date)}${log.note ? ` · ${log.note}` : ''}` })),
      h('span', { class: 'num', text: formatMinutes(log.minutes) }),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': `${formatKoreanDate(log.date)} ${formatMinutes(log.minutes)} 기록 삭제`, text: '×', onclick: remove(log.id) })))));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, refresh: () => void}} ctx
 */
export function renderStats(main, ctx) {
  const data = snapshot();
  mount(main, rangeToggle(ctx), ...trendCards(data, ctx), allocationCard(data, ctx), heatCard(data, ctx), historyCard(data, ctx));
}
