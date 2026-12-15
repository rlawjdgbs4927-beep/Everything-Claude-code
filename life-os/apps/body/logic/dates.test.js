import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, dateRange, formatKoreanDate, isDateKey, weekdayOf } from './dates.js';

test('isDateKey accepts only real YYYY-MM-DD dates', () => {
  assert.equal(isDateKey('2026-12-15'), true);
  assert.equal(isDateKey('2026-02-30'), false);
  assert.equal(isDateKey('2026-1-5'), false);
  assert.equal(isDateKey(20261215), false);
});

test('addDays crosses month and year boundaries', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(addDays('2026-12-15', 0), '2026-12-15');
});

test('weekdayOf returns 0 for Sunday', () => {
  assert.equal(weekdayOf('2026-12-13'), 0);
  assert.equal(weekdayOf('2026-12-15'), 2);
});

test('dateRange returns n days ending at end, oldest first', () => {
  assert.deepEqual(dateRange('2026-12-02', 3), ['2026-11-30', '2026-12-01', '2026-12-02']);
});

test('formatKoreanDate', () => {
  assert.equal(formatKoreanDate('2026-12-15'), '12월 15일 (화)');
});
