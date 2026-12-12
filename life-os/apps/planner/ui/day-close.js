// Day close (B6): sort out leftover tasks from past days, and close today after 21:00.
import { h } from './dom.js';
import { guard, notify } from './notify.js';
import * as repo from './repo.js';
import { unresolvedBefore, visibleTasks, postponePatch, dropPatch } from '../logic/tasks.js';
import { addDays, formatShortDate } from '../logic/dates.js';

export const EVENING_HOUR = 21;

function moveAll(tasks, toDate, ctx, message) {
  guard(() => {
    tasks.forEach((t) => repo.patchTask(t.id, postponePatch(t, toDate)));
    notify(message, 'success');
    ctx.refresh();
  });
}

function dropAll(tasks, ctx) {
  if (!confirm(`${tasks.length}개 버린다. 그날 점수에 미완료로 남는다.`)) return;
  guard(() => {
    const now = new Date().toISOString();
    tasks.forEach((t) => repo.patchTask(t.id, dropPatch(now)));
    ctx.refresh();
  });
}

function pastRow(task, ctx) {
  return h('li', { class: 'close-row' },
    h('span', { class: 'close-title' }, h('span', { class: 'num dim', text: formatShortDate(task.date) }), ` ${task.title}`),
    h('button', { type: 'button', class: 'btn sm', text: '오늘로', onclick: () => moveAll([task], ctx.today, ctx, '오늘로 옮겼다.') }),
    h('button', { type: 'button', class: 'btn sm ghost', text: '버리기', onclick: () => dropAll([task], ctx) }));
}

function pastSection(past, ctx) {
  return h('section', { class: 'card alert', 'aria-live': 'polite' },
    h('h2', { class: 'card-title', text: `지난 할 일 ${past.length}개 정리해` }),
    h('p', { class: 'hint', text: '미루든 버리든 오늘 안에 정해. 그날 점수엔 미완료로 남는다.' }),
    h('ul', { class: 'close-list' }, past.map((t) => pastRow(t, ctx))),
    past.length > 1 ? h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn', text: '전부 오늘로', onclick: () => moveAll(past, ctx.today, ctx, '전부 오늘로 옮겼다.') }),
      h('button', { type: 'button', class: 'btn ghost', text: '전부 버리기', onclick: () => dropAll(past, ctx) })) : null);
}

function eveningSection(left, ctx) {
  const tomorrow = addDays(ctx.today, 1);
  return h('section', { class: 'card alert' },
    h('h2', { class: 'card-title', text: `하루 마감: ${left.length}개 남았다` }),
    h('p', { class: 'hint', text: '지금 끝낼 수 있는 건 끝내고, 나머지는 내일로 넘기거나 버려.' }),
    h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn', text: '남은 거 내일로', onclick: () => moveAll(left, tomorrow, ctx, '내일로 넘겼다.') }),
      h('button', { type: 'button', class: 'btn ghost', text: '남은 거 버리기', onclick: () => dropAll(left, ctx) })));
}

/** @param {{today: string, now: Date, refresh: () => void}} ctx @returns {HTMLElement|null} */
export function dayClosePanel(ctx) {
  const tasks = repo.getTasks();
  const past = unresolvedBefore(tasks, ctx.today);
  const left = ctx.now.getHours() >= EVENING_HOUR ? visibleTasks(tasks, ctx.today).filter((t) => !t.done) : [];
  if (past.length === 0 && left.length === 0) return null;
  return h('div', { class: 'stack' }, past.length ? pastSection(past, ctx) : null, left.length ? eveningSection(left, ctx) : null);
}
