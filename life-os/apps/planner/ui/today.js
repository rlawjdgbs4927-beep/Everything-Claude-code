// Today screen: score, coach line, MIT, quick add, tasks, schedule, career.
import { h } from './dom.js';
import * as repo from './repo.js';
import { taskList, quickAdd } from './task-list.js';
import { dayClosePanel } from './day-close.js';
import { calendarPanel } from './calendar-panel.js';
import { careerPanel } from './career-panel.js';
import { visibleTasks } from '../logic/tasks.js';
import { dayPlan, scoreFromPlan } from '../logic/score.js';
import { coachLine } from '../logic/coach.js';

function scoreHero(plan) {
  const score = scoreFromPlan(plan);
  const pct = plan.planned ? Math.round((100 * plan.done) / plan.planned) : 0;
  return h('section', { class: 'hero', 'aria-label': '오늘 점수' },
    h('div', { class: 'hero-top' },
      h('p', { class: 'hero-score' }, h('span', { class: 'num', text: score }), h('span', { class: 'unit', text: '점' })),
      h('dl', { class: 'hero-stats' },
        h('div', {}, h('dt', { text: 'MIT' }), h('dd', { class: 'num', text: `${plan.mitDone}/${plan.mitTotal}` })),
        h('div', {}, h('dt', { text: '할 일' }), h('dd', { class: 'num', text: `${plan.done}/${plan.planned}` })))),
    h('div', {
      class: 'bar', role: 'progressbar', 'aria-label': '완료율',
      'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct,
    }, h('span', { class: 'bar-fill', style: `transform: scaleX(${pct / 100})` })),
    h('p', { class: 'coach', text: coachLine(plan) }));
}

function mitSection(tasks, ctx) {
  const mits = tasks.filter((t) => t.mit);
  return h('section', { class: 'card mit' },
    h('h2', { class: 'card-title' }, '최우선 과제 (MIT)', h('span', { class: 'num dim', text: ` ${mits.length}/${ctx.settings.mitLimit}` })),
    mits.length
      ? taskList(mits, ctx)
      : h('p', { class: 'hint', text: '아래 할 일을 눌러서 MIT로 지정해.' }));
}

/** @param {HTMLElement} root @param {object} ctx */
export function renderToday(root, ctx) {
  const all = repo.getTasks();
  const tasks = visibleTasks(all, ctx.today);
  const rest = tasks.filter((t) => !t.mit);
  root.replaceChildren(
    scoreHero(dayPlan(all, ctx.today)),
    dayClosePanel(ctx) ?? '',
    mitSection(tasks, ctx),
    h('section', { class: 'card' },
      h('h2', { class: 'card-title', text: '오늘 할 일' }),
      quickAdd(ctx.today, ctx),
      taskList(rest, ctx)),
    calendarPanel(ctx.today, ctx),
    careerPanel(ctx) ?? '');
}
