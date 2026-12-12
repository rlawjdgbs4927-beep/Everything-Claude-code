// Daily journal score (0-100) and the summary written for the hub.
//   3 lines × 25 (each must reach minChars) + mood 15 + on-time 10.
//   On time = all three lines completed on the entry's own calendar day (deadline 23:59).

import { LINES, POINTS } from './constants.js';
import { charCount } from './text.js';

const NOTE_MAX = 40;

/**
 * @typedef {object} Entry
 * @property {string} date
 * @property {string} good
 * @property {string} bad
 * @property {string} fix
 * @property {number|null} mood
 * @property {string[]} tags
 * @property {boolean|null} prevFixKept
 * @property {string|null} completedOn date key when all three lines were first complete
 */

/**
 * @param {Entry} entry
 * @param {number} minChars
 * @returns {boolean} all three lines reach minChars
 */
export function isComplete(entry, minChars) {
  return LINES.every(({ key }) => charCount(entry[key]) >= minChars);
}

/**
 * @param {Entry} entry
 * @returns {boolean} anything at all was recorded
 */
export function hasContent(entry) {
  return LINES.some(({ key }) => charCount(entry[key]) > 0)
    || entry.mood != null
    || (Array.isArray(entry.tags) && entry.tags.length > 0);
}

/**
 * @param {Entry} entry
 * @returns {boolean} completed on its own date
 */
export function isOnTime(entry) {
  return Boolean(entry.completedOn) && entry.completedOn === entry.date;
}

/**
 * @param {Entry} entry
 * @param {number} minChars
 * @returns {{ score: number, breakdown: { lines: number[], mood: number, onTime: number } }}
 */
export function scoreEntry(entry, minChars) {
  const lines = LINES.map(({ key }) => (charCount(entry[key]) >= minChars ? POINTS.line : 0));
  const mood = entry.mood != null ? POINTS.mood : 0;
  const onTime = isComplete(entry, minChars) && isOnTime(entry) ? POINTS.onTime : 0;
  const score = lines.reduce((sum, n) => sum + n, 0) + mood + onTime;
  return { score, breakdown: { lines, mood, onTime } };
}

/**
 * @param {Entry} entry
 * @param {number} minChars
 * @returns {string[]} coach messages for what is still missing
 */
export function missingItems(entry, minChars) {
  const lines = LINES
    .filter(({ key }) => charCount(entry[key]) < minChars)
    .map(({ key, label }) => `${label} ${minChars - charCount(entry[key])}자 더 써라`);
  return entry.mood == null ? [...lines, '감정 점수 안 찍었다'] : lines;
}

function truncate(text, max) {
  const chars = [...text.trim()];
  return chars.length > max ? `${chars.slice(0, max - 1).join('')}…` : chars.join('');
}

/**
 * @param {Entry} entry
 * @param {number} minChars
 * @returns {{ score: number, metrics: Record<string, number>, note: string } | null} null if nothing recorded
 */
export function buildDailySummary(entry, minChars) {
  if (!hasContent(entry)) return null;
  const { score, breakdown } = scoreEntry(entry, minChars);
  const linesDone = breakdown.lines.filter((n) => n > 0).length;
  const metrics = {
    ...(entry.mood != null ? { mood: entry.mood } : {}),
    linesDone,
    onTime: breakdown.onTime > 0 ? 1 : 0,
    ...(entry.prevFixKept != null ? { prevFixKept: entry.prevFixKept ? 1 : 0 } : {}),
  };
  const note = linesDone === LINES.length ? `내일: ${truncate(entry.fix, NOTE_MAX)}` : `회고 ${linesDone}/3줄`;
  return { score, metrics, note };
}
