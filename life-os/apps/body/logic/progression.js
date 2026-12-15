// Progressive overload: double progression + PR detection. Pure functions.
//
// Rule: hit the top of the rep range on every planned set -> next session adds
// one load step (home: next harder variant, then the 5kg dumbbell). Two sessions in a row with a set below the range at the same
// weight -> deload 10%. Otherwise keep the weight and chase reps.

import { EXERCISES } from './constants.js';
import { nextVariant, prevVariant, slotVariants, targetFor } from './exercises.js';
import { HOME_MAX_KG } from './home.js';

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

/** Hardest variant of the slot trained before `date`, else the planned entry variant. */
function currentVariant(exerciseId, sets, date) {
  const ladder = slotVariants(exerciseId);
  const trained = new Set(sets.filter((s) => s.date < date && ladder.includes(s.exerciseId)).map((s) => s.exerciseId));
  const hardest = [...ladder].reverse().find((id) => trained.has(id));
  return hardest ?? exerciseId;
}

function firstKg(exercise) {
  if (exercise?.type === 'bodyweight') return 0;
  if (exercise?.type === 'dumbbell') return exercise.maxKg;
  return null;
}

/** Next step once every planned set hit the top of the range. */
function progressStep(variant, topKg, exercise, lastSummary) {
  const next = exercise?.type === 'bodyweight' ? nextVariant(variant) : null;
  if (next) return { reason: 'advance', exerciseId: next, kg: 0, lastSummary };
  const step = exercise?.step ?? 2.5;
  const cap = exercise?.type === 'bodyweight' ? HOME_MAX_KG : exercise?.maxKg;
  const kg = round1(topKg + step);
  if (cap !== undefined && kg > cap) return { reason: 'maxed', exerciseId: variant, kg: topKg, lastSummary };
  return { reason: 'increase', exerciseId: variant, kg, lastSummary };
}

/** Two failed sessions in a row: lighten (or step back a variant at bodyweight). */
function stallStep(variant, topKg, exercise, lastSummary) {
  if (exercise?.type === 'dumbbell') return { reason: 'hold', exerciseId: variant, kg: topKg, lastSummary };
  if (exercise?.type === 'bodyweight') {
    if (topKg > 0) return { reason: 'deload', exerciseId: variant, kg: 0, lastSummary };
    const prev = prevVariant(variant);
    return prev
      ? { reason: 'regress', exerciseId: prev, kg: 0, lastSummary }
      : { reason: 'hold', exerciseId: variant, kg: 0, lastSummary };
  }
  return { reason: 'deload', exerciseId: variant, kg: roundToStep(topKg * DELOAD_FACTOR, exercise?.step ?? 2.5), lastSummary };
}

/**
 * Recommends what to do next session for a planned slot.
 * Gym lifts: double progression on load. Home bodyweight: move up the ladder, then add the
 * 5kg dumbbell. Home dumbbell: capped at 5kg, so the top of the range means "maxed".
 * @param {string} exerciseId planned (entry) exercise of the slot
 * @param {SetRecord[]} sets all logged sets (any exercise, any date)
 * @param {string} date the session being planned (sets on/after it are ignored)
 * @param {{sets: number, repMin: number, repMax: number}} target planned sets (+ range for gym lifts)
 * @returns {{reason: 'first'|'increase'|'advance'|'maxed'|'hold'|'deload'|'regress',
 *   exerciseId: string, kg: number|null, lastSummary: string|null}}
 */
export function recommendNext(exerciseId, sets, date, target) {
  const variant = currentVariant(exerciseId, sets, date);
  const exercise = EXERCISES[variant];
  const goal = targetFor(target, variant);
  const [last, previous] = sessionsBefore(variant, sets, date);
  if (!last) return { reason: 'first', exerciseId: variant, kg: firstKg(exercise), lastSummary: null };
  const { topKg, top } = topSets(last);
  const load = exercise?.type === 'bodyweight' ? (topKg > 0 ? `+${topKg}kg` : '맨몸') : `${topKg}kg`;
  const lastSummary = `${load} × ${top.map((s) => s.reps).join(', ')}`;
  if (top.length >= goal.sets && top.every((s) => s.reps >= goal.repMax)) {
    return progressStep(variant, topKg, exercise, lastSummary);
  }
  const stalled = previous && topSets(previous).topKg === topKg && failed(previous, goal.repMin);
  if (stalled && failed(last, goal.repMin)) return stallStep(variant, topKg, exercise, lastSummary);
  return { reason: 'hold', exerciseId: variant, kg: topKg, lastSummary };
}

/** Rep record: more reps than any earlier set done with at least the same added load. */
function repsRecord(today, before) {
  return today.some((t) => {
    const comparable = before.filter((b) => b.kg >= t.kg);
    return comparable.length > 0 && t.reps > Math.max(...comparable.map((b) => b.reps));
  });
}

/**
 * Personal records set on `date`, compared with every earlier day.
 * The very first session of an exercise is a baseline, not a PR. Bodyweight moves use
 * reps (and added load) records, since an e1RM of the added load alone means nothing.
 * @param {SetRecord[]} sets
 * @param {string} date
 * @returns {Array<{exerciseId: string, kinds: Array<'weight'|'e1rm'|'reps'>, kg: number, e1rm: number, reps: number}>}
 */
export function detectPRs(sets, date) {
  const todayIds = [...new Set(sets.filter((s) => s.date === date).map((s) => s.exerciseId))];
  return todayIds.flatMap((exerciseId) => {
    const before = sets.filter((s) => s.exerciseId === exerciseId && s.date < date);
    if (before.length === 0) return [];
    const today = sets.filter((s) => s.exerciseId === exerciseId && s.date === date);
    const maxKg = Math.max(...today.map((s) => s.kg));
    const bestToday = bestE1rm(today);
    const bodyweight = EXERCISES[exerciseId]?.type === 'bodyweight';
    const kinds = [
      maxKg > Math.max(...before.map((s) => s.kg)) ? 'weight' : null,
      !bodyweight && bestToday > bestE1rm(before) ? 'e1rm' : null,
      bodyweight && repsRecord(today, before) ? 'reps' : null,
    ].filter(Boolean);
    const reps = Math.max(...today.map((s) => s.reps));
    return kinds.length ? [{ exerciseId, kinds, kg: maxKg, e1rm: bestToday, reps }] : [];
  });
}
