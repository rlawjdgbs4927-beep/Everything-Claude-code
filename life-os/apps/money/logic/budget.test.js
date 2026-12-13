import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthlyFixedTotal, periodFixedTotal, variableBudget, dailyBudget, variableSpentOn, todayBudgetStatus } from './budget.js';

const settings = { monthlyBudget: 310000, monthStartDay: 1 };
const fixed = [
  { id: 'f1', amount: 13500, cycle: 'monthly', active: true },
  { id: 'f2', amount: 120000, cycle: 'yearly', active: true },
  { id: 'f3', amount: 9900, cycle: 'monthly', active: false },
];
const ex = (date, amount, extra = {}) => ({ type: 'expense', date, amount, ...extra });

test('monthlyFixedTotal counts active costs and spreads yearly ones', () => {
  assert.equal(monthlyFixedTotal(fixed), 13500 + 10000);
});

test('variableBudget subtracts fixed costs and never goes negative', () => {
  assert.equal(variableBudget(settings, fixed), 310000 - 23500);
  assert.equal(variableBudget({ monthlyBudget: 1000 }, fixed), 0);
});

test('one-time costs count only in the period of their date', () => {
  const once = [...fixed, { id: 'o', amount: 50000, cycle: 'once', onDate: '2026-12-20', active: true }];
  assert.equal(monthlyFixedTotal(once), 23500, 'not a monthly cost');
  assert.equal(periodFixedTotal(once, { start: '2026-12-01', end: '2026-12-31' }), 73500);
  assert.equal(periodFixedTotal(once, { start: '2027-01-01', end: '2027-01-31' }), 23500);
  assert.equal(dailyBudget([], '2026-12-01', { monthlyBudget: 360000, monthStartDay: 1 }, once), Math.floor((360000 - 73500) / 31));
});

test('variableSpentOn ignores income, transfers and fixed confirmations', () => {
  const txs = [ex('2026-12-13', 5000), ex('2026-12-13', 13500, { fixedId: 'f1' }),
    { type: 'income', date: '2026-12-13', amount: 9000 }, { type: 'transfer', date: '2026-12-13', amount: 1000 }];
  assert.equal(variableSpentOn(txs, '2026-12-13'), 5000);
});

test('dailyBudget splits remaining variable budget over remaining days', () => {
  const s = { monthlyBudget: 310000, monthStartDay: 1 };
  assert.equal(dailyBudget([], '2026-12-01', s, []), 10000);
  // Overspend early -> smaller budget later.
  const txs = [ex('2026-12-01', 40000)];
  assert.equal(dailyBudget(txs, '2026-12-02', s, []), Math.floor(270000 / 30));
  // Spending on the same day does not change that day's budget.
  assert.equal(dailyBudget(txs, '2026-12-01', s, []), 10000);
});

test('dailyBudget is 0 when the variable budget is used up', () => {
  const txs = [ex('2026-12-01', 400000)];
  assert.equal(dailyBudget(txs, '2026-12-05', { monthlyBudget: 310000, monthStartDay: 1 }, []), 0);
});

test('todayBudgetStatus reports what is left today', () => {
  const s = { monthlyBudget: 310000, monthStartDay: 1 };
  const status = todayBudgetStatus([ex('2026-12-01', 4000)], '2026-12-01', s, []);
  assert.deepEqual(status, { budget: 10000, spent: 4000, left: 6000, over: false });
  assert.equal(todayBudgetStatus([ex('2026-12-01', 14000)], '2026-12-01', s, []).over, true);
});
