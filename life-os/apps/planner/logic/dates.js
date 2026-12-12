// Date helpers. Keys are local calendar dates 'YYYY-MM-DD' (Asia/Seoul device).
// Weeks start on Monday. Never use toISOString() for date keys.
import { todayKey } from '../../../shared/store.js';

export const DAY_NAMES = Object.freeze(['일', '월', '화', '수', '목', '금', '토']);
export const TIME_ZONE = 'Asia/Seoul';
const SEOUL_OFFSET = '+09:00'; // Korea has no daylight saving time.
const KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const NOON = 12;

/**
 * @param {string} key YYYY-MM-DD
 * @returns {Date} local noon of that day (noon avoids edge cases around midnight)
 */
export function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, NOON);
}

/** @param {unknown} key @returns {boolean} */
export function isValidKey(key) {
  if (typeof key !== 'string' || !KEY_PATTERN.test(key)) return false;
  return todayKey(parseKey(key)) === key;
}

/** @param {string} key @param {number} n @returns {string} */
export function addDays(key, n) {
  const d = parseKey(key);
  return todayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, NOON));
}

/** @param {string} key @returns {number} 0 = Sunday ... 6 = Saturday */
export function dayOfWeek(key) {
  return parseKey(key).getDay();
}

/** @param {string} key @returns {string} Monday of that week */
export function weekStartOf(key) {
  return addDays(key, -((dayOfWeek(key) + 6) % 7));
}

/** @param {string} start Monday key @returns {string[]} 7 keys */
export function weekDays(start) {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** @param {string} endKey @param {number} n @returns {string[]} ascending, ending at endKey */
export function lastNDays(endKey, n) {
  return Array.from({ length: n }, (_, i) => addDays(endKey, i - (n - 1)));
}

/** @param {string} key @returns {string} e.g. '12월 12일 (토)' */
export function formatDateLabel(key) {
  const d = parseKey(key);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DAY_NAMES[d.getDay()]})`;
}

/** @param {string} key @returns {string} e.g. '12/12' */
export function formatShortDate(key) {
  const d = parseKey(key);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

/** @param {number} minutes @returns {string} e.g. '1시간 25분' */
export function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}분`;
  return m === 0 ? `${h}시간` : `${h}시간 ${m}분`;
}

/** @param {string} key @returns {string} YYYY-MM */
export function monthKey(key) {
  return key.slice(0, 7);
}

/** @param {unknown} t @returns {boolean} HH:MM, 00:00-23:59 */
export function isValidTime(t) {
  return typeof t === 'string' && TIME_PATTERN.test(t);
}

/** @param {string} start HH:MM @param {string} end HH:MM @returns {number} */
export function minutesBetween(start, end) {
  const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  return toMin(end) - toMin(start);
}

/** @param {string} key @param {string} [time] @returns {string} RFC3339 in Seoul time */
export function seoulIso(key, time = '00:00') {
  return `${key}T${time}:00${SEOUL_OFFSET}`;
}

/**
 * @param {Date} date
 * @param {string} [timeZone]
 * @returns {{date: string, time: string}}
 */
export function zonedParts(date, timeZone = TIME_ZONE) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type).value;
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` };
}
