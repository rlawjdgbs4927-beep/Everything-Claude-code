import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, daysBetween, isDateKey, periodFor, dueDateIn, formatKoreanDate, previousPeriod } from './dates.js';

test('isDateKey accepts real dates only', () => {
  assert.equal(isDateKey('2026-12-13'), true);
  assert.equal(isDateKey('2026-02-30'), false);
  assert.equal(isDateKey('2026-1-3'), false);
  assert.equal(isDateKey(20261213), false);
});

test('addDays crosses month and year boundaries', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});

test('daysBetween counts calendar days', () => {
  assert.equal(daysBetween('2026-12-01', '2026-12-31'), 30);
  assert.equal(daysBetween('2026-12-31', '2026-12-01'), -30);
});

test('periodFor with start day 1 is the calendar month', () => {
  assert.deepEqual(periodFor('2026-02-14', 1), { start: '2026-02-01', end: '2026-02-28' });
});

test('periodFor with payday 25 spans two months', () => {
  assert.deepEqual(periodFor('2026-12-24', 25), { start: '2026-11-25', end: '2026-12-24' });
  assert.deepEqual(periodFor('2026-12-25', 25), { start: '2026-12-25', end: '2027-01-24' });
  assert.deepEqual(periodFor('2026-01-03', 25), { start: '2025-12-25', end: '2026-01-24' });
});

test('previousPeriod steps back one period', () => {
  assert.deepEqual(previousPeriod({ start: '2026-12-25', end: '2027-01-24' }, 25), { start: '2026-11-25', end: '2026-12-24' });
});

test('dueDateIn clamps day 31 to the month end', () => {
  assert.equal(dueDateIn(2026, 2, 31), '2026-02-28');
  assert.equal(dueDateIn(2028, 2, 30), '2028-02-29');
  assert.equal(dueDateIn(2026, 12, 5), '2026-12-05');
});

test('formatKoreanDate shows month, day and weekday', () => {
  assert.equal(formatKoreanDate('2026-12-13'), '12월 13일 (일)');
});
