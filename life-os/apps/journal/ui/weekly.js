// Weekly review: Monday..Sunday roll-up and "이번 주 한 줄".

import { getWeeklyLine, saveWeeklyLine } from '../data/repo.js';
import { LINES, MAX_LINE_LENGTH } from '../logic/constants.js';
import { addDays, formatKoreanDate, weekStart } from '../logic/dates.js';
import { weekSummary } from '../logic/weekly.js';
import { guard, h, section, showMessage } from './dom.js';
import { historySubnav } from './history.js';

const WEEKDAY_LABELS = ['월', '화', '수', '목', '금', '토', '일'];

function nav(start, ctx) {
  const thisWeek = weekStart(ctx.today);
  const next = addDays(start, 7);
  return h('div', { class: 'week-nav' },
    h('a', { class: 'btn', href: `#/week/${addDays(start, -7)}`, 'aria-label': '지난 주', text: '←' }),
    h('h2', { class: 'week-title', text: `${formatKoreanDate(start)} ~ ${formatKoreanDate(addDays(start, 6))}` }),
    next <= thisWeek
      ? h('a', { class: 'btn', href: `#/week/${next}`, 'aria-label': '다음 주', text: '→' })
      : h('span', { class: 'btn disabled', 'aria-hidden': 'true', text: '→' }));
}

function strip(week, ctx) {
  return h('ol', { class: 'week-strip', 'aria-label': '요일별 작성' }, week.days.map((day, i) => {
    const future = day.date > ctx.today;
    const label = future ? '예정' : day.complete ? '완료' : day.entry ? '미완' : '없음';
    return h('li', { class: `week-day ${future ? 'future' : day.complete ? 'done' : day.entry ? 'partial' : 'none'}` },
      h('span', { class: 'wd', text: WEEKDAY_LABELS[i] }),
      h('span', { class: 'wd-mood num', text: day.entry?.mood ?? '—' }),
      h('span', { class: 'wd-status', text: label }));
  }));
}

function chips(items, empty) {
  if (!items.length) return h('p', { class: 'hint', text: empty });
  return h('ul', { class: 'chip-row' }, items.map((it) => h('li', { class: 'chip static' }, `${it.word} `, h('span', { class: 'num', text: `×${it.count}` }))));
}

function metrics(week) {
  const metric = (label, value) => h('div', { class: 'stat' }, h('span', { class: 'stat-value num', text: value }), h('span', { class: 'stat-label', text: label }));
  return h('div', { class: 'stat-row' },
    metric('3줄 완료', `${week.written}/7`),
    metric('감정 평균', week.avgMood ?? '—'),
    metric('다짐 지킴', week.kept.rate === null ? '—' : `${week.kept.rate}%`));
}

function dayDetails(week) {
  const written = week.days.filter((d) => d.entry);
  if (!written.length) return h('p', { class: 'hint', text: '이번 주 기록이 없다.' });
  return h('div', { class: 'details-list' }, written.map((day) => h('details', { class: 'day-detail' },
    h('summary', { text: `${formatKoreanDate(day.date)} · 감정 ${day.entry.mood ?? '—'}` }),
    h('dl', {}, LINES.flatMap(({ key, label }) => [h('dt', { text: label }), h('dd', { text: day.entry[key] || '—' })])))));
}

function lineForm(start) {
  const id = 'week-line';
  const area = h('textarea', { id, rows: 2, maxlength: MAX_LINE_LENGTH, placeholder: '이번 주를 한 줄로', value: getWeeklyLine(start) });
  const submit = guard((event) => {
    event.preventDefault();
    saveWeeklyLine(start, area.value);
    showMessage('주간 한 줄 저장했다', 'success');
  });
  return h('form', { class: 'field', onsubmit: submit },
    h('label', { for: id, text: '이번 주 한 줄' }), area, h('button', { type: 'submit', class: 'primary', text: '저장' }));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, settings: any, entries: any[]}} ctx
 * @param {string} [anyDay] a date in the week to show (defaults to this week)
 */
export function renderWeekly(main, ctx, anyDay) {
  const start = weekStart(anyDay && anyDay <= ctx.today ? anyDay : ctx.today);
  const week = weekSummary(ctx.entries, start, ctx.settings.minChars);
  const keptWarning = week.kept.missed > week.kept.kept
    ? h('p', { class: 'notice warning', text: '다짐을 지킨 날보다 못 지킨 날이 많다. 내일 고칠 것을 더 작게 잡아라.' })
    : '';
  main.replaceChildren(
    historySubnav('weekly'),
    nav(start, ctx),
    metrics(week),
    keptWarning,
    strip(week, ctx),
    section('자주 쓴 말', chips(week.topWords, '두 번 넘게 나온 말이 아직 없다.')),
    section('자주 찍은 태그', chips(week.topTags, '태그를 안 찍었다.')),
    section('이번 주 회고', dayDetails(week)),
    section('한 줄 정리', lineForm(start)),
  );
}
