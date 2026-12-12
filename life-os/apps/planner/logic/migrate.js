// Schema migrations (SPEC 5.4). Never drops user records: only fills or repairs fields.
import { PRIORITIES } from './tasks.js';

export const PLANNER_SCHEMA_VERSION = 1;

const bool = (v) => v === true;
const count = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);

function cleanPostponed(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((p) => p && typeof p.date === 'string')
    .map((p) => ({ date: p.date, mit: bool(p.mit) }));
}

/** @param {object} task @returns {object} a normalized copy */
export function normalizeTask(task) {
  return {
    ...task,
    priority: PRIORITIES.includes(task.priority) ? task.priority : 'mid',
    done: bool(task.done),
    doneAt: typeof task.doneAt === 'string' ? task.doneAt : null,
    mit: bool(task.mit),
    dropped: bool(task.dropped),
    postponeCount: count(task.postponeCount),
    postponedFrom: cleanPostponed(task.postponedFrom),
  };
}

/** @param {object[]} tasks @returns {{id: string, patch: object}[]} */
export function taskMigrations(tasks) {
  return tasks
    .map((t) => ({ id: t.id, before: t, after: normalizeTask(t) }))
    .filter(({ before, after }) => JSON.stringify(before) !== JSON.stringify(after))
    .map(({ id, after }) => ({ id, patch: after }));
}
