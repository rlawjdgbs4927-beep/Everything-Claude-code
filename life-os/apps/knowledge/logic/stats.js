// Statistics for charts, heatmap, streak and reading pace. Pure functions.

import { addDays, dayOfYear, daysInYear, lastNDays, weekday } from './dates.js';

const HEAT_STEPS = Object.freeze([0.5, 1, 1.5]);
const WEEK = 7;

/**
 * @param {{date: string, minutes: number}[]} sessions
 * @returns {Record<string, number>} minutes per date key
 */
export function minutesByDate(sessions) {
  return sessions.reduce((acc, s) => ({ ...acc, [s.date]: (acc[s.date] ?? 0) + s.minutes }), {});
}

/**
 * @param {Record<string, number>} byDate
 * @param {string} endKey
 * @param {number} count
 * @returns {{date: string, value: number}[]} oldest first, missing days = 0
 */
export function series(byDate, endKey, count) {
  return lastNDays(endKey, count).map((date) => ({ date, value: byDate[date] ?? 0 }));
}

/**
 * @param {{value: number}[]} points
 * @returns {number} rounded mean (0 for empty)
 */
export function average(points) {
  if (points.length === 0) return 0;
  return Math.round(points.reduce((sum, p) => sum + p.value, 0) / points.length);
}

/**
 * Heatmap shade: 0 none, 1 under half the goal, 2 under goal, 3 goal met, 4 at least 1.5x goal.
 * @param {number} minutes
 * @param {number} goal
 * @returns {0|1|2|3|4}
 */
export function heatLevel(minutes, goal) {
  if (minutes <= 0) return 0;
  const ratio = goal > 0 ? minutes / goal : 1;
  const level = HEAT_STEPS.filter((step) => ratio >= step).length + 1;
  return /** @type {0|1|2|3|4} */ (level);
}

/**
 * GitHub-style grid: columns are weeks (Sunday first), last column holds endKey.
 * @param {Record<string, number>} byDate
 * @param {string} endKey
 * @param {number} goal
 * @param {number} [weeks]
 * @returns {{date: string, minutes: number, level: number, col: number, row: number}[]}
 */
export function heatmapCells(byDate, endKey, goal, weeks = 53) {
  const start = addDays(endKey, -(weeks - 1) * WEEK - weekday(endKey));
  const count = (weeks - 1) * WEEK + weekday(endKey) + 1;
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(start, i);
    const minutes = byDate[date] ?? 0;
    return { date, minutes, level: heatLevel(minutes, goal), col: Math.floor(i / WEEK), row: i % WEEK };
  });
}

/**
 * Consecutive days meeting the goal, ending today (or yesterday if today is not met yet).
 * @param {Record<string, number>} byDate
 * @param {number} goal
 * @param {string} today
 * @returns {number}
 */
export function goalStreak(byDate, goal, today) {
  const met = (key) => (byDate[key] ?? 0) >= goal;
  let day = met(today) ? today : addDays(today, -1);
  let streak = 0;
  while (met(day)) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

/**
 * Yearly reading goal pace.
 * @param {number} finished books finished this year
 * @param {number} goal books per year
 * @param {string} today
 * @returns {{expected: number, diff: number, projected: number}} expected by today (1 decimal), finished - expected, year-end projection
 */
export function readingPace(finished, goal, today) {
  const year = Number(today.slice(0, 4));
  const share = dayOfYear(today) / daysInYear(year);
  const expected = Math.round(goal * share * 10) / 10;
  return {
    expected,
    diff: Math.round((finished - expected) * 10) / 10,
    projected: Math.round(finished / share),
  };
}

/**
 * @param {{currentPage: number, totalPages: number}} book
 * @returns {number} 0..1
 */
export function bookProgress(book) {
  if (!book.totalPages) return 0;
  return Math.min(1, Math.max(0, book.currentPage / book.totalPages));
}

/**
 * @param {{subject: string, date: string}[]} sessions
 * @param {number} [limit]
 * @returns {string[]} distinct subjects, most recent first
 */
export function recentSubjects(sessions, limit = 6) {
  const sorted = [...sessions].sort((a, b) => b.date.localeCompare(a.date));
  return [...new Set(sorted.map((s) => s.subject))].slice(0, limit);
}
