import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthGrid, addMonths, monthLabel, gridWeekStarts, mergeEvents, isValidMonth } from './month.js';

test('monthGrid starts on Monday and covers the whole month', () => {
  const grid = monthGrid('2026-12');
  assert.equal(grid[0][0].date, '2026-11-30');
  assert.equal(grid[0][1].date, '2026-12-01');
  assert.equal(grid[0][0].inMonth, false);
  assert.equal(grid[0][1].inMonth, true);
  assert.equal(grid.at(-1).at(-1).date, '2027-01-03');
  assert.ok(grid.every((w) => w.length === 7));
  assert.equal(grid.length, 5);
});

test('monthGrid handles a month starting on Monday and February', () => {
  assert.equal(monthGrid('2027-02')[0][0].date, '2027-02-01');
  assert.equal(monthGrid('2027-02').length, 4);
  assert.equal(monthGrid('2026-08').length, 6);
});

test('addMonths crosses years and monthLabel reads in Korean', () => {
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2026-01', -1), '2025-12');
  assert.equal(addMonths('2026-03', -14), '2025-01');
  assert.equal(monthLabel('2026-12'), '2026년 12월');
});

test('isValidMonth', () => {
  assert.equal(isValidMonth('2026-12'), true);
  assert.equal(isValidMonth('2026-13'), false);
  assert.equal(isValidMonth('26-12'), false);
});

test('gridWeekStarts lists the Monday of each row', () => {
  assert.deepEqual(gridWeekStarts('2026-12'), ['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28']);
});

test('mergeEvents removes duplicates that span several weeks', () => {
  const a = { id: 'a' };
  assert.deepEqual(mergeEvents([[a, { id: 'b' }], [{ id: 'a' }, { id: 'c' }]]).map((e) => e.id), ['a', 'b', 'c']);
});
