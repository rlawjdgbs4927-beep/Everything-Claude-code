import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreDay, buildDailySummary, hasRecord } from './score.js';

test('closed and within budget is 100', () => {
  assert.equal(scoreDay({ closed: true, spent: 8000, budget: 10000 }), 100);
});

test('not closed caps the score at 50', () => {
  assert.equal(scoreDay({ closed: false, spent: 8000, budget: 10000 }), 50);
});

test('overspending drops budget points linearly to 0 at 30% over', () => {
  assert.equal(scoreDay({ closed: true, spent: 11500, budget: 10000 }), 75);
  assert.equal(scoreDay({ closed: true, spent: 13000, budget: 10000 }), 50);
  assert.equal(scoreDay({ closed: true, spent: 20000, budget: 10000 }), 50);
});

test('zero budget gives budget points only for no spending', () => {
  assert.equal(scoreDay({ closed: true, spent: 0, budget: 0 }), 100);
  assert.equal(scoreDay({ closed: true, spent: 100, budget: 0 }), 50);
});

const settings = { monthlyBudget: 310000, monthStartDay: 1 };

test('hasRecord ignores fixed confirmations and balance adjustments', () => {
  const txs = [{ type: 'expense', date: '2026-12-01', amount: 1, fixedId: 'f' }, { type: 'adjust', date: '2026-12-01', amount: 5 }];
  assert.equal(hasRecord('2026-12-01', txs, []), false);
  assert.equal(hasRecord('2026-12-01', txs, [{ date: '2026-12-01' }]), true);
});

test('buildDailySummary returns null for a day without records', () => {
  assert.equal(buildDailySummary('2026-12-01', { txs: [], closes: [], settings, fixedCosts: [] }), null);
});

test('buildDailySummary for a closed no-spend day', () => {
  const summary = buildDailySummary('2026-12-01', { txs: [], closes: [{ date: '2026-12-01' }], settings, fixedCosts: [] });
  assert.equal(summary.score, 100);
  assert.equal(summary.metrics.noSpend, 1);
  assert.equal(summary.note, '무지출 마감');
});

test('buildDailySummary reports overspending and open day', () => {
  const txs = [{ type: 'expense', date: '2026-12-01', amount: 12000, need: false }];
  const summary = buildDailySummary('2026-12-01', { txs, closes: [], settings, fixedCosts: [] });
  assert.equal(summary.score, 17);
  assert.equal(summary.metrics.spentWon, 12000);
  assert.equal(summary.metrics.wantWon, 12000);
  assert.equal(summary.metrics.closed, 0);
  assert.equal(summary.note, '예산 2,000원 초과 · 마감 안 함');
});

test('buildDailySummary within budget', () => {
  const txs = [{ type: 'expense', date: '2026-12-01', amount: 6000, need: true }];
  const summary = buildDailySummary('2026-12-01', { txs, closes: [{ date: '2026-12-01' }], settings, fixedCosts: [] });
  assert.equal(summary.score, 100);
  assert.equal(summary.note, '6,000원 지출 · 예산 4,000원 남김');
});
