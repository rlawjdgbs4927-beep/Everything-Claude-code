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
  assert.deepEqual(status, { budget: 10000, spent: 4000, left: 6000, over: false, limitedBy: 'budget', cash: null });
  assert.equal(todayBudgetStatus([ex('2026-12-01', 14000)], '2026-12-01', s, []).over, true);
});

// ---------- 잔고 기준 (실시간) ----------
import { cashStatus } from './budget.js';

const living = { id: 'L', kind: 'living', initial: 0 };
const big = { monthlyBudget: 3_100_000, monthStartDay: 1 };
const inc = (date, amount) => ({ type: 'income', bucketId: 'L', date, amount, category: '용돈' });

test('balance 0 means nothing to spend, whatever the budget says', () => {
  assert.equal(dailyBudget([], '2026-12-17', big, [], living), 0);
  const status = todayBudgetStatus([], '2026-12-17', big, [], living);
  assert.equal(status.left, 0);
  assert.equal(status.limitedBy, 'cash');
});

test('cash is spread over the days left in the period', () => {
  // Dec 27..31 = 5 days left, 50,000 in 생활금 -> 10,000 a day.
  assert.equal(dailyBudget([inc('2026-12-20', 50000)], '2026-12-27', big, [], living), 10000);
});

test('the smaller of budget and cash wins', () => {
  const small = { monthlyBudget: 31000, monthStartDay: 1 };
  const txs = [inc('2026-12-01', 1_000_000)];
  const status = todayBudgetStatus(txs, '2026-12-01', small, [], living);
  assert.equal(status.budget, 1000);
  assert.equal(status.limitedBy, 'budget');
});

test('income recorded today raises today at once; spending today does not shrink it', () => {
  const day = '2026-12-27';
  assert.equal(dailyBudget([inc(day, 50000)], day, big, [], living), 10000);
  const spent = [inc(day, 50000), { type: 'expense', bucketId: 'L', date: day, amount: 7000, category: '식비' }];
  const status = todayBudgetStatus(spent, day, big, [], living);
  assert.equal(status.budget, 10000);
  assert.equal(status.left, 3000);
  assert.equal(status.cash.current, 43000, 'shown balance is after today\'s spending');
});

test('unpaid fixed costs left in the period are held back from cash', () => {
  const rent = [{ id: 'r', amount: 20000, cycle: 'monthly', day: 30, active: true, date: '2026-12-01' }];
  const s = { monthlyBudget: 100_000_000, monthStartDay: 1 };
  const txs = [inc('2026-12-20', 70000)];
  const cash = cashStatus(txs, '2026-12-27', s, rent, living);
  assert.deepEqual(cash, { balance: 70000, current: 70000, unpaidFixed: 20000, perDay: 10000 });
  const paid = [...txs, { type: 'expense', bucketId: 'L', date: '2026-12-27', amount: 20000, category: '고정비', fixedId: 'r', fixedDue: '2026-12-30' }];
  assert.equal(cashStatus(paid, '2026-12-27', s, rent, living).unpaidFixed, 0, 'confirmed early -> not held twice');
});

test('without a living bucket the old budget-only rule applies', () => {
  assert.equal(dailyBudget([], '2026-12-01', { monthlyBudget: 310000, monthStartDay: 1 }, []), 10000);
});
