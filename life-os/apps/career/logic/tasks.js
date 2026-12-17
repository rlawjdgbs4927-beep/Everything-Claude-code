// This month's tasks: ordering, carry-over from last month, time per task. Pure functions.

import { prevMonth } from './dates.js';

/** @typedef {{id: string, month: string, title: string, goalId: string|null, certId: string|null,
 *   projectId: string|null, done: boolean, doneDate: string|null, carriedFrom: string|null, createdAt?: string}} Task */

const byCreated = (a, b) => String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? ''));

/**
 * Open tasks first, then done; each group in the order they were added.
 * @param {Task[]} tasks
 * @param {string} month YYYY-MM
 * @returns {Task[]}
 */
export function tasksOfMonth(tasks, month) {
  const mine = tasks.filter((t) => t.month === month);
  return [...mine.filter((t) => !t.done).sort(byCreated), ...mine.filter((t) => t.done).sort(byCreated)];
}

/**
 * Unfinished tasks of last month that were not carried into `month` yet.
 * @param {Task[]} tasks
 * @param {string} month
 * @returns {Task[]}
 */
export function carryCandidates(tasks, month) {
  const carried = new Set(tasks.filter((t) => t.month === month && t.carriedFrom).map((t) => t.carriedFrom));
  return tasks.filter((t) => t.month === prevMonth(month) && !t.done && !carried.has(t.id)).sort(byCreated);
}

/**
 * @param {Task} task
 * @param {string} month
 * @returns {Record<string, unknown>} fields for the copy in `month`
 */
export function carriedTaskFields(task, month) {
  return {
    month, title: task.title, goalId: task.goalId, certId: task.certId, projectId: task.projectId,
    done: false, doneDate: null, carriedFrom: task.id,
  };
}

/**
 * @param {{taskId: string, minutes: number}[]} logs
 * @returns {Map<string, number>} minutes per task id
 */
export function minutesByTask(logs) {
  return logs.reduce((map, l) => map.set(l.taskId, (map.get(l.taskId) ?? 0) + l.minutes), new Map());
}

/**
 * @param {Task[]} tasks tasks of one month
 * @returns {{done: number, total: number, ratio: number}}
 */
export function monthProgress(tasks) {
  const done = tasks.filter((t) => t.done).length;
  return { done, total: tasks.length, ratio: tasks.length ? done / tasks.length : 0 };
}
