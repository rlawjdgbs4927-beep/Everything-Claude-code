// Exercise helpers: progression ladders (slots), targets and load per set.

import { EXERCISES } from './constants.js';
import { HOME_EXERCISES, LADDERS } from './home.js';

const round1 = (n) => Math.round(n * 10) / 10;

/**
 * Every variant that can fill the same planned slot (the ladder), or just the exercise.
 * @param {string} exerciseId
 * @returns {string[]} easiest first
 */
export function slotVariants(exerciseId) {
  const ladder = EXERCISES[exerciseId]?.ladder;
  return ladder ? LADDERS[ladder] : [exerciseId];
}

/**
 * @param {string} a
 * @param {string} b
 * @returns {boolean} true when b can fill a's slot
 */
export function sameSlot(a, b) {
  return slotVariants(a).includes(b);
}

/**
 * @param {string} exerciseId
 * @returns {string|null} the harder variant, null at the top or off-ladder
 */
export function nextVariant(exerciseId) {
  const ladder = slotVariants(exerciseId);
  const i = ladder.indexOf(exerciseId);
  return i >= 0 && i < ladder.length - 1 ? ladder[i + 1] : null;
}

/**
 * @param {string} exerciseId
 * @returns {string|null} the easier variant, null at the bottom or off-ladder
 */
export function prevVariant(exerciseId) {
  const ladder = slotVariants(exerciseId);
  const i = ladder.indexOf(exerciseId);
  return i > 0 ? ladder[i - 1] : null;
}

/**
 * Rep range of the variant actually done (home variants carry their own), sets from the plan.
 * @param {{sets: number, repMin?: number, repMax?: number}} planEntry
 * @param {string} variantId
 * @returns {{sets: number, repMin: number, repMax: number}}
 */
export function targetFor(planEntry, variantId) {
  const reps = EXERCISES[variantId]?.reps;
  if (reps) return { sets: planEntry.sets, repMin: reps[0], repMax: reps[1] };
  return { sets: planEntry.sets, repMin: planEntry.repMin ?? 8, repMax: planEntry.repMax ?? 12 };
}

/**
 * Load moved per rep: bodyweight share + added kg for bodyweight moves, the weight otherwise.
 * @param {{exerciseId: string, kg: number}} set
 * @param {number} bodyKg
 * @returns {number} kg, one decimal
 */
export function loadOf(set, bodyKg) {
  const ex = EXERCISES[set.exerciseId];
  if (ex?.type === 'bodyweight') return round1((ex.bw ?? 0) * bodyKg + set.kg);
  return set.kg;
}

/**
 * @param {string} exerciseId
 * @returns {boolean}
 */
export function isHomeExercise(exerciseId) {
  return Boolean(HOME_EXERCISES[exerciseId]);
}
