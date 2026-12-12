// Month calendar helpers (Monday-first grid). Month keys are 'YYYY-MM'.
import { addDays, weekStartOf } from './dates.js';

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/** @param {unknown} month @returns {boolean} */
export function isValidMonth(month) {
  return typeof month === 'string' && MONTH_PATTERN.test(month);
}

/** @param {string} month YYYY-MM @param {number} n @returns {string} */
export function addMonths(month, n) {
  const [y, m] = month.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

/** @param {string} month @returns {string} e.g. '2026년 12월' */
export function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return `${y}년 ${m}월`;
}

/** @param {string} month @returns {string[]} Monday of each grid row */
export function gridWeekStarts(month) {
  const first = `${month}-01`;
  const last = addDays(`${addMonths(month, 1)}-01`, -1);
  const starts = [];
  for (let w = weekStartOf(first); w <= last; w = addDays(w, 7)) starts.push(w);
  return starts;
}

/**
 * @param {string} month
 * @returns {{date: string, inMonth: boolean}[][]} rows of 7 days, Monday first
 */
export function monthGrid(month) {
  return gridWeekStarts(month).map((start) =>
    Array.from({ length: 7 }, (_, i) => {
      const date = addDays(start, i);
      return { date, inMonth: date.startsWith(month) };
    }));
}

/** @param {{id: string}[][]} lists @returns {object[]} first occurrence of each id */
export function mergeEvents(lists) {
  const seen = new Set();
  return lists.flat().filter((e) => (seen.has(e.id) ? false : seen.add(e.id)));
}
