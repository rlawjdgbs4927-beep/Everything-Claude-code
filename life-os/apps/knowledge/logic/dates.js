// Date-key math on 'YYYY-MM-DD' strings. Uses UTC internally so DST/offsets never shift a day.
// The key for "today" always comes from shared todayKey(); these helpers only do arithmetic.

const DAY_MS = 86_400_000;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const pad = (n) => String(n).padStart(2, '0');

function toMs(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromMs(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/**
 * @param {unknown} value
 * @returns {boolean} true for a real calendar date 'YYYY-MM-DD'
 */
export function isDateKey(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && fromMs(toMs(value)) === value;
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
 * @returns {number} whole days from `from` to `to` (negative if to is earlier)
 */
export function diffDays(from, to) {
  return Math.round((toMs(to) - toMs(from)) / DAY_MS);
}

/**
 * @param {string} endKey last day (inclusive)
 * @param {number} count
 * @returns {string[]} oldest first
 */
export function lastNDays(endKey, count) {
  return Array.from({ length: count }, (_, i) => addDays(endKey, i - count + 1));
}

/**
 * @param {string} key
 * @returns {number} 0 = Sunday
 */
export function weekday(key) {
  return new Date(toMs(key)).getUTCDay();
}

/**
 * @param {string} key
 * @returns {number} 1 for Jan 1
 */
export function dayOfYear(key) {
  return diffDays(`${key.slice(0, 4)}-01-01`, key) + 1;
}

/**
 * @param {number} year
 * @returns {number} 365 or 366
 */
export function daysInYear(year) {
  return diffDays(`${year}-01-01`, `${year + 1}-01-01`);
}

/**
 * @param {string} key
 * @returns {string} '12월 14일 (월)'
 */
export function formatKoreanDate(key) {
  const [, m, d] = key.split('-').map(Number);
  return `${m}월 ${d}일 (${WEEKDAYS[weekday(key)]})`;
}

/**
 * @param {string} key
 * @returns {string} '12/14'
 */
export function shortDate(key) {
  const [, m, d] = key.split('-').map(Number);
  return `${m}/${d}`;
}
