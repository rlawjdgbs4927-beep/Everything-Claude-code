// Task rows and the per-task action sheet (edit, MIT, postpone, drop, delete).
import { h, field, openDialog } from './dom.js';
import { guard, notify } from './notify.js';
import * as repo from './repo.js';
import {
  PRIORITIES, PRIORITY_LABEL, validateTaskInput, toggleDonePatch, canToggleMit,
  postponePatch, dropPatch, postponeWarning, newTaskFields,
} from '../logic/tasks.js';
import { addDays } from '../logic/dates.js';

/**
 * @param {object[]} tasks tasks to show (already sorted)
 * @param {{refresh: () => void, settings: object}} ctx
 * @returns {HTMLElement}
 */
export function taskList(tasks, ctx) {
  if (tasks.length === 0) return h('p', { class: 'empty', text: '할 일이 없다.' });
  return h('ul', { class: 'tasks' }, tasks.map((t) => taskRow(t, ctx)));
}

function taskMeta(task) {
  const parts = [PRIORITY_LABEL[task.priority]];
  if (task.recurringId) parts.push('반복');
  if (task.careerId) parts.push('진로');
  if (task.postponeCount > 0) parts.push(`${task.postponeCount}번 미룸`);
  return parts.join(' · ');
}

function taskRow(task, ctx) {
  const warning = task.done ? null : postponeWarning(task);
  const toggle = () => guard(() => {
    repo.patchTask(task.id, toggleDonePatch(task, new Date().toISOString()));
    ctx.refresh();
  });
  return h('li', { class: `task${task.done ? ' is-done' : ''}`, 'data-priority': task.priority },
    h('button', {
      type: 'button', class: 'check', 'aria-pressed': String(task.done),
      'aria-label': `${task.title} ${task.done ? '완료 취소' : '완료'}`, onclick: toggle,
    }, h('span', { class: 'check-mark', 'aria-hidden': 'true' })),
    h('button', { type: 'button', class: 'task-body', onclick: () => openTaskSheet(task, ctx) },
      h('span', { class: 'task-title' }, task.mit ? h('span', { class: 'mit-badge', text: 'MIT' }) : null, task.title),
      h('span', { class: 'task-meta', text: taskMeta(task) }),
      warning ? h('span', { class: 'task-warn', text: warning }) : null));
}

function editForm(task, ctx, close) {
  const title = h('input', { type: 'text', value: task.title, maxlength: 100, required: true });
  const priority = h('select', {}, PRIORITIES.map((p) =>
    h('option', { value: p, selected: p === task.priority, text: PRIORITY_LABEL[p] })));
  const save = (e) => {
    e.preventDefault();
    const res = validateTaskInput({ title: title.value, priority: priority.value, date: task.date });
    if (!res.ok) return notify(res.error, 'danger');
    guard(() => { repo.patchTask(task.id, { title: res.value.title, priority: res.value.priority }); close(); ctx.refresh(); });
  };
  return h('form', { class: 'stack', onsubmit: save },
    field('제목', title), field('우선순위', priority),
    h('button', { type: 'submit', class: 'btn', text: '저장' }));
}

function act(ctx, close, fn) {
  return () => guard(() => { fn(); close(); ctx.refresh(); });
}

function taskActions(task, ctx, close) {
  const all = repo.getTasks();
  const now = () => new Date().toISOString();
  const mitLabel = task.mit ? 'MIT 해제' : 'MIT로 지정';
  const toggleMit = () => {
    if (!canToggleMit(all, task, ctx.settings.mitLimit)) throw new Error(`MIT는 하루 ${ctx.settings.mitLimit}개까지다.`);
    repo.patchTask(task.id, { mit: !task.mit });
  };
  const confirmDelete = () => {
    if (!confirm(`'${task.title}' 삭제한다. 기록이 사라진다.`)) return;
    repo.deleteTask(task.id);
  };
  return h('div', { class: 'actions' },
    h('button', { type: 'button', class: 'btn', text: mitLabel, onclick: act(ctx, close, toggleMit) }),
    task.done ? null : h('button', {
      type: 'button', class: 'btn ghost', text: '내일로 미루기',
      onclick: act(ctx, close, () => repo.patchTask(task.id, postponePatch(task, addDays(task.date, 1)))),
    }),
    task.done ? null : h('button', {
      type: 'button', class: 'btn ghost', text: '버리기 (미완료로 남김)',
      onclick: act(ctx, close, () => repo.patchTask(task.id, dropPatch(now()))),
    }),
    h('button', { type: 'button', class: 'btn danger', text: '삭제', onclick: act(ctx, close, confirmDelete) }));
}

/** @param {object} task @param {object} ctx */
export function openTaskSheet(task, ctx) {
  openDialog(task.title, (close) => [taskActions(task, ctx, close), editForm(task, ctx, close)]);
}

/**
 * Quick add: type a title, Enter. Priority defaults to 보통.
 * @param {string} date
 * @param {{refresh: () => void}} ctx
 * @param {string} [label]
 */
export function quickAdd(date, ctx, label = '할 일 추가') {
  const title = h('input', { type: 'text', maxlength: 100, placeholder: '할 일 적고 Enter', autocomplete: 'off' });
  const priority = h('select', { 'aria-label': '우선순위' }, PRIORITIES.map((p) =>
    h('option', { value: p, selected: p === 'mid', text: PRIORITY_LABEL[p] })));
  const submit = (e) => {
    e.preventDefault();
    const res = validateTaskInput({ title: title.value, priority: priority.value, date });
    if (!res.ok) return notify(res.error, 'danger');
    guard(() => { repo.addTask(newTaskFields(res.value)); ctx.refresh(); });
  };
  title.id = `add-${date}`;
  return h('form', { class: 'quick-add', onsubmit: submit },
    h('label', { for: title.id, class: 'sr-only', text: label }),
    title, priority, h('button', { type: 'submit', class: 'btn', text: '추가' }));
}
