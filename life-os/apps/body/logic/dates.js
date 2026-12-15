// Pure date-key helpers. Keys are local YYYY-MM-DD strings made by todayKey();
// arithmetic runs in UTC on the pure date so no time zone can shift the day.

import { WEEKDAY_NAMES } from './constants.js';

const DATE_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

function toUtc(key) {
  const [, y, m, d] = DATE_KEY.exec(key);
  return Date.UTC(Number(y), Number(m) - 1, Number(d));
}

function fromUtc(ms) {
  return new Date(ms).toISOString().slice(0, 10); // UTC math on a pure date: safe here
}

/**
 * @param {unknown} value
 * @returns {boolean} true for a real calendar date in YYYY-MM-DD form
 */
export function isDateKey(value) {
  if (typeof value !== 'string' || !DATE_KEY.test(value)) return false;
  return fromUtc(toUtc(value)) === value;
}

/**
 * @param {string} key
 * @param {number} days may be negative
 * @returns {string}
 */
export function addDays(key, days) {
  return fromUtc(toUtc(key) + days * DAY_MS);
}

/**
 * @param {string} key
 * @returns {number} 0 = Sunday ... 6 = Saturday
 */
export function weekdayOf(key) {
  return new Date(toUtc(key)).getUTCDay();
}

/**
 * @param {string} end last day (inclusive)
 * @param {number} count number of days
 * @returns {string[]} oldest first
 */
export function dateRange(end, count) {
  return Array.from({ length: count }, (_, i) => addDays(end, i - count + 1));
}

/**
 * @param {string} key
 * @returns {string} '12월 15일 (화)'
 */
export function formatKoreanDate(key) {
  const [, , m, d] = DATE_KEY.exec(key);
  return `${Number(m)}월 ${Number(d)}일 (${WEEKDAY_NAMES[weekdayOf(key)]})`;
}
