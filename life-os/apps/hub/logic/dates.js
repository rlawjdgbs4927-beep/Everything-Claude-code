// Date-key helpers. Keys are 'YYYY-MM-DD' local dates from todayKey() (SPEC 5.1).
// Arithmetic runs in UTC on the key's parts, so the device time zone never shifts a day.

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTES_PER_DAY = 24 * 60;
const KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const DAYS_PER_WEEK = 7;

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
 * @param {string} from
 * @param {string} to
 * @returns {string[]} every key from `from` to `to`, inclusive; [] when from > to
 */
export function dateRange(from, to) {
  const count = diffDays(from, to) + 1;
  return count > 0 ? Array.from({ length: count }, (_, i) => addDays(from, i)) : [];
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
 * @returns {string} the Monday of key's week (weeks run Monday to Sunday)
 */
export function weekStart(key) {
  return addDays(key, -((dayOfWeek(key) + 6) % DAYS_PER_WEEK));
}

/**
 * @param {string} key
 * @returns {string} '12월 17일 (목)'
 */
export function formatKoreanDate(key) {
  const [, m, d] = key.split('-').map(Number);
  return `${m}월 ${d}일 (${WEEKDAYS[dayOfWeek(key)]})`;
}

/**
 * @param {string} key
 * @returns {string} '12/17'
 */
export function formatShortDate(key) {
  const [, m, d] = key.split('-').map(Number);
  return `${m}/${d}`;
}

/**
 * Minutes left before the 23:59 deadline (SPEC 6.3), rounded up.
 * @param {Date} now
 * @returns {number}
 */
export function minutesUntilDeadline(now) {
  const elapsed = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  return Math.ceil(MINUTES_PER_DAY - elapsed);
}

/**
 * Calendar cells for a month, Monday first, padded with null to whole weeks.
 * @param {string} month 'YYYY-MM'
 * @returns {(string|null)[]}
 */
export function monthGrid(month) {
  const first = `${month}-01`;
  const [y, m] = month.split('-').map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (dayOfWeek(first) + 6) % DAYS_PER_WEEK;
  const cells = [...Array(lead).fill(null), ...dateRange(first, addDays(first, days - 1))];
  const trail = (DAYS_PER_WEEK - (cells.length % DAYS_PER_WEEK)) % DAYS_PER_WEEK;
  return [...cells, ...Array(trail).fill(null)];
}

/**
 * @param {string} month 'YYYY-MM'
 * @param {number} delta months to move
 * @returns {string} 'YYYY-MM'
 */
export function addMonths(month, delta) {
  const [y, m] = month.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}`;
}
