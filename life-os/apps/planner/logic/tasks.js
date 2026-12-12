// Pure task rules: validation, ordering, MIT, postpone/drop.
import { isValidKey } from './dates.js';
import { ok, fail } from './result.js';

/** @typedef {'high'|'mid'|'low'} Priority */
/**
 * @typedef {object} Task
 * @property {string} id
 * @property {string} title
 * @property {Priority} priority
 * @property {string} date          YYYY-MM-DD the task is planned for
 * @property {boolean} done
 * @property {string|null} doneAt
 * @property {boolean} mit           most important task of its day
 * @property {boolean} dropped       given up; still counts as missed on its day
 * @property {number} postponeCount
 * @property {{date: string, mit: boolean}[]} postponedFrom  days it was moved away from
 * @property {string} [recurringId]
 * @property {string} [originDate]
 * @property {string} [careerId]
 */

export const PRIORITIES = Object.freeze(['high', 'mid', 'low']);
export const PRIORITY_LABEL = Object.freeze({ high: '높음', mid: '보통', low: '낮음' });
export const TITLE_MAX = 100;
export const POSTPONE_WARN_AT = 3;
const PRIORITY_RANK = Object.freeze({ high: 0, mid: 1, low: 2 });

/** @param {unknown} raw @returns {{ok: boolean, value?: string, error?: string}} */
export function validateTitle(raw) {
  if (typeof raw !== 'string') return fail('제목을 적어.');
  const title = raw.trim();
  if (!title) return fail('제목을 적어.');
  if (title.length > TITLE_MAX) return fail(`제목은 ${TITLE_MAX}자까지다.`);
  return ok(title);
}

/**
 * @param {{title?: unknown, priority?: unknown, date?: unknown}|null} input
 * @returns {{ok: boolean, value?: {title: string, priority: Priority, date: string}, error?: string}}
 */
export function validateTaskInput(input) {
  if (!input || typeof input !== 'object') return fail('입력이 비었다.');
  const title = validateTitle(input.title);
  if (!title.ok) return title;
  const priority = input.priority ?? 'mid';
  if (!PRIORITIES.includes(priority)) return fail('우선순위가 잘못됐다.');
  if (!isValidKey(input.date)) return fail('날짜가 잘못됐다.');
  return ok({ title: title.value, priority, date: input.date });
}

/**
 * @param {{title: string, priority: Priority, date: string}} value
 * @param {object} [extra]
 * @returns {Omit<Task, 'id'>}
 */
export function newTaskFields(value, extra = {}) {
  return {
    ...value, done: false, doneAt: null, mit: false, dropped: false,
    postponeCount: 0, postponedFrom: [], ...extra,
  };
}

/** @param {Task[]} tasks @returns {Task[]} new sorted array */
export function sortTasks(tasks) {
  return [...tasks].sort((a, b) =>
    Number(a.done) - Number(b.done)
    || Number(b.mit) - Number(a.mit)
    || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
    || String(a.createdAt).localeCompare(String(b.createdAt)));
}

/** @param {Task[]} tasks @param {string} date @returns {Task[]} */
export function visibleTasks(tasks, date) {
  return sortTasks(tasks.filter((t) => t.date === date && !t.dropped));
}

/** @param {Task} task @param {string} nowIso @returns {Partial<Task>} */
export function toggleDonePatch(task, nowIso) {
  return task.done ? { done: false, doneAt: null } : { done: true, doneAt: nowIso };
}

/** @param {Task[]} tasks @param {string} date @returns {number} */
export function mitCount(tasks, date) {
  return tasks.filter((t) => t.date === date && t.mit && !t.dropped).length;
}

/** @param {Task[]} tasks @param {Task} task @param {number} limit @returns {boolean} */
export function canToggleMit(tasks, task, limit) {
  return task.mit || mitCount(tasks, task.date) < limit;
}

/** @param {Task} task @param {string} toDate @returns {Partial<Task>} */
export function postponePatch(task, toDate) {
  if (!(toDate > task.date)) throw new Error('미루는 날짜는 원래 날짜 이후여야 한다.');
  return {
    date: toDate,
    mit: false,
    postponeCount: (task.postponeCount ?? 0) + 1,
    postponedFrom: [...(task.postponedFrom ?? []), { date: task.date, mit: Boolean(task.mit) }],
  };
}

/** @param {string} nowIso @returns {Partial<Task>} */
export function dropPatch(nowIso) {
  return { dropped: true, droppedAt: nowIso };
}

/** @param {Task[]} tasks @param {string} date @returns {Task[]} open tasks before date, oldest first */
export function unresolvedBefore(tasks, date) {
  return tasks
    .filter((t) => t.date < date && !t.done && !t.dropped)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** @param {Task} task @returns {string|null} */
export function postponeWarning(task) {
  const n = task.postponeCount ?? 0;
  return n >= POSTPONE_WARN_AT ? `${n}번 미뤘다. 지금 15분만 해.` : null;
}
