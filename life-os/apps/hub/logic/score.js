// Daily total (SPEC 6.3): Σ(app score × weight) / 100. Pure functions only.

import { PASS_SCORE, PERFECT_SCORE, SCORED_APPS } from './constants.js';

/**
 * Scores come from other apps' storage: never trust them (SPEC 9).
 * @param {unknown} value
 * @returns {number} integer 0-100; anything that is not a number counts as 0
 */
export function sanitizeScore(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.round(Math.min(PERFECT_SCORE, Math.max(0, value)));
}

/**
 * @param {Record<string, Record<string, {score?: unknown}>>} dailies appId -> date -> summary
 * @param {string} date
 * @returns {Record<string, number>} every scored app; no summary = 0 (SPEC 6.1)
 */
export function scoresFor(dailies, date) {
  return Object.fromEntries(SCORED_APPS.map(({ id }) => [id, sanitizeScore(dailies[id]?.[date]?.score)]));
}

const exactTotal = (scores) => SCORED_APPS.reduce((sum, { id, weight }) => sum + ((scores[id] ?? 0) * weight) / 100, 0);

/**
 * Floors so that 69.75 stays a fail: no rounding up into a pass.
 * @param {Record<string, number>} scores
 * @returns {number} integer 0-100
 */
export function dayTotal(scores) {
  return Math.floor(exactTotal(scores) + 1e-9);
}

/**
 * @param {Record<string, number>} scores
 * @returns {{id: string, name: string, weight: number, score: number, points: number, potential: number}[]}
 */
export function breakdown(scores) {
  return SCORED_APPS.map(({ id, name, weight }) => {
    const score = scores[id] ?? 0;
    return { id, name, weight, score, points: (score * weight) / 100, potential: ((PERFECT_SCORE - score) * weight) / 100 };
  });
}

const byPotential = (a, b) => b.potential - a.potential || b.weight - a.weight;

/**
 * @param {Record<string, number>} scores
 * @returns {ReturnType<typeof breakdown>[number]|null} the app with the most points left, null when all are 100
 */
export function biggestGap(scores) {
  const [top] = breakdown(scores).sort(byPotential);
  return top && top.potential > 0 ? top : null;
}

/**
 * The fewest app raises that lift today to PASS_SCORE: biggest gaps first,
 * the last app only as far as needed.
 * @param {Record<string, number>} scores
 * @returns {{need: number, reachable: boolean, steps: {id: string, from: number, to: number, gain: number}[]}}
 */
export function passRoute(scores) {
  const need = Math.max(0, PASS_SCORE - exactTotal(scores));
  const steps = [];
  let left = need;
  for (const row of breakdown(scores).sort(byPotential)) {
    if (left <= 1e-9 || row.potential <= 0) break;
    const gain = Math.min(row.potential, left);
    const to = Math.min(PERFECT_SCORE, Math.ceil(row.score + (gain * 100) / row.weight - 1e-9));
    steps.push({ id: row.id, from: row.score, to, gain: Math.ceil(gain - 1e-9) });
    left -= gain;
  }
  return { need: need > 1e-9 ? Math.ceil(need - 1e-9) : 0, reachable: left <= 1e-9, steps };
}
