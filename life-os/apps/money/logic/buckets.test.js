import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bucketBalance, investView, bucketValue, totalAssets, goalProgress, adjustmentFor, assetsAt } from './buckets.js';

const living = { id: 'L', kind: 'living', initial: 100000 };
const emergency = { id: 'E', kind: 'emergency', initial: 50000 };
const invest = { id: 'I', kind: 'invest', initial: 200000 };
const txs = [
  { type: 'income', bucketId: 'L', amount: 30000, date: '2026-12-01' },
  { type: 'expense', bucketId: 'L', amount: 8000, date: '2026-12-02' },
  { type: 'transfer', bucketId: 'L', toBucketId: 'E', amount: 10000, date: '2026-12-03' },
  { type: 'transfer', bucketId: 'L', toBucketId: 'I', amount: 20000, date: '2026-12-05' },
  { type: 'adjust', bucketId: 'L', amount: -2000, date: '2026-12-06' },
];

test('bucketBalance applies income, expense, transfers and adjustments', () => {
  assert.equal(bucketBalance(living, txs), 100000 + 30000 - 8000 - 10000 - 20000 - 2000);
  assert.equal(bucketBalance(emergency, txs), 60000);
});

test('investView uses the latest valuation and flags stale values', () => {
  const vals = [{ bucketId: 'I', amount: 230000, date: '2026-12-04', createdAt: '1' }];
  const view = investView(invest, txs, vals);
  assert.equal(view.principal, 220000);
  assert.equal(view.value, 230000);
  assert.equal(view.stale, true);
  assert.ok(Math.abs(view.returnRate - (10000 / 220000)) < 1e-9);
});

test('investView without valuation equals principal', () => {
  const view = investView(invest, [], []);
  assert.deepEqual(view, { principal: 200000, value: 200000, returnRate: 0, stale: false, valuedOn: null });
});

test('bucketValue and totalAssets use invest valuation', () => {
  const vals = [{ bucketId: 'I', amount: 250000, date: '2026-12-07', createdAt: '1' }];
  assert.equal(bucketValue(invest, txs, vals), 250000);
  assert.equal(totalAssets([living, emergency, invest], txs, vals), 90000 + 60000 + 250000);
});

test('assetsAt only counts records up to the date', () => {
  assert.equal(assetsAt('2026-12-01', [living, emergency, invest], txs, []), 380000);
});

test('goalProgress computes percent and monthly need', () => {
  const goal = goalProgress({ target: 600000, deadline: '2027-06-13' }, 300000, '2026-12-13');
  assert.equal(goal.pct, 0.5);
  assert.equal(goal.remaining, 300000);
  assert.equal(goal.perMonth, 50000);
  assert.equal(goal.overdue, false);
  assert.equal(goalProgress({}, 1, '2026-12-13'), null);
  assert.equal(goalProgress({ target: 100, deadline: '2026-12-01' }, 10, '2026-12-13').overdue, true);
});

test('adjustmentFor returns the signed difference', () => {
  assert.equal(adjustmentFor(90000, 87000), -3000);
  assert.equal(adjustmentFor(90000, 90000), 0);
});
