// Plan tab. Week (Monday start): goals, 7 days, recurring rules. Month: calendar grid.
import { h } from './dom.js';
import { guard, notify } from './notify.js';
import * as repo from './repo.js';
import { loadWeekEvents } from './calendar-data.js';
import { recurringSection } from './recurring.js';
import { dayCard } from './day-card.js';
import { monthView } from './month.js';
import { weekDays, addDays, weekStartOf, formatShortDate } from '../logic/dates.js';
import { validateGoalTitle, WEEK_GOALS_MIN, WEEK_GOALS_MAX } from '../logic/settings.js';

const MODES = [['week', '주'], ['month', '월']];

function modeToggle(ctx) {
  return h('div', { class: 'segmented', role: 'group', 'aria-label': '보기' }, MODES.map(([mode, label]) =>
    h('button', {
      type: 'button', class: 'seg', 'aria-pressed': String((ctx.view.planMode ?? 'week') === mode), text: label,
      onclick: () => { ctx.view.planMode = mode; ctx.refresh(); },
    })));
}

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

function daysSection(ctx) {
  const all = repo.getTasks();
  const days = weekDays(ctx.view.weekStart);
  const container = h('div', { class: 'days' }, days.map((d) => dayCard(d, ctx, all, [])));
  loadWeekEvents(ctx.view.weekStart, ctx.settings).then((result) => {
    if (result.events.length === 0 && result.status !== 'live') return;
    const live = result.status === 'live';
    container.replaceChildren(...days.map((d) => dayCard(d, ctx, all, result.events, { live })));
  }).catch((error) => guard(() => { throw error; }));
  return h('section', { class: 'stack' }, h('h2', { class: 'section-title', text: '요일별' }), container);
}

/** @param {HTMLElement} root @param {object} ctx */
export function renderWeek(root, ctx) {
  if (ctx.view.planMode === 'month') {
    root.replaceChildren(modeToggle(ctx), ...monthView(ctx));
    return;
  }
  if (!ctx.view.weekStart) ctx.view.weekStart = weekStartOf(ctx.today);
  root.replaceChildren(modeToggle(ctx), weekNav(ctx), goalsSection(ctx), daysSection(ctx), recurringSection(ctx));
}
