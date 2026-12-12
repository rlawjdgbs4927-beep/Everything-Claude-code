// Weekly plan (Monday start): goals, 7 days of tasks + Google Calendar, recurring rules.
import { h } from './dom.js';
import { guard, notify } from './notify.js';
import * as repo from './repo.js';
import { taskList, quickAdd } from './task-list.js';
import { loadWeekEvents } from './calendar-data.js';
import { eventTime } from './calendar-panel.js';
import { recurringSection } from './recurring.js';
import { visibleTasks } from '../logic/tasks.js';
import { dayPlan } from '../logic/score.js';
import { eventsForDate } from '../logic/gcal.js';
import { weekDays, addDays, weekStartOf, formatDateLabel, formatShortDate } from '../logic/dates.js';
import { validateGoalTitle, WEEK_GOALS_MIN, WEEK_GOALS_MAX } from '../logic/settings.js';

function weekNav(ctx) {
  const start = ctx.view.weekStart;
  const go = (n) => { ctx.view.weekStart = addDays(start, n * 7); ctx.refresh(); };
  const thisWeek = weekStartOf(ctx.today);
  return h('nav', { class: 'week-nav', 'aria-label': '주 이동' },
    h('button', { type: 'button', class: 'btn sm ghost', text: '이전 주', onclick: () => go(-1) }),
    h('p', { class: 'num', text: `${formatShortDate(start)} – ${formatShortDate(addDays(start, 6))}` }),
    start === thisWeek
      ? h('button', { type: 'button', class: 'btn sm ghost', text: '다음 주', onclick: () => go(1) })
      : h('button', { type: 'button', class: 'btn sm', text: '이번 주', onclick: () => { ctx.view.weekStart = thisWeek; ctx.refresh(); } }));
}

function goalRow(goal, ctx) {
  return h('li', { class: `goal${goal.done ? ' is-done' : ''}` },
    h('label', { class: 'goal-label' },
      h('input', { type: 'checkbox', checked: goal.done, onchange: () => guard(() => { repo.patchGoal(goal.id, { done: !goal.done }); ctx.refresh(); }) }),
      h('span', { text: goal.title })),
    h('button', {
      type: 'button', class: 'btn sm ghost', text: '삭제', 'aria-label': `${goal.title} 삭제`,
      onclick: () => guard(() => { repo.deleteGoal(goal.id); ctx.refresh(); }),
    }));
}

function goalsSection(ctx) {
  const goals = repo.getGoals(ctx.view.weekStart);
  const done = goals.filter((g) => g.done).length;
  const input = h('input', { type: 'text', maxlength: 100, placeholder: '이번 주 목표', id: 'goal-input' });
  const add = (e) => {
    e.preventDefault();
    if (goals.length >= WEEK_GOALS_MAX) return notify(`주간 목표는 ${WEEK_GOALS_MAX}개까지다.`, 'danger');
    const res = validateGoalTitle(input.value);
    if (!res.ok) return notify(res.error, 'danger');
    guard(() => { repo.addGoal(ctx.view.weekStart, res.value); ctx.refresh(); });
  };
  return h('section', { class: 'card' },
    h('h2', { class: 'card-title' }, '주간 목표', h('span', { class: 'num dim', text: ` ${done}/${goals.length}` })),
    goals.length < WEEK_GOALS_MIN ? h('p', { class: 'hint', text: `목표 ${WEEK_GOALS_MIN}~${WEEK_GOALS_MAX}개 잡아. 지금 ${goals.length}개.` }) : null,
    h('ul', { class: 'goals' }, goals.map((g) => goalRow(g, ctx))),
    goals.length < WEEK_GOALS_MAX ? h('form', { class: 'quick-add', onsubmit: add },
      h('label', { for: 'goal-input', class: 'sr-only', text: '주간 목표 추가' }), input,
      h('button', { type: 'submit', class: 'btn', text: '추가' })) : null);
}

function dayCard(date, ctx, allTasks, events) {
  const plan = dayPlan(allTasks, date);
  const tasks = visibleTasks(allTasks, date);
  const dayEvents = eventsForDate(events, date);
  const isToday = date === ctx.today;
  return h('details', { class: `day${isToday ? ' is-today' : ''}`, open: isToday },
    h('summary', { class: 'day-head' },
      h('span', { class: 'day-name', text: formatDateLabel(date) }),
      h('span', { class: 'day-count num', text: `할 일 ${plan.done}/${plan.planned} · 일정 ${dayEvents.length}` })),
    dayEvents.length ? h('ul', { class: 'events' }, dayEvents.map((e) => h('li', { class: 'event' },
      h('span', { class: 'event-time num', text: eventTime(e) }), h('span', { class: 'event-title', text: e.title })))) : null,
    taskList(tasks, ctx),
    date >= ctx.today ? quickAdd(date, ctx, `${formatDateLabel(date)} 할 일 추가`) : null);
}

function daysSection(ctx) {
  const all = repo.getTasks();
  const days = weekDays(ctx.view.weekStart);
  const container = h('div', { class: 'days' }, days.map((d) => dayCard(d, ctx, all, [])));
  loadWeekEvents(ctx.view.weekStart, ctx.settings).then((result) => {
    if (result.events.length === 0) return;
    container.replaceChildren(...days.map((d) => dayCard(d, ctx, all, result.events)));
  }).catch((error) => guard(() => { throw error; }));
  return h('section', { class: 'stack' }, h('h2', { class: 'section-title', text: '요일별' }), container);
}

/** @param {HTMLElement} root @param {object} ctx */
export function renderWeek(root, ctx) {
  if (!ctx.view.weekStart) ctx.view.weekStart = weekStartOf(ctx.today);
  root.replaceChildren(weekNav(ctx), goalsSection(ctx), daysSection(ctx), recurringSection(ctx));
}
