// Aggregations for charts. Pure functions.

import { bestE1rm } from './progression.js';

const MAX_SESSIONS = 30;

/**
 * @param {Array<{kg: number, reps: number}>} sets
 * @returns {number} total kg × reps, rounded
 */
export function volumeOf(sets) {
  return Math.round(sets.reduce((sum, s) => sum + s.kg * s.reps, 0));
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

/**
 * Best e1RM per session of one exercise, oldest first.
 * @param {Array<{date: string, exerciseId: string, kg: number, reps: number}>} sets
 * @param {string} exerciseId
 * @param {number} [limit]
 * @returns {Array<{date: string, value: number}>}
 */
export function e1rmSeries(sets, exerciseId, limit = MAX_SESSIONS) {
  const byDate = sets
    .filter((s) => s.exerciseId === exerciseId)
    .reduce((map, s) => map.set(s.date, [...(map.get(s.date) ?? []), s]), new Map());
  return [...byDate.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, list]) => ({ date, value: bestE1rm(list) }))
    .slice(-limit);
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
