// Repeated-mistake detection on the "못한 것" line, plus word frequency.

import { REPEAT } from './constants.js';
import { diffDays } from './dates.js';
import { charCount, similarity, tokenize } from './text.js';

function inWindow(date, today, windowDays) {
  const age = diffDays(date, today);
  return age > 0 && age <= windowDays;
}

/**
 * @param {string} text today's "못한 것"
 * @param {Array<{date: string, bad: string}>} entries
 * @param {string} today
 * @param {{windowDays?: number, similarity?: number}} [options]
 * @returns {{ count: number, matches: Array<{date: string, bad: string}> }} count includes today (0 if text empty)
 */
export function findRepeats(text, entries, today, options = {}) {
  if (charCount(text) === 0) return { count: 0, matches: [] };
  const windowDays = options.windowDays ?? REPEAT.windowDays;
  const minSimilarity = options.similarity ?? REPEAT.similarity;
  const matches = entries
    .filter((entry) => inWindow(entry.date, today, windowDays))
    .filter((entry) => similarity(text, entry.bad) >= minSimilarity)
    .sort((a, b) => a.date.localeCompare(b.date));
  return { count: matches.length + 1, matches };
}

/**
 * @param {string} text
 * @param {Array<{date: string, bad: string}>} entries
 * @param {string} today
 * @returns {string|null} warning text once the same mistake reaches the threshold
 */
export function repeatWarning(text, entries, today) {
  const { count } = findRepeats(text, entries, today);
  return count >= REPEAT.threshold ? `같은 실수 ${count}번째다` : null;
}

/**
 * Groups the last 30 days of "못한 것" (including endKey) into clusters of similar lines.
 * @param {Array<{date: string, bad: string}>} entries
 * @param {string} endKey
 * @returns {Array<{ label: string, count: number, dates: string[] }>} clusters with 3+ hits, biggest first
 */
export function recurringClusters(entries, endKey) {
  const recent = entries
    .filter((entry) => charCount(entry.bad) > 0)
    .filter((entry) => {
      const age = diffDays(entry.date, endKey);
      return age >= 0 && age < REPEAT.windowDays;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  const clusters = recent.reduce((acc, entry) => {
    const index = acc.findIndex((c) => similarity(c.label, entry.bad) >= REPEAT.similarity);
    if (index === -1) return [...acc, { label: entry.bad, count: 1, dates: [entry.date] }];
    return acc.map((c, i) => (i === index ? { ...c, count: c.count + 1, dates: [...c.dates, entry.date] } : c));
  }, []);
  return clusters
    .filter((c) => c.count >= REPEAT.threshold)
    .sort((a, b) => b.count - a.count);
}

/**
 * @param {string[]} texts
 * @param {number} limit
 * @returns {Array<{word: string, count: number}>} words used 2+ times, most frequent first
 */
export function topWords(texts, limit) {
  const counts = texts.flatMap(tokenize).reduce(
    (map, word) => new Map(map).set(word, (map.get(word) ?? 0) + 1),
    new Map(),
  );
  return [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word, count]) => ({ word, count }));
}
