import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isNoSpendDay, noSpendStreak, noSpendDaysBetween } from './streak.js';

const closes = ['2026-12-10', '2026-12-11', '2026-12-12'].map((date) => ({ date }));
const txs = [{ type: 'expense', date: '2026-12-09', amount: 1000 }, { type: 'expense', date: '2026-12-11', amount: 500, fixedId: 'f' }];

test('a no-spend day is closed with no variable spending', () => {
  assert.equal(isNoSpendDay('2026-12-11', txs, closes), true);
  assert.equal(isNoSpendDay('2026-12-09', txs, closes), false);
  assert.equal(isNoSpendDay('2026-12-13', txs, closes), false);
});

test('streak counts back from today, or from yesterday while today is open', () => {
  assert.equal(noSpendStreak('2026-12-13', txs, closes), 3);
  assert.equal(noSpendStreak('2026-12-12', txs, closes), 3);
  assert.equal(noSpendStreak('2026-12-15', txs, closes), 0);
});

test('noSpendDaysBetween counts within a range', () => {
  assert.equal(noSpendDaysBetween('2026-12-01', '2026-12-11', txs, closes), 2);
});
