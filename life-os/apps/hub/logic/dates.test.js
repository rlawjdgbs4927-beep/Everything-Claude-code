import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays, addMonths, dateRange, dayOfWeek, diffDays, formatKoreanDate, formatShortDate, isDateKey,
  lastNDays, minutesUntilDeadline, monthGrid, weekStart,
} from './dates.js';

test('isDateKey accepts real dates only', () => {
  assert.equal(isDateKey('2026-12-17'), true);
  assert.equal(isDateKey('2026-02-30'), false);
  assert.equal(isDateKey('2026-1-1'), false);
  assert.equal(isDateKey(20261217), false);
  assert.equal(isDateKey(null), false);
});

test('addDays and diffDays cross month and year borders', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(diffDays('2026-12-01', '2026-12-17'), 16);
  assert.equal(diffDays('2026-12-17', '2026-12-01'), -16);
});

test('dateRange is inclusive and empty when reversed', () => {
  assert.deepEqual(dateRange('2026-12-30', '2027-01-01'), ['2026-12-30', '2026-12-31', '2027-01-01']);
  assert.deepEqual(dateRange('2026-12-02', '2026-12-01'), []);
});

test('lastNDays ends on the given day', () => {
  assert.deepEqual(lastNDays('2026-12-17', 3), ['2026-12-15', '2026-12-16', '2026-12-17']);
});

test('weekStart returns the Monday of the week', () => {
  assert.equal(dayOfWeek('2026-12-17'), 4);
  assert.equal(weekStart('2026-12-17'), '2026-12-14');
  assert.equal(weekStart('2026-12-14'), '2026-12-14');
  assert.equal(weekStart('2026-12-20'), '2026-12-14');
});

test('formatKoreanDate and formatShortDate', () => {
  assert.equal(formatKoreanDate('2026-12-17'), '12월 17일 (목)');
  assert.equal(formatShortDate('2026-01-05'), '1/5');
});

test('minutesUntilDeadline counts to 23:59:59 local', () => {
  assert.equal(minutesUntilDeadline(new Date(2026, 11, 17, 21, 0, 0)), 180);
  assert.equal(minutesUntilDeadline(new Date(2026, 11, 17, 23, 59, 30)), 1);
  assert.equal(minutesUntilDeadline(new Date(2026, 11, 17, 0, 0, 0)), 1440);
});

test('monthGrid pads to whole Monday-first weeks', () => {
  const grid = monthGrid('2026-12');
  assert.equal(grid.length % 7, 0);
  assert.equal(grid[0], null); // 2026-12-01 is a Tuesday
  assert.equal(grid[1], '2026-12-01');
  assert.equal(grid.filter(Boolean).length, 31);
  assert.equal(grid.filter(Boolean).at(-1), '2026-12-31');
});

test('addMonths crosses years', () => {
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2026-01', -1), '2025-12');
});
