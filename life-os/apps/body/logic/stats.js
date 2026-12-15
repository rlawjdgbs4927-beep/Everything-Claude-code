// Aggregations for charts. Pure functions.

import { loadOf } from './exercises.js';
import { bestE1rm } from './progression.js';

const MAX_SESSIONS = 30;

/**
 * Total load × reps. Bodyweight moves count their share of body weight (0 if bodyKg unknown).
 * @param {Array<{exerciseId?: string, kg: number, reps: number}>} sets
 * @param {number} [bodyKg]
 * @returns {number} kg, rounded
 */
export function volumeOf(sets, bodyKg = 0) {
  return Math.round(sets.reduce((sum, s) => sum + loadOf({ exerciseId: s.exerciseId ?? '', kg: s.kg }, bodyKg) * s.reps, 0));
}

/**
 * @template T
 * @param {Array<T & {date: string}>} records
 * @param {(record: T) => number} pick
 * @returns {Map<string, number>} date -> sum
 */
export function sumBy(records, pick) {
  return records.reduce((map, r) => map.set(r.date, (map.get(r.date) ?? 0) + pick(r)), new Map());
}

/**
 * @param {string[]} keys
 * @param {Map<string, number>} totals
 * @returns {Array<{date: string, value: number|null}>}
 */
export function dailySeries(keys, totals) {
  return keys.map((date) => ({ date, value: totals.has(date) ? totals.get(date) : null }));
}

function perSession(sets, exerciseId, pick, limit) {
  const byDate = sets
    .filter((s) => s.exerciseId === exerciseId)
    .reduce((map, s) => map.set(s.date, [...(map.get(s.date) ?? []), s]), new Map());
  return [...byDate.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, list]) => ({ date, value: pick(list) }))
    .slice(-limit);
}

/**
 * Best e1RM per session of one exercise, oldest first.
 * @param {Array<{date: string, exerciseId: string, kg: number, reps: number}>} sets
 * @param {string} exerciseId
 * @param {number} [limit]
 * @returns {Array<{date: string, value: number}>}
 */
export function e1rmSeries(sets, exerciseId, limit = MAX_SESSIONS) {
  return perSession(sets, exerciseId, bestE1rm, limit);
}

/**
 * Best reps in one set per session (for bodyweight moves), oldest first.
 * @param {Array<{date: string, exerciseId: string, kg: number, reps: number}>} sets
 * @param {string} exerciseId
 * @param {number} [limit]
 * @returns {Array<{date: string, value: number}>}
 */
export function bestRepsSeries(sets, exerciseId, limit = MAX_SESSIONS) {
  return perSession(sets, exerciseId, (list) => Math.max(...list.map((s) => s.reps)), limit);
}

/**
 * @param {Array<{date: string, exerciseId: string}>} sets
 * @returns {string[]} exercise ids, most sessions first
 */
export function exercisesWithHistory(sets) {
  const sessions = sets.reduce((map, s) => {
    const dates = map.get(s.exerciseId) ?? new Set();
    return map.set(s.exerciseId, new Set([...dates, s.date]));
  }, new Map());
  return [...sessions.entries()].sort((a, b) => b[1].size - a[1].size).map(([id]) => id);
}
