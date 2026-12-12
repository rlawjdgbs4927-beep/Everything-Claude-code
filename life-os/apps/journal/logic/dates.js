// Date-key helpers. Keys are 'YYYY-MM-DD' local dates produced by todayKey().
// Arithmetic is done in UTC on the key's parts, so the device time zone never shifts a day.

const DAY_MS = 24 * 60 * 60 * 1000;
const KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const pad = (n) => String(n).padStart(2, '0');

function toMs(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromMs(ms) {
  const dt = new Date(ms);
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

/**
 * @param {unknown} value
 * @returns {boolean} true for a real calendar date in YYYY-MM-DD form
 */
export function isDateKey(value) {
  return typeof value === 'string' && KEY_PATTERN.test(value) && fromMs(toMs(value)) === value;
}

/**
 * @param {string} key
 * @param {number} days
 * @returns {string}
 */
export function addDays(key, days) {
  return fromMs(toMs(key) + days * DAY_MS);
}

/**
 * @param {string} from
 * @param {string} to
 * @returns {number} whole days from `from` to `to`
 */
export function diffDays(from, to) {
  return Math.round((toMs(to) - toMs(from)) / DAY_MS);
}

/**
 * @param {string} endKey
 * @param {number} count
 * @returns {string[]} `count` keys ending on endKey, oldest first
 */
export function lastNDays(endKey, count) {
  return Array.from({ length: count }, (_, i) => addDays(endKey, i - count + 1));
}

/**
 * @param {string} key
 * @returns {number} 0 = Sunday … 6 = Saturday
 */
export function dayOfWeek(key) {
  return new Date(toMs(key)).getUTCDay();
}

/**
 * @param {string} key
 * @returns {string} Monday of that week
 */
export function weekStart(key) {
  const offset = (dayOfWeek(key) + 6) % 7;
  return addDays(key, -offset);
}

/**
 * @param {string} key
 * @returns {string[]} Monday..Sunday of the week containing key
 */
export function weekDays(key) {
  const start = weekStart(key);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/**
 * @param {string} key
 * @returns {string} e.g. '12월 12일 (토)'
 */
export function formatKoreanDate(key) {
  const [, m, d] = key.split('-').map(Number);
  return `${m}월 ${d}일 (${WEEKDAYS[dayOfWeek(key)]})`;
}
