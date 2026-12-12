// Weekly review (Monday..Sunday) built from daily entries.

import { LINES } from './constants.js';
import { weekDays } from './dates.js';
import { isComplete } from './score.js';
import { average, indexByDate, keptRate } from './stats.js';
import { topWords } from './patterns.js';

const TOP_LIMIT = 5;

function countTags(entries) {
  const counts = entries.flatMap((e) => e.tags ?? []).reduce(
    (map, tag) => new Map(map).set(tag, (map.get(tag) ?? 0) + 1),
    new Map(),
  );
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, TOP_LIMIT)
    .map(([word, count]) => ({ word, count }));
}

/**
 * @param {any[]} entries
 * @param {string} anyDay any date inside the week
 * @param {number} minChars
 * @returns {{
 *   start: string, end: string,
 *   days: Array<{date: string, entry: any|null, complete: boolean}>,
 *   written: number, avgMood: number|null,
 *   kept: {kept: number, missed: number, rate: number|null},
 *   topWords: Array<{word: string, count: number}>,
 *   topTags: Array<{word: string, count: number}>,
 * }}
 */
export function weekSummary(entries, anyDay, minChars) {
  const keys = weekDays(anyDay);
  const byDate = indexByDate(entries);
  const days = keys.map((date) => {
    const entry = byDate.get(date) ?? null;
    return { date, entry, complete: Boolean(entry) && isComplete(entry, minChars) };
  });
  const weekEntries = days.map((d) => d.entry).filter(Boolean);
  const texts = weekEntries.flatMap((entry) => LINES.map(({ key }) => entry[key] ?? ''));
  return {
    start: keys[0],
    end: keys[6],
    days,
    written: days.filter((d) => d.complete).length,
    avgMood: average(weekEntries.map((e) => e.mood)),
    kept: keptRate(weekEntries, keys[6], 7),
    topWords: topWords(texts, TOP_LIMIT),
    topTags: countTags(weekEntries),
  };
}
