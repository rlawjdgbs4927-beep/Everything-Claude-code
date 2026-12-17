// History: 7/30-day stacked chart, app averages, month calendar, day detail.

import { h, mount, progressBar } from '../../../shared/dom.js';
import { PERFECT_SCORE } from '../logic/constants.js';
import { addMonths, isDateKey, monthGrid } from '../logic/dates.js';
import { appAverages } from '../logic/report.js';
import { SCORED_APPS } from '../logic/constants.js';
import { stackedChart } from './chart.js';
import { dayDetail } from './day-detail.js';
import { card, dayHref, passMark, stat } from './parts.js';

const RANGES = [7, 30];
let range = 7; // UI state only: which range the chart shows

function rangeToggle(refresh) {
  return h('div', { class: 'segmented', role: 'group', 'aria-label': '기간' },
    RANGES.map((n) => h('button', {
      type: 'button', 'aria-pressed': String(n === range), text: `${n}일`,
      onclick: () => { range = n; refresh(); },
    })));
}

function summary(days) {
  const final = days.filter((d) => d.final);
  const avg = days.length ? Math.round(days.reduce((sum, d) => sum + d.total, 0) / days.length) : 0;
  const best = [...days].sort((a, b) => b.total - a.total)[0];
  return h('dl', { class: 'stat-strip' },
    stat('평균', `${avg}`, '점'),
    stat('통과', `${final.filter((d) => d.pass).length}/${final.length}`, '확정일'),
    stat('최고', best ? `${best.total}` : '–', '점'));
}

function averages(days) {
  const avg = appAverages(days);
  return h('ul', { class: 'avg-list' }, SCORED_APPS.map((app) => h('li', { class: `prog-${app.id}` },
    h('span', { class: 'app-line' },
      h('span', { class: `dot c-${app.id}`, 'aria-hidden': 'true' }),
      h('span', { class: 'app-name-text', text: app.name }),
      h('strong', { class: 'num app-score', text: `${avg[app.id]}` })),
    progressBar(avg[app.id] / PERFECT_SCORE, `${app.name} 평균 ${avg[app.id]}점`))));
}

function calendarCell(date, byDate, selected) {
  if (!date) return h('li', { class: 'cal-cell blank', 'aria-hidden': 'true' });
  const day = byDate.get(date);
  const dayNum = String(Number(date.slice(8)));
  if (!day) return h('li', { class: 'cal-cell off' }, h('span', { class: 'cal-day', text: dayNum }));
  const state = day.pass ? 'pass' : day.final ? 'fail' : 'live';
  const label = `${date} ${day.total}점 ${day.pass ? '통과' : day.final ? '미달' : '진행 중'}`;
  return h('li', {}, h('a', {
    class: `cal-cell ${state}`, href: dayHref(date), 'aria-label': label, 'aria-current': date === selected ? 'date' : null,
  }, h('span', { class: 'cal-day', text: dayNum }), h('span', { class: 'num cal-score', text: `${day.total}${passMark(day)}` })));
}

function calendar(model, selected) {
  const month = selected.slice(0, 7);
  const byDate = new Map(model.history.map((d) => [d.date, d]));
  const [y, m] = month.split('-').map(Number);
  const prev = addMonths(month, -1);
  const next = addMonths(month, 1);
  const nextAllowed = next <= model.today.slice(0, 7);
  return card('달력',
    h('div', { class: 'pager' },
      h('a', { class: 'pager-btn', href: dayHref(`${prev}-01`), 'aria-label': '이전 달', text: '‹' }),
      h('span', { class: 'pager-label', text: `${y}년 ${m}월` }),
      nextAllowed ? h('a', { class: 'pager-btn', href: dayHref(`${next}-01`), 'aria-label': '다음 달', text: '›' }) : h('span', { class: 'pager-btn off' })),
    h('ol', { class: 'cal-head', 'aria-hidden': 'true' }, ['월', '화', '수', '목', '금', '토', '일'].map((d) => h('li', { text: d }))),
    h('ol', { class: 'cal-grid' }, monthGrid(month).map((date) => calendarCell(date, byDate, selected))),
    h('p', { class: 'hint', text: '○ 통과 · × 미달 · · 진행 중. 칸을 누르면 그날 상세.' }));
}

/**
 * @param {HTMLElement} main
 * @param {any} model
 * @param {string|undefined} param selected date
 * @param {() => void} refresh
 */
export function renderHistory(main, model, param, refresh) {
  const selected = isDateKey(param) && param <= model.today ? param : model.today;
  const days = model.history.slice(-range);
  const selectedDay = model.history.find((d) => d.date === selected);
  mount(main,
    h('section', { class: 'card', 'aria-label': '추이' },
      h('div', { class: 'card-head' }, h('h2', { class: 'card-title', text: '총점 추이' }), rangeToggle(refresh)),
      days.length ? stackedChart(days, `최근 ${days.length}일 총점. 점선은 통과선 70점`) : h('p', { class: 'hint', text: '아직 판정한 날이 없다.' }),
      summary(days)),
    card(`앱별 평균 (${range}일)`, averages(days)),
    calendar(model, selected),
    selectedDay ? dayDetail(selectedDay, model.dailies) : card('상세', h('p', { class: 'hint', text: '판정 시작일 이전이라 기록이 없다.' })));
}
