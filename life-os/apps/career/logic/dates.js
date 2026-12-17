// Pure date helpers. Day keys are local YYYY-MM-DD strings made by todayKey();
// arithmetic runs in UTC on the pure date so no time zone can shift the day.

const DATE_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_KEY = /^(\d{4})-(0[1-9]|1[0-2])$/;
const QUARTER_KEY = /^(\d{4})-Q([1-4])$/;
const DAY_MS = 86_400_000;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function toUtc(key) {
  const [, y, m, d] = DATE_KEY.exec(key);
  return Date.UTC(Number(y), Number(m) - 1, Number(d));
}

function fromUtc(ms) {
  return new Date(ms).toISOString().slice(0, 10); // UTC math on a pure date: safe here
}

const pad = (n) => String(n).padStart(2, '0');

/**
 * @param {unknown} value
 * @returns {boolean} true for a real calendar date in YYYY-MM-DD form
 */
export function isDateKey(value) {
  if (typeof value !== 'string' || !DATE_KEY.test(value)) return false;
  return fromUtc(toUtc(value)) === value;
}

/** @param {unknown} value @returns {boolean} YYYY-MM */
export function isMonthKey(value) {
  return typeof value === 'string' && MONTH_KEY.test(value);
}

/** @param {unknown} value @returns {boolean} YYYY-Qn */
export function isQuarterKey(value) {
  return typeof value === 'string' && QUARTER_KEY.test(value);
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
 * @param {string} from
 * @param {string} to
 * @returns {number} whole days from `from` to `to` (negative if `to` is earlier)
 */
export function diffDays(from, to) {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

/**
 * @param {string} end last day (inclusive)
 * @param {number} count
 * @returns {string[]} oldest first
 */
export function dateRange(end, count) {
  return Array.from({ length: count }, (_, i) => addDays(end, i - count + 1));
}

/** @param {string} dateKey @returns {string} YYYY-MM */
export function monthKey(dateKey) {
  return dateKey.slice(0, 7);
}

/** @param {string} month YYYY-MM @returns {string} the month before */
export function prevMonth(month) {
  const [y, m] = month.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${pad(m - 1)}`;
}

/** @param {string} month YYYY-MM @returns {number} */
export function daysInMonth(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** @param {string} month YYYY-MM @returns {string} '2026년 12월' */
export function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return `${y}년 ${m}월`;
}

/** @param {string} dateKey @returns {string} YYYY-Qn */
export function quarterOf(dateKey) {
  const [y, m] = dateKey.split('-').map(Number);
  return `${y}-Q${Math.ceil(m / 3)}`;
}

/**
 * @param {string} quarter YYYY-Qn
 * @returns {{start: string, end: string}} first and last day
 */
export function quarterRange(quarter) {
  const [, y, q] = QUARTER_KEY.exec(quarter);
  const startMonth = (Number(q) - 1) * 3 + 1;
  const endMonth = `${y}-${pad(startMonth + 2)}`;
  return { start: `${y}-${pad(startMonth)}-01`, end: `${endMonth}-${pad(daysInMonth(endMonth))}` };
}

/** @param {string} quarter @returns {string} */
export function nextQuarter(quarter) {
  const [, y, q] = QUARTER_KEY.exec(quarter);
  return Number(q) === 4 ? `${Number(y) + 1}-Q1` : `${y}-Q${Number(q) + 1}`;
}

/** @param {string} quarter @returns {string} */
export function prevQuarter(quarter) {
  const [, y, q] = QUARTER_KEY.exec(quarter);
  return Number(q) === 1 ? `${Number(y) - 1}-Q4` : `${y}-Q${Number(q) - 1}`;
}

/** @param {string} quarter @returns {string} '2027년 1분기' */
export function quarterLabel(quarter) {
  const [, y, q] = QUARTER_KEY.exec(quarter);
  return `${y}년 ${q}분기`;
}

function elapsed(start, end, today) {
  const total = diffDays(start, end) + 1;
  const done = Math.min(total, Math.max(0, diffDays(start, today) + 1));
  return done / total;
}

/** @param {string} today @returns {number} 0..1, today counted as started */
export function quarterElapsed(today) {
  const { start, end } = quarterRange(quarterOf(today));
  return elapsed(start, end, today);
}

/** @param {string} today @returns {number} 0..1, today counted as started */
export function yearElapsed(today) {
  const y = today.slice(0, 4);
  return elapsed(`${y}-01-01`, `${y}-12-31`, today);
}

/** @param {string} dateKey @returns {string} '12월 17일 (목)' */
export function formatKoreanDate(dateKey) {
  const [, m, d] = dateKey.split('-').map(Number);
  return `${m}월 ${d}일 (${WEEKDAYS[new Date(toUtc(dateKey)).getUTCDay()]})`;
}
