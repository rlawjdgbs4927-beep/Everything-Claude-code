// Daily budget: what is left of this period's variable budget, split over the days left.
// Fixed costs are paid from the monthly budget first, so they never count against a day.

import { addDays, daysBetween, periodFor } from './dates.js';

const MONTHS_PER_YEAR = 12;

/**
 * @param {Array<{amount: number, cycle: string, active: boolean}>} fixedCosts
 * @returns {number} monthly won (yearly costs spread over 12 months)
 */
export function monthlyFixedTotal(fixedCosts) {
  return fixedCosts
    .filter((f) => f.active && f.cycle !== 'once')
    .reduce((sum, f) => sum + (f.cycle === 'yearly' ? Math.round(f.amount / MONTHS_PER_YEAR) : f.amount), 0);
}

/**
 * Recurring costs per month + one-time costs dated inside the period.
 * @param {any[]} fixedCosts
 * @param {{start: string, end: string}|null} [period]
 * @returns {number}
 */
export function periodFixedTotal(fixedCosts, period = null) {
  const once = period
    ? fixedCosts.filter((f) => f.active && f.cycle === 'once' && f.onDate >= period.start && f.onDate <= period.end)
    : [];
  return monthlyFixedTotal(fixedCosts) + once.reduce((sum, f) => sum + f.amount, 0);
}

/**
 * @param {{monthlyBudget: number}} settings
 * @param {any[]} fixedCosts
 * @param {{start: string, end: string}|null} [period] one-time costs count only inside it
 * @returns {number}
 */
export function variableBudget(settings, fixedCosts, period = null) {
  return Math.max(0, settings.monthlyBudget - periodFixedTotal(fixedCosts, period));
}

/**
 * @param {any} tx
 * @returns {boolean} true for an everyday expense (not a fixed-cost payment)
 */
export function isVariableExpense(tx) {
  return tx.type === 'expense' && !tx.fixedId;
}

/**
 * @param {any[]} txs
 * @param {string} date
 * @returns {number}
 */
export function variableSpentOn(txs, date) {
  return txs.filter((tx) => tx.date === date && isVariableExpense(tx)).reduce((sum, tx) => sum + tx.amount, 0);
}

/**
 * @param {any[]} txs
 * @param {string} from inclusive
 * @param {string} to exclusive
 * @returns {number}
 */
function variableSpentBetween(txs, from, to) {
  return txs
    .filter((tx) => isVariableExpense(tx) && tx.date >= from && tx.date < to)
    .reduce((sum, tx) => sum + tx.amount, 0);
}

/**
 * Budget for one day = (variable budget − spent earlier this period) ÷ days left incl. that day.
 * Spending on the day itself does not move that day's budget.
 * @param {any[]} txs
 * @param {string} date
 * @param {{monthlyBudget: number, monthStartDay: number}} settings
 * @param {any[]} fixedCosts
 * @returns {number} integer won, never negative
 */
export function dailyBudget(txs, date, settings, fixedCosts) {
  const period = periodFor(date, settings.monthStartDay);
  const left = variableBudget(settings, fixedCosts, period) - variableSpentBetween(txs, period.start, date);
  const daysLeft = daysBetween(date, period.end) + 1;
  return Math.max(0, Math.floor(left / daysLeft));
}

/**
 * @param {any[]} txs
 * @param {string} date
 * @param {{monthlyBudget: number, monthStartDay: number}} settings
 * @param {any[]} fixedCosts
 * @returns {{budget: number, spent: number, left: number, over: boolean}}
 */
export function todayBudgetStatus(txs, date, settings, fixedCosts) {
  const budget = dailyBudget(txs, date, settings, fixedCosts);
  const spent = variableSpentOn(txs, date);
  return { budget, spent, left: budget - spent, over: spent > budget };
}

/**
 * @param {any[]} txs
 * @param {string} date
 * @param {{monthlyBudget: number, monthStartDay: number}} settings
 * @param {any[]} fixedCosts
 * @returns {{variable: number, spent: number, left: number, daysLeft: number}} this period so far
 */
export function periodBudgetStatus(txs, date, settings, fixedCosts) {
  const period = periodFor(date, settings.monthStartDay);
  const variable = variableBudget(settings, fixedCosts, period);
  const spent = variableSpentBetween(txs, period.start, addDays(date, 1));
  return { variable, spent, left: variable - spent, daysLeft: daysBetween(date, period.end) + 1 };
}
