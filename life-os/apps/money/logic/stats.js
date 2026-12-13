// Statistics and 월말 결산 (monthly settlement).

import { addDays, dateRange } from './dates.js';
import { isVariableExpense, variableSpentOn } from './budget.js';
import { noSpendDaysBetween } from './streak.js';

const inRange = (tx, { start, end }) => tx.date >= start && tx.date <= end;
const sum = (list) => list.reduce((acc, tx) => acc + tx.amount, 0);

/**
 * @param {any[]} txs
 * @param {string} endDate
 * @param {number} days
 * @returns {Array<{date: string, value: number}>} variable spending per day, oldest first
 */
export function dailySpendSeries(txs, endDate, days) {
  return dateRange(addDays(endDate, -(days - 1)), endDate).map((date) => ({ date, value: variableSpentOn(txs, date) }));
}

/**
 * @param {any[]} txs
 * @param {{start: string, end: string}} period
 * @returns {Array<{category: string, amount: number, ratio: number}>} all expenses, biggest first
 */
export function categoryBreakdown(txs, period) {
  const expenses = txs.filter((tx) => tx.type === 'expense' && inRange(tx, period));
  const total = sum(expenses);
  const totals = expenses.reduce((acc, tx) => ({ ...acc, [tx.category]: (acc[tx.category] ?? 0) + tx.amount }), {});
  return Object.entries(totals)
    .map(([category, amount]) => ({ category, amount, ratio: total ? amount / total : 0 }))
    .sort((a, b) => b.amount - a.amount);
}

/**
 * 월말 결산 for one budget period.
 * @param {any[]} txs
 * @param {Array<{date: string}>} closes
 * @param {{start: string, end: string}} period
 * @returns {{income: number, expense: number, fixed: number, variable: number, saved: number,
 *   savingRate: number|null, want: number, wantRatio: number|null, topCategory: string|null,
 *   closedDays: number, noSpendDays: number}}
 */
export function periodSummary(txs, closes, period) {
  const list = txs.filter((tx) => inRange(tx, period));
  const income = sum(list.filter((tx) => tx.type === 'income'));
  const expenses = list.filter((tx) => tx.type === 'expense');
  const expense = sum(expenses);
  const variable = sum(expenses.filter(isVariableExpense));
  const want = sum(expenses.filter((tx) => isVariableExpense(tx) && tx.need === false));
  const [top] = categoryBreakdown(txs, period);
  return {
    income,
    expense,
    fixed: expense - variable,
    variable,
    saved: income - expense,
    savingRate: income > 0 ? (income - expense) / income : null,
    want,
    wantRatio: variable > 0 ? want / variable : null,
    topCategory: top?.category ?? null,
    closedDays: closes.filter((c) => inRange(c, period)).length,
    noSpendDays: noSpendDaysBetween(period.start, period.end, txs, closes),
  };
}

/**
 * @param {Record<string, number>} current
 * @param {Record<string, number>} previous
 * @returns {Record<string, number>} current − previous for every numeric key of current
 */
export function compareSummaries(current, previous) {
  return Object.fromEntries(
    Object.entries(current)
      .filter(([key, value]) => typeof value === 'number' && typeof previous[key] === 'number')
      .map(([key, value]) => [key, value - previous[key]]),
  );
}
