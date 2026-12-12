// Month calendar: every Google Calendar event and task count at a glance.
import { h } from './dom.js';
import { guard } from './notify.js';
import * as repo from './repo.js';
import { loadWeekEvents } from './calendar-data.js';
import { dayCard } from './day-card.js';
import { monthGrid, addMonths, monthLabel, gridWeekStarts, mergeEvents } from '../logic/month.js';
import { eventsForDate } from '../logic/gcal.js';
import { visibleTasks } from '../logic/tasks.js';
import { monthKey, parseKey, formatDateLabel } from '../logic/dates.js';

const WEEKDAY_HEAD = ['월', '화', '수', '목', '금', '토', '일'];
const MAX_CHIPS = 2;
// Re-use fetched events while tapping around the month instead of refetching on every tap.
const MEMO_TTL_MS = 2 * 60 * 1000;

function monthNav(ctx) {
  const month = ctx.view.month;
  const thisMonth = monthKey(ctx.today);
  const go = (m) => { ctx.view.month = m; ctx.view.selectedDate = m === thisMonth ? ctx.today : `${m}-01`; ctx.refresh(); };
  return h('nav', { class: 'week-nav', 'aria-label': '달 이동' },
    h('button', { type: 'button', class: 'btn sm ghost', text: '이전 달', onclick: () => go(addMonths(month, -1)) }),
    h('p', { class: 'num', text: monthLabel(month) }),
    month === thisMonth
      ? h('button', { type: 'button', class: 'btn sm ghost', text: '다음 달', onclick: () => go(addMonths(month, 1)) })
      : h('button', { type: 'button', class: 'btn sm', text: '이번 달', onclick: () => go(thisMonth) }));
}

function cell(day, ctx, tasks, events) {
  const dayEvents = eventsForDate(events, day.date);
  const open = visibleTasks(tasks, day.date).filter((t) => !t.done).length;
  const selected = day.date === ctx.view.selectedDate;
  const classes = ['cal-day', day.inMonth ? '' : 'is-out', day.date === ctx.today ? 'is-today' : '', selected ? 'is-selected' : ''];
  const label = `${formatDateLabel(day.date)}, 일정 ${dayEvents.length}개, 남은 할 일 ${open}개`;
  const select = () => { ctx.view.selectedDate = day.date; ctx.refresh(); };
  return h('li', {}, h('button', {
    type: 'button', class: classes.filter(Boolean).join(' '), 'aria-label': label,
    'aria-pressed': String(selected), onclick: select,
  },
  h('span', { class: 'cal-num num', 'aria-hidden': 'true', text: parseKey(day.date).getDate() }),
  open ? h('span', { class: 'cal-open num', 'aria-hidden': 'true', text: open }) : null,
  dayEvents.slice(0, MAX_CHIPS).map((e) => h('span', { class: `cal-chip${e.allDay ? ' is-allday' : ''}`, 'aria-hidden': 'true', text: e.title })),
  dayEvents.length > MAX_CHIPS ? h('span', { class: 'cal-more', 'aria-hidden': 'true', text: `+${dayEvents.length - MAX_CHIPS}` }) : null));
}

function grid(ctx, tasks, events) {
  return h('div', { class: 'cal' },
    h('ol', { class: 'cal-head', 'aria-hidden': 'true' }, WEEKDAY_HEAD.map((d) => h('li', { text: d }))),
    h('ol', { class: 'cal-grid' }, monthGrid(ctx.view.month).flat().map((d) => cell(d, ctx, tasks, events))));
}

function view(ctx, tasks, events, status, live = false) {
  const onEventsChange = () => { ctx.view.monthEvents = null; ctx.refresh(); };
  return [
    grid(ctx, tasks, events),
    status ? h('p', { class: 'hint', text: status }) : null,
    dayCard(ctx.view.selectedDate, ctx, tasks, events, { collapsible: false, live, onEventsChange }),
  ];
}

function statusText(results) {
  if (results.some((r) => r.status === 'off')) return '구글 캘린더 연결 전이라 할 일만 보인다.';
  if (results.some((r) => r.status === 'error')) return '일부 일정을 못 불러왔다. 저장된 일정만 보인다.';
  if (results.some((r) => r.status === 'disconnected')) return '구글 연결이 끊겨서 저장된 일정만 보인다. 오늘 탭에서 다시 연결해.';
  return null;
}

/** @param {object} ctx @returns {HTMLElement[]} */
export function monthView(ctx) {
  if (!ctx.view.month) ctx.view.month = monthKey(ctx.today);
  if (!ctx.view.selectedDate?.startsWith(ctx.view.month)) {
    ctx.view.selectedDate = ctx.view.month === monthKey(ctx.today) ? ctx.today : `${ctx.view.month}-01`;
  }
  const tasks = repo.getTasks();
  const month = ctx.view.month;
  const memo = ctx.view.monthEvents;
  if (memo && memo.month === month && Date.now() - memo.at < MEMO_TTL_MS) {
    return [monthNav(ctx), h('div', { class: 'stack' }, view(ctx, tasks, memo.events, memo.status, memo.live))];
  }
  const body = h('div', { class: 'stack' }, view(ctx, tasks, memo?.month === month ? memo.events : [], '일정 불러오는 중…'));
  Promise.all(gridWeekStarts(month).map((w) => loadWeekEvents(w, ctx.settings)))
    .then((results) => {
      const events = mergeEvents(results.map((r) => r.events));
      const status = statusText(results);
      const live = results.every((r) => r.status === 'live');
      ctx.view.monthEvents = { month, events, status, live, at: Date.now() };
      body.replaceChildren(...view(ctx, tasks, events, status, live).filter(Boolean));
    })
    .catch((error) => guard(() => { throw error; }));
  return [monthNav(ctx), body];
}
