import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dailySpendSeries, categoryBreakdown, periodSummary, compareSummaries } from './stats.js';

const txs = [
  { type: 'expense', date: '2026-12-01', amount: 6000, category: '식비', need: true },
  { type: 'expense', date: '2026-12-02', amount: 4000, category: '카페·간식', need: false },
  { type: 'expense', date: '2026-12-02', amount: 13500, category: '고정비', fixedId: 'f', need: true },
  { type: 'income', date: '2026-12-01', amount: 100000, category: '용돈' },
  { type: 'transfer', date: '2026-12-03', amount: 5000 },
];

test('dailySpendSeries gives variable spend per day', () => {
  assert.deepEqual(dailySpendSeries(txs, '2026-12-03', 3), [
    { date: '2026-12-01', value: 6000 }, { date: '2026-12-02', value: 4000 }, { date: '2026-12-03', value: 0 },
  ]);
});

test('categoryBreakdown sorts by amount with ratios', () => {
  const rows = categoryBreakdown(txs, { start: '2026-12-01', end: '2026-12-31' });
  assert.deepEqual(rows.map((r) => r.category), ['고정비', '식비', '카페·간식']);
  assert.equal(rows[0].ratio, 13500 / 23500);
});

test('periodSummary totals the month', () => {
  const s = periodSummary(txs, [{ date: '2026-12-01' }], { start: '2026-12-01', end: '2026-12-31' });
  assert.equal(s.income, 100000);
  assert.equal(s.expense, 23500);
  assert.equal(s.fixed, 13500);
  assert.equal(s.variable, 10000);
  assert.equal(s.saved, 76500);
  assert.equal(s.savingRate, 0.765);
  assert.equal(s.want, 4000);
  assert.equal(s.wantRatio, 0.4);
  assert.equal(s.topCategory, '고정비');
  assert.equal(s.closedDays, 1);
});

test('periodSummary with no income has null saving rate', () => {
  const s = periodSummary([], [], { start: '2026-12-01', end: '2026-12-31' });
  assert.equal(s.savingRate, null);
  assert.equal(s.wantRatio, null);
  assert.equal(s.topCategory, null);
});

test('compareSummaries gives deltas', () => {
  const d = compareSummaries({ expense: 100, income: 50 }, { expense: 80, income: 70 });
  assert.deepEqual(d, { expense: 20, income: -20 });
});
