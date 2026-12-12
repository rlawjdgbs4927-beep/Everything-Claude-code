// Trends and streaks over journal entries. Pure functions.

import { addDays, lastNDays } from './dates.js';
import { isComplete, isOnTime, scoreEntry } from './score.js';

/**
 * @param {Array<{date: string, updatedAt?: string}>} entries
 * @returns {Map<string, any>} date -> most recently updated entry
 */
export function indexByDate(entries) {
  return entries.reduce((map, entry) => {
    const current = map.get(entry.date);
    const newer = !current || String(entry.updatedAt ?? '') >= String(current.updatedAt ?? '');
    return newer ? new Map(map).set(entry.date, entry) : map;
  }, new Map());
}

/**
 * Streak of days with a complete, on-time entry. Today not yet written does not break it.
 * @param {any[]} entries
 * @param {string} today
 * @param {number} minChars
 * @returns {{ current: number, best: number }}
 */
export function writingStreak(entries, today, minChars) {
  const byDate = indexByDate(entries);
  const counts = (date) => {
    const entry = byDate.get(date);
    return Boolean(entry) && isComplete(entry, minChars) && isOnTime(entry);
  };
  let cursor = counts(today) ? today : addDays(today, -1);
  let current = 0;
  while (counts(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  const dates = [...byDate.keys()].filter(counts).sort();
  const { best } = dates.reduce((acc, date) => {
    const run = acc.prev && addDays(acc.prev, 1) === date ? acc.run + 1 : 1;
    return { prev: date, run, best: Math.max(acc.best, run) };
  }, { prev: null, run: 0, best: 0 });
  return { current, best: Math.max(best, current) };
}

/**
 * @param {any[]} entries
 * @param {string} endKey
 * @param {number} days
 * @returns {Array<{date: string, value: number|null}>}
 */
export function moodSeries(entries, endKey, days) {
  const byDate = indexByDate(entries);
  return lastNDays(endKey, days).map((date) => ({ date, value: byDate.get(date)?.mood ?? null }));
}

/**
 * @param {any[]} entries
 * @param {string} endKey
 * @param {number} days
 * @param {number} minChars
 * @returns {Array<{date: string, value: number|null}>}
 */
export function scoreSeries(entries, endKey, days, minChars) {
  const byDate = indexByDate(entries);
  return lastNDays(endKey, days).map((date) => {
    const entry = byDate.get(date);
    return { date, value: entry ? scoreEntry(entry, minChars).score : null };
  });
}

/**
 * Share of "yesterday's fix" promises that were kept, over the last `days` days.
 * @param {any[]} entries
 * @param {string} endKey
 * @param {number} days
 * @returns {{ kept: number, missed: number, rate: number|null }} rate in % (integer)
 */
export function keptRate(entries, endKey, days) {
  const window = new Set(lastNDays(endKey, days));
  const checked = [...indexByDate(entries).values()]
    .filter((entry) => window.has(entry.date) && entry.prevFixKept != null);
  const kept = checked.filter((entry) => entry.prevFixKept === true).length;
  const missed = checked.length - kept;
  return { kept, missed, rate: checked.length ? Math.round((kept / checked.length) * 100) : null };
}

/**
 * @param {Array<number|null>} values
 * @returns {number|null} mean rounded to one decimal, ignoring nulls
 */
export function average(values) {
  const nums = values.filter((v) => typeof v === 'number');
  if (!nums.length) return null;
  return Math.round((nums.reduce((s, n) => s + n, 0) / nums.length) * 10) / 10;
}
