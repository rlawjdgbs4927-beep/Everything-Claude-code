// Date helpers on 'YYYY-MM-DD' keys. All math is done on calendar parts in UTC,
// so the result never depends on the device time zone (today itself comes from todayKey()).

const DAY_MS = 86_400_000;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const pad = (n) => String(n).padStart(2, '0');

/**
 * @param {number} y
 * @param {number} m 1-12
 * @param {number} d
 * @returns {string}
 */
export function toKey(y, m, d) {
  return `${y}-${pad(m)}-${pad(d)}`;
}

/**
 * @param {string} key
 * @returns {{y: number, m: number, d: number}}
 */
export function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return { y, m, d };
}

/**
 * @param {unknown} value
 * @returns {boolean} true for a real calendar date in YYYY-MM-DD form
 */
export function isDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const { y, m, d } = parseKey(value);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

const toUtc = (key) => {
  const { y, m, d } = parseKey(key);
  return Date.UTC(y, m - 1, d);
};

const fromUtc = (ms) => {
  const date = new Date(ms);
  return toKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
};

/**
 * @param {string} key
 * @param {number} days
 * @returns {string}
 */
export function addDays(key, days) {
  return fromUtc(toUtc(key) + days * DAY_MS);
}

/**
 * @param {string} from
 * @param {string} to
 * @returns {number} whole days from `from` to `to` (negative if `to` is earlier)
 */
export function daysBetween(from, to) {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

/**
 * @param {number} y
 * @param {number} m 1-12
 * @returns {number}
 */
export function daysInMonth(y, m) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/**
 * Due date of a payment day in a month; day 31 becomes the last day of short months.
 * @param {number} y
 * @param {number} m 1-12
 * @param {number} day
 * @returns {string}
 */
export function dueDateIn(y, m, day) {
  return toKey(y, m, Math.min(day, daysInMonth(y, m)));
}

const shiftMonth = (y, m, delta) => {
  const index = y * 12 + (m - 1) + delta;
  return { y: Math.floor(index / 12), m: (index % 12) + 1 };
};

/**
 * Budget period (one "month") that contains the date. startDay 1-28 = the day money arrives.
 * @param {string} date
 * @param {number} startDay
 * @returns {{start: string, end: string}} inclusive range
 */
export function periodFor(date, startDay) {
  const { y, m, d } = parseKey(date);
  const base = d >= startDay ? { y, m } : shiftMonth(y, m, -1);
  const next = shiftMonth(base.y, base.m, 1);
  return { start: toKey(base.y, base.m, startDay), end: addDays(toKey(next.y, next.m, startDay), -1) };
}

/**
 * @param {{start: string}} period
 * @param {number} startDay
 * @returns {{start: string, end: string}}
 */
export function previousPeriod(period, startDay) {
  return periodFor(addDays(period.start, -1), startDay);
}

/**
 * @param {{start: string}} period
 * @param {number} startDay
 * @returns {{start: string, end: string}}
 */
export function nextPeriod(period, startDay) {
  const { end } = periodFor(period.start, startDay);
  return periodFor(addDays(end, 1), startDay);
}

/**
 * @param {string} key
 * @returns {string} e.g. '12월 13일 (일)'
 */
export function formatKoreanDate(key) {
  const { m, d } = parseKey(key);
  return `${m}월 ${d}일 (${WEEKDAYS[new Date(toUtc(key)).getUTCDay()]})`;
}

/**
 * @param {{start: string, end: string}} period
 * @returns {string} e.g. '12.1 ~ 12.31'
 */
export function formatPeriod(period) {
  const a = parseKey(period.start);
  const b = parseKey(period.end);
  return `${a.m}.${a.d} ~ ${b.m}.${b.d}`;
}

/**
 * @param {string} from
 * @param {string} to
 * @returns {string[]} every date key from..to inclusive (empty if to < from)
 */
export function dateRange(from, to) {
  const count = daysBetween(from, to) + 1;
  return Array.from({ length: Math.max(0, count) }, (_, i) => addDays(from, i));
}
