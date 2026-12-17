// 고정비/구독: due dates and which payments still need a one-tap confirmation.

import { addDays, dateRange, dueDateIn, parseKey } from './dates.js';

/**
 * Most recent due date on or before `date`.
 * @param {{cycle: string, day?: number, month?: number, onDate?: string}} fixed
 * @param {string} date
 * @returns {string|null} null when a one-time cost is still ahead
 */
export function latestDue(fixed, date) {
  if (fixed.cycle === 'once') return fixed.onDate <= date ? fixed.onDate : null;
  const { y, m } = parseKey(date);
  if (fixed.cycle === 'yearly') {
    const thisYear = dueDateIn(y, fixed.month, fixed.day);
    return thisYear <= date ? thisYear : dueDateIn(y - 1, fixed.month, fixed.day);
  }
  const thisMonth = dueDateIn(y, m, fixed.day);
  if (thisMonth <= date) return thisMonth;
  return m === 1 ? dueDateIn(y - 1, 12, fixed.day) : dueDateIn(y, m - 1, fixed.day);
}

const isDueOn = (fixed, date) => latestDue(fixed, date) === date;

const isSettled = (fixed, due, txs) =>
  (fixed.skippedDues ?? []).includes(due) || txs.some((tx) => tx.fixedId === fixed.id && tx.fixedDue === due);

/**
 * Due payments not yet confirmed or skipped (latest due only, never before the cost was added).
 * @param {any[]} fixedCosts
 * @param {any[]} txs
 * @param {string} today
 * @returns {Array<{fixed: any, dueDate: string, daysLate: number}>}
 */
export function pendingFixed(fixedCosts, txs, today) {
  return fixedCosts
    .filter((f) => f.active)
    .map((fixed) => ({ fixed, dueDate: latestDue(fixed, today) }))
    // A one-time cost is asked even if it was entered after its date; recurring ones only from the day they were added.
    .filter(({ fixed, dueDate }) => dueDate !== null
      && (fixed.cycle === 'once' || dueDate >= (fixed.date ?? dueDate))
      && !isSettled(fixed, dueDate, txs))
    .map(({ fixed, dueDate }) => ({ fixed, dueDate, daysLate: dateRange(dueDate, today).length - 1 }));
}

/**
 * Due dates in [from, to] not yet confirmed or skipped (recurring ones only from the day they were added).
 * @param {any[]} fixedCosts
 * @param {any[]} txs
 * @param {string} from
 * @param {string} to
 * @returns {Array<{fixed: any, dueDate: string}>}
 */
export function unpaidDuesBetween(fixedCosts, txs, from, to) {
  const days = dateRange(from, to);
  return fixedCosts
    .filter((f) => f.active)
    .flatMap((fixed) => days
      .filter((date) => isDueOn(fixed, date) && (fixed.cycle === 'once' || date >= (fixed.date ?? date)))
      .map((dueDate) => ({ fixed, dueDate })))
    .filter(({ fixed, dueDate }) => !isSettled(fixed, dueDate, txs));
}

/**
 * Payments due in the next `days` days (after today).
 * @param {any[]} fixedCosts
 * @param {string} today
 * @param {number} days
 * @returns {Array<{fixed: any, dueDate: string}>}
 */
export function upcomingFixed(fixedCosts, today, days) {
  const window = dateRange(addDays(today, 1), addDays(today, days));
  return fixedCosts
    .filter((f) => f.active)
    .flatMap((fixed) => window.filter((date) => isDueOn(fixed, date)).map((dueDate) => ({ fixed, dueDate })));
}
