// Daily money score (0-100) for the hub, SPEC 6.
// 50 = the day is closed ("오늘 기록 끝" / "무지출 마감") — proves every expense was logged.
// 50 = variable spending within the daily budget; fades linearly to 0 at 30% over.

import { SCORE } from './constants.js';
import { formatWon } from './format.js';
import { dailyBudget, variableSpentOn } from './budget.js';

/**
 * @param {{closed: boolean, spent: number, budget: number}} day
 * @returns {number} 0-100 integer
 */
export function scoreDay({ closed, spent, budget }) {
  const closePoints = closed ? SCORE.closePoints : 0;
  if (spent <= budget) return closePoints + SCORE.budgetPoints;
  if (budget <= 0) return closePoints;
  const overRatio = (spent - budget) / budget;
  const budgetPoints = SCORE.budgetPoints * Math.max(0, 1 - overRatio / SCORE.overZeroRatio);
  return Math.round(closePoints + budgetPoints);
}

/**
 * @param {string} date
 * @param {Array<{date: string}>} closes
 * @returns {boolean}
 */
export function isClosed(date, closes) {
  return closes.some((c) => c.date === date);
}

/**
 * A day "has a record" when the user logged something by hand or closed it.
 * Fixed-cost confirmations and balance adjustments alone do not count.
 * @param {string} date
 * @param {any[]} txs
 * @param {Array<{date: string}>} closes
 * @returns {boolean}
 */
export function hasRecord(date, txs, closes) {
  return isClosed(date, closes) || txs.some((tx) => tx.date === date && !tx.fixedId && tx.type !== 'adjust');
}

function noteFor({ closed, spent, budget }) {
  if (closed && spent === 0) return '무지출 마감';
  const budgetPart = spent > budget
    ? `예산 ${formatWon(spent - budget)} 초과`
    : `${formatWon(spent)} 지출 · 예산 ${formatWon(budget - spent)} 남김`;
  return closed ? budgetPart : `${budgetPart} · 마감 안 함`;
}

/**
 * Builds the hub summary for one date, or null when the day has no record (hub shows 0).
 * @param {string} date
 * @param {{txs: any[], closes: any[], settings: any, fixedCosts: any[], living?: any}} data
 * @returns {{score: number, metrics: Record<string, number>, note: string}|null}
 */
export function buildDailySummary(date, { txs, closes, settings, fixedCosts, living = null }) {
  if (!hasRecord(date, txs, closes)) return null;
  const closed = isClosed(date, closes);
  const spent = variableSpentOn(txs, date);
  const budget = dailyBudget(txs, date, settings, fixedCosts, living);
  const dayTxs = txs.filter((tx) => tx.date === date);
  const sum = (list) => list.reduce((acc, tx) => acc + tx.amount, 0);
  return {
    score: scoreDay({ closed, spent, budget }),
    metrics: {
      spentWon: spent,
      budgetWon: budget,
      incomeWon: sum(dayTxs.filter((tx) => tx.type === 'income')),
      wantWon: sum(dayTxs.filter((tx) => tx.type === 'expense' && tx.need === false)),
      closed: closed ? 1 : 0,
      noSpend: closed && spent === 0 ? 1 : 0,
    },
    note: noteFor({ closed, spent, budget }),
  };
}
