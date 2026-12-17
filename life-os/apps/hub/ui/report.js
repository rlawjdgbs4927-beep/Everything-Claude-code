// Weekly report (Monday to Sunday): average, passes, XP, per-app change, next week's focus.

import { h, mount } from '../../../shared/dom.js';
import { addDays, formatKoreanDate, formatShortDate, isDateKey, weekStart } from '../logic/dates.js';
import { reportLines, weekReport } from '../logic/report.js';
import { stackedChart } from './chart.js';
import { appHref, card, dayHref, signed, stat } from './parts.js';

const reportHref = (start) => `#/report/${start}`;

function pager(start, current, first) {
  const prev = addDays(start, -7);
  const next = addDays(start, 7);
  return h('div', { class: 'pager' },
    prev >= first ? h('a', { class: 'pager-btn', href: reportHref(prev), 'aria-label': '이전 주', text: '‹' }) : h('span', { class: 'pager-btn off' }),
    h('span', { class: 'pager-label', text: `${formatShortDate(start)} ~ ${formatShortDate(addDays(start, 6))}${start === current ? ' (이번 주)' : ''}` }),
    next <= current ? h('a', { class: 'pager-btn', href: reportHref(next), 'aria-label': '다음 주', text: '›' }) : h('span', { class: 'pager-btn off' }));
}

function deltaText(delta) {
  if (delta === null) return '–';
  if (delta > 0) return `▲${delta}`;
  return delta < 0 ? `▼${-delta}` : '=';
}

function appTable(report) {
  return h('table', { class: 'report-table' },
    h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: '앱' }), h('th', { scope: 'col', text: '평균' }), h('th', { scope: 'col', text: '지난주 대비' }))),
    h('tbody', {}, report.apps.map((app) => h('tr', { class: app.id === report.focus?.id ? 'focus' : '' },
      h('th', { scope: 'row' }, h('span', { class: `dot c-${app.id}`, 'aria-hidden': 'true' }), ` ${app.name}`),
      h('td', { class: 'num', text: `${app.average}` }),
      h('td', { class: `num ${app.delta > 0 ? 'up' : app.delta < 0 ? 'down' : ''}`, text: deltaText(app.delta) })))));
}

function dayLink(label, day) {
  return h('a', { class: 'route-step', href: dayHref(day.date) },
    h('span', { text: `${label} · ${formatKoreanDate(day.date)}` }), h('strong', { class: 'num', text: `${day.total}점` }));
}

function body(report, history) {
  const days = history.filter((d) => d.date >= report.start && d.date <= report.end);
  const prevDelta = report.previousAverage === null ? '' : `지난주 ${signed(report.average - report.previousAverage)}`;
  return [
    h('section', { class: 'hero', 'aria-label': '주간 평균' },
      h('p', { class: 'hero-kicker', text: report.inProgress ? '주간 평균 (진행 중)' : '주간 평균' }),
      h('div', { class: `hero-score ${report.average >= 70 ? 'pass' : 'fail'}` },
        h('span', { class: 'big num', text: `${report.average}` }), h('span', { class: 'unit', text: '점' })),
      h('dl', { class: 'stat-strip' },
        stat('통과', `${report.passDays}/${report.days}`, '일'),
        stat('XP', `+${report.xp}`, ''),
        stat('변화', prevDelta ? signed(report.average - report.previousAverage) : '–', prevDelta ? '점' : '첫 주'))),
    card('코치', h('ul', { class: 'coach' }, reportLines(report).map((line) => h('li', { text: line }))),
      report.focus ? h('a', { class: 'alert-action', href: appHref(report.focus.id), text: `${report.focus.name} 열기` }) : null),
    card('요일별', stackedChart(days, `${report.start} 주 일별 총점`)),
    card('앱별', appTable(report)),
    card('최고·최저', dayLink('최고', report.best), report.best !== report.worst ? dayLink('최저', report.worst) : null),
  ];
}

/**
 * @param {HTMLElement} main
 * @param {any} model
 * @param {string|undefined} param Monday of the week to show
 */
export function renderReport(main, model, param) {
  const current = model.weekStart;
  const first = model.history[0] ? weekStart(model.history[0].date) : current;
  const start = isDateKey(param) && param <= current ? weekStart(param) : current;
  const report = weekReport(model.history, start);
  mount(main,
    pager(start, current, first),
    report ? body(report, model.history) : card('주간 리포트', h('p', { class: 'hint', text: '이 주에는 판정한 날이 없다.' })));
}
