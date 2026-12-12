// Career app's "this month" tasks (B3). Read-only: copying creates a planner task.
import { h } from './dom.js';
import { guard, notify } from './notify.js';
import * as repo from './repo.js';
import { readItems } from '../../../shared/store.js';
import { monthlyCareerTasks } from '../logic/career.js';
import { newTaskFields } from '../logic/tasks.js';

/** @param {{today: string, refresh: () => void}} ctx @returns {HTMLElement|null} */
export function careerPanel(ctx) {
  const items = monthlyCareerTasks((collection) => readItems('career', collection), ctx.today);
  if (items.length === 0) return null;
  const tasks = repo.getTasks();
  const copied = (id) => tasks.some((t) => t.careerId === id && t.date === ctx.today);
  const copy = (item) => guard(() => {
    repo.addTask(newTaskFields({ title: item.title, priority: 'high', date: ctx.today }, { careerId: item.id }));
    notify('오늘 할 일로 넣었다.', 'success');
    ctx.refresh();
  });
  return h('section', { class: 'card' },
    h('h2', { class: 'card-title', text: '진로: 이번 달 할 일' }),
    h('ul', { class: 'career' }, items.map((item) => h('li', { class: 'close-row' },
      h('span', { class: `close-title${item.done ? ' dim' : ''}`, text: item.done ? `${item.title} (완료)` : item.title }),
      item.done ? null : h('button', {
        type: 'button', class: 'btn sm', disabled: copied(item.id),
        text: copied(item.id) ? '넣음' : '오늘로', onclick: () => copy(item),
      })))));
}
