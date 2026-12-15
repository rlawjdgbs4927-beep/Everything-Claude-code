// Progressive overload: double progression + PR detection. Pure functions.
//
// Rule: hit the top of the rep range on every planned set -> next session adds
// one load step. Two sessions in a row with a set below the range at the same
// weight -> deload 10%. Otherwise keep the weight and chase reps.

import { EXERCISES } from './constants.js';

const DELOAD_FACTOR = 0.9;

/** @typedef {{date: string, exerciseId: string, kg: number, reps: number}} SetRecord */

const round1 = (n) => Math.round(n * 10) / 10;

/**
 * Estimated one-rep max (Epley).
 * @param {number} kg
 * @param {number} reps
 * @returns {number} kg, one decimal
 */
export function e1rm(kg, reps) {
  if (reps <= 1) return round1(kg);
  return round1(kg * (1 + reps / 30));
}

/**
 * @param {number} kg
 * @param {number} step
 * @returns {number}
 */
export function roundToStep(kg, step) {
  return round1(Math.round(kg / step) * step);
}

/**
 * @param {SetRecord[]} sets
 * @returns {number} best e1RM among the sets, 0 if none
 */
export function bestE1rm(sets) {
  return sets.reduce((best, s) => Math.max(best, e1rm(s.kg, s.reps)), 0);
}

/** Sessions of one exercise before `date`, newest first: [{date, sets}] */
function sessionsBefore(exerciseId, sets, date) {
  const byDate = sets
    .filter((s) => s.exerciseId === exerciseId && s.date < date)
    .reduce((map, s) => map.set(s.date, [...(map.get(s.date) ?? []), s]), new Map());
  return [...byDate.entries()].sort(([a], [b]) => (a < b ? 1 : -1)).map(([d, list]) => ({ date: d, sets: list }));
}

function topSets(session) {
  const topKg = Math.max(...session.sets.map((s) => s.kg));
  return { topKg, top: session.sets.filter((s) => s.kg === topKg) };
}

function failed(session, repMin) {
  return session.sets.some((s) => s.reps < repMin);
}

/**
 * Recommends the working weight for the next session of an exercise.
 * @param {string} exerciseId
 * @param {SetRecord[]} sets all logged sets (any exercise, any date)
 * @param {string} date the session being planned (sets on/after it are ignored)
 * @param {{sets: number, repMin: number, repMax: number}} target
 * @returns {{reason: 'first'|'increase'|'hold'|'deload', kg: number|null, lastSummary: string|null}}
 */
export function recommendNext(exerciseId, sets, date, target) {
  const [last, previous] = sessionsBefore(exerciseId, sets, date);
  if (!last) return { reason: 'first', kg: null, lastSummary: null };
  const step = EXERCISES[exerciseId]?.step ?? 2.5;
  const { topKg, top } = topSets(last);
  const lastSummary = `${topKg}kg × ${top.map((s) => s.reps).join(', ')}`;
  if (top.length >= target.sets && top.every((s) => s.reps >= target.repMax)) {
    return { reason: 'increase', kg: round1(topKg + step), lastSummary };
  }
  const stalled = previous && topSets(previous).topKg === topKg && failed(previous, target.repMin);
  if (stalled && failed(last, target.repMin)) {
    return { reason: 'deload', kg: roundToStep(topKg * DELOAD_FACTOR, step), lastSummary };
  }
  return { reason: 'hold', kg: topKg, lastSummary };
}

/**
 * Personal records set on `date`, compared with every earlier day.
 * The very first session of an exercise is a baseline, not a PR.
 * @param {SetRecord[]} sets
 * @param {string} date
 * @returns {Array<{exerciseId: string, kinds: Array<'weight'|'e1rm'>, kg: number, e1rm: number}>}
 */
export function detectPRs(sets, date) {
  const todayIds = [...new Set(sets.filter((s) => s.date === date).map((s) => s.exerciseId))];
  return todayIds.flatMap((exerciseId) => {
    const before = sets.filter((s) => s.exerciseId === exerciseId && s.date < date);
    if (before.length === 0) return [];
    const today = sets.filter((s) => s.exerciseId === exerciseId && s.date === date);
    const maxKg = Math.max(...today.map((s) => s.kg));
    const bestToday = bestE1rm(today);
    const kinds = [
      maxKg > Math.max(...before.map((s) => s.kg)) ? 'weight' : null,
      bestToday > bestE1rm(before) ? 'e1rm' : null,
    ].filter(Boolean);
    return kinds.length ? [{ exerciseId, kinds, kg: maxKg, e1rm: bestToday }] : [];
  });
}
