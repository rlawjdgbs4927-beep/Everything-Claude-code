// Statistics for the 기록 screen: daily minutes, streaks, where the time went. Pure functions.

import { addDays, dateRange, daysInMonth } from './dates.js';
import { yearBucket } from './goals.js';

/**
 * @param {{date: string, minutes: number}[]} logs
 * @param {string} end
 * @param {number} days
 * @returns {{date: string, value: number|null}[]} null = no log that day
 */
export function minutesSeries(logs, end, days) {
  const totals = logs.reduce((m, l) => m.set(l.date, (m.get(l.date) ?? 0) + l.minutes), new Map());
  return dateRange(end, days).map((date) => ({ date, value: totals.has(date) ? totals.get(date) : null }));
}

/**
 * Consecutive days with at least one log, ending today (or yesterday while today is still open).
 * @param {{date: string}[]} logs
 * @param {string} today
 * @returns {number}
 */
export function currentStreak(logs, today) {
  const days = new Set(logs.map((l) => l.date));
  let cursor = days.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (days.has(cursor)) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

/**
 * @param {{date: string}[]} logs
 * @returns {number} longest run of consecutive days with logs
 */
export function bestStreak(logs) {
  const days = [...new Set(logs.map((l) => l.date))].sort();
  let best = 0;
  let run = 0;
  days.forEach((day, i) => {
    run = i > 0 && addDays(days[i - 1], 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

/**
 * Minutes per 1-year goal between two dates (inclusive). Tasks without a goal go to "연결 없음".
 * @param {{logs: any[], tasks: any[], goals: any[]}} data
 * @param {string} from
 * @param {string} to
 * @returns {{id: string|null, title: string, minutes: number}[]} largest first
 */
export function allocation({ logs, tasks, goals }, from, to) {
  const taskById = new Map(tasks.map((t) => [t.id, t]));
  const goalById = new Map(goals.map((g) => [g.id, g]));
  const buckets = new Map();
  logs.filter((l) => l.date >= from && l.date <= to).forEach((l) => {
    const bucket = yearBucket(taskById.get(l.taskId)?.goalId ?? null, goalById);
    const key = bucket?.id ?? null;
    const prev = buckets.get(key) ?? { id: key, title: bucket?.title ?? '연결 없음', minutes: 0 };
    buckets.set(key, { ...prev, minutes: prev.minutes + l.minutes });
  });
  return [...buckets.values()].sort((a, b) => b.minutes - a.minutes);
}

/**
 * Every day of a month with its logged minutes (for the heat calendar).
 * @param {{date: string, minutes: number}[]} logs
 * @param {string} month YYYY-MM
 * @returns {{date: string, minutes: number}[]}
 */
export function monthGrid(logs, month) {
  const total = daysInMonth(month);
  return Array.from({ length: total }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, '0')}`;
    return { date, minutes: logs.filter((l) => l.date === date).reduce((s, l) => s + l.minutes, 0) };
  });
}

/**
 * Heat level 0..4 relative to the daily target.
 * @param {number} minutes
 * @param {number} target
 * @returns {0|1|2|3|4}
 */
export function heatLevel(minutes, target) {
  if (minutes <= 0) return 0;
  const ratio = minutes / Math.max(1, target);
  if (ratio < 0.5) return 1;
  if (ratio < 1) return 2;
  return ratio < 2 ? 3 : 4;
}
