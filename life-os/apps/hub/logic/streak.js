// Streak and warning rules (SPEC 6.3). Inputs are finished days, oldest first.

import { RED_FAIL_DAYS, SCORED_APPS, YELLOW_FAIL_DAYS } from './constants.js';

/**
 * @param {{pass: boolean}[]} days finished days, oldest first
 * @returns {{current: number, longest: number, failRun: number, passDays: number}}
 */
export function streakStats(days) {
  let run = 0;
  let longest = 0;
  let failRun = 0;
  let passDays = 0;
  days.forEach(({ pass }) => {
    run = pass ? run + 1 : 0;
    failRun = pass ? 0 : failRun + 1;
    passDays += pass ? 1 : 0;
    longest = Math.max(longest, run);
  });
  return { current: run, longest, failRun, passDays };
}

/**
 * @param {number} failRun consecutive failed days up to yesterday
 * @returns {'none'|'yellow'|'red'}
 */
export function warningLevel(failRun) {
  if (failRun >= RED_FAIL_DAYS) return 'red';
  if (failRun >= YELLOW_FAIL_DAYS) return 'yellow';
  return 'none';
}

/**
 * The app to call out in warning mode: lowest average score over the failed days.
 * @param {{scores: Record<string, number>}[]} days
 * @returns {{id: string, name: string, weight: number, average: number}|null}
 */
export function weakestApp(days) {
  if (days.length === 0) return null;
  const rows = SCORED_APPS.map((app) => ({
    ...app,
    average: Math.round(days.reduce((sum, d) => sum + (d.scores[app.id] ?? 0), 0) / days.length),
  }));
  return rows.sort((a, b) => a.average - b.average || b.weight - a.weight)[0];
}
