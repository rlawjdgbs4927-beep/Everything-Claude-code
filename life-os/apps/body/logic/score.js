// Daily score (SPEC 6): training 50 + protein 30 + weight logged 20.
// A planned rest day earns the training points through recovery items.

import { EXERCISES, PROTEIN_FULL_RATIO, RECOVERY_NEEDED, SCORE_PARTS } from './constants.js';
import { sameSlot } from './exercises.js';
import { plannedSetCount } from './program.js';
import { volumeOf } from './stats.js';

/** @typedef {import('./program.js').Plan} Plan */

/**
 * @param {number} weightKg
 * @param {number} perKg grams of protein per kg of body weight
 * @returns {number} integer grams
 */
export function proteinTarget(weightKg, perKg) {
  return Math.round(weightKg * perKg);
}

function doneSetCount(plan, sets) {
  return plan.exercises.reduce((sum, e) => {
    const done = sets.filter((s) => sameSlot(e.exerciseId, s.exerciseId)).length;
    return sum + Math.min(done, e.sets);
  }, 0);
}

function trainingRatio(plan, sets, recoveryCount, doneSets, plannedSets) {
  if (plan.type === 'rest') return sets.length > 0 ? 1 : Math.min(recoveryCount, RECOVERY_NEEDED) / RECOVERY_NEEDED;
  return plannedSets === 0 ? 0 : doneSets / plannedSets;
}

function proteinRatio(proteinG, targetG) {
  if (targetG <= 0) return 1;
  return Math.min(1, proteinG / (targetG * PROTEIN_FULL_RATIO));
}

/**
 * @param {{plan: Plan, sets: Array<{exerciseId: string}>, proteinG: number, proteinTargetG: number,
 *   weightLogged: boolean, recoveryCount: number}} day
 * @returns {{score: number, parts: {training: number, protein: number, weight: number},
 *   doneSets: number, plannedSets: number, recoveryCount: number, isRest: boolean}}
 */
export function computeScore({ plan, sets, proteinG, proteinTargetG, weightLogged, recoveryCount }) {
  const plannedSets = plannedSetCount(plan);
  const doneSets = doneSetCount(plan, sets);
  const parts = {
    training: Math.round(SCORE_PARTS.training * trainingRatio(plan, sets, recoveryCount, doneSets, plannedSets)),
    protein: Math.round(SCORE_PARTS.protein * proteinRatio(proteinG, proteinTargetG)),
    weight: weightLogged ? SCORE_PARTS.weight : 0,
  };
  return {
    score: parts.training + parts.protein + parts.weight,
    parts, doneSets, plannedSets, recoveryCount, isRest: plan.type === 'rest',
  };
}

/**
 * What is still missing today, in coach tone (SPEC 7.3).
 * @param {ReturnType<typeof computeScore>} result
 * @param {{proteinG: number, proteinTargetG: number}} day
 * @returns {string[]}
 */
export function coachLines(result, { proteinG, proteinTargetG }) {
  const lines = [];
  if (result.parts.training < SCORE_PARTS.training) {
    lines.push(result.isRest
      ? `회복 ${RECOVERY_NEEDED - Math.min(result.recoveryCount, RECOVERY_NEEDED)}개 더 해라`
      : `세트 ${result.plannedSets - result.doneSets}개 남았다`);
  }
  if (result.parts.protein < SCORE_PARTS.protein) lines.push(`단백질 ${proteinTargetG - proteinG}g 부족`);
  if (result.parts.weight === 0) lines.push('체중 안 쟀다');
  return lines;
}

function noteFor(plan, prs) {
  const base = plan.type === 'rest' ? '휴식일' : plan.name;
  if (prs.length === 0) return base;
  const names = prs.map((p) => EXERCISES[p.exerciseId]?.name ?? p.exerciseId).join(', ');
  return `${base} · ${names} PR`;
}

/**
 * Hub summary for one date, or null when the day has no records (SPEC 6.1).
 * @param {{plan: Plan, sets: Array<{exerciseId: string, kg: number, reps: number}>, proteinG: number,
 *   proteinTargetG: number, weightKg: number|null, bodyKg?: number, recoveryCount: number,
 *   prs: Array<{exerciseId: string}>, hasRecords: boolean}} day
 * @returns {{score: number, metrics: Record<string, number>, note: string}|null}
 */
export function buildDailySummary(day) {
  if (!day.hasRecords) return null;
  const result = computeScore({ ...day, weightLogged: day.weightKg !== null });
  const metrics = {
    volumeKg: volumeOf(day.sets, day.bodyKg ?? 0), sets: day.sets.length, plannedSets: result.plannedSets,
    proteinG: day.proteinG, proteinTargetG: day.proteinTargetG,
    ...(day.weightKg !== null ? { weightKg: day.weightKg } : {}),
  };
  return { score: result.score, metrics, note: noteFor(day.plan, day.prs) };
}
