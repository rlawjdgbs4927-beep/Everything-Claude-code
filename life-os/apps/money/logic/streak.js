// 무지출 데이: a closed day with no everyday spending (fixed-cost payments don't break it).

import { addDays, dateRange } from './dates.js';
import { variableSpentOn } from './budget.js';
import { isClosed } from './score.js';

/**
 * @param {string} date
 * @param {any[]} txs
 * @param {Array<{date: string}>} closes
 * @returns {boolean}
 */
export function isNoSpendDay(date, txs, closes) {
  return isClosed(date, closes) && variableSpentOn(txs, date) === 0;
}

/**
 * Consecutive no-spend days ending today (or yesterday while today is still open).
 * @param {string} today
 * @param {any[]} txs
 * @param {Array<{date: string}>} closes
 * @returns {number}
 */
export function noSpendStreak(today, txs, closes) {
  let day = isNoSpendDay(today, txs, closes) ? today : addDays(today, -1);
  let count = 0;
  while (isNoSpendDay(day, txs, closes)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

/**
 * @param {string} from
 * @param {string} to
 * @param {any[]} txs
 * @param {Array<{date: string}>} closes
 * @returns {number}
 */
export function noSpendDaysBetween(from, to, txs, closes) {
  return dateRange(from, to).filter((date) => isNoSpendDay(date, txs, closes)).length;
}
