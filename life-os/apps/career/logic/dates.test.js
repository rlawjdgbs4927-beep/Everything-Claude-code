import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays, dateRange, daysInMonth, diffDays, formatKoreanDate, isDateKey, isMonthKey, isQuarterKey, monthKey,
  monthLabel, nextQuarter, prevMonth, quarterElapsed, quarterLabel, quarterOf, quarterRange, yearElapsed,
} from './dates.js';

test('isDateKey accepts real dates only', () => {
  assert.equal(isDateKey('2026-12-17'), true);
  assert.equal(isDateKey('2026-02-30'), false);
  assert.equal(isDateKey('2026-1-01'), false);
  assert.equal(isDateKey(20261217), false);
});

test('addDays and diffDays cross month and year', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(diffDays('2026-12-17', '2027-01-16'), 30);
  assert.equal(diffDays('2026-12-17', '2026-12-10'), -7);
});

test('dateRange lists oldest first, inclusive of the end', () => {
  assert.deepEqual(dateRange('2026-12-02', 3), ['2026-11-30', '2026-12-01', '2026-12-02']);
});

test('month helpers', () => {
  assert.equal(monthKey('2026-12-17'), '2026-12');
  assert.equal(prevMonth('2027-01'), '2026-12');
  assert.equal(prevMonth('2026-12'), '2026-11');
  assert.equal(daysInMonth('2028-02'), 29);
  assert.equal(monthLabel('2026-12'), '2026년 12월');
  assert.equal(isMonthKey('2026-13'), false);
  assert.equal(isMonthKey('2026-01'), true);
});

test('quarter helpers', () => {
  assert.equal(quarterOf('2026-12-17'), '2026-Q4');
  assert.equal(quarterOf('2027-01-01'), '2027-Q1');
  assert.equal(quarterOf('2026-06-30'), '2026-Q2');
  assert.deepEqual(quarterRange('2026-Q4'), { start: '2026-10-01', end: '2026-12-31' });
  assert.deepEqual(quarterRange('2027-Q1'), { start: '2027-01-01', end: '2027-03-31' });
  assert.equal(nextQuarter('2026-Q4'), '2027-Q1');
  assert.equal(nextQuarter('2027-Q2'), '2027-Q3');
  assert.equal(quarterLabel('2027-Q1'), '2027년 1분기');
  assert.equal(isQuarterKey('2027-Q5'), false);
  assert.equal(isQuarterKey('2027-Q3'), true);
});

test('elapsed fractions count today as a started day', () => {
  assert.equal(quarterElapsed('2026-10-01'), 1 / 92);
  assert.equal(quarterElapsed('2026-12-31'), 1);
  assert.equal(yearElapsed('2026-01-01'), 1 / 365);
  assert.equal(yearElapsed('2028-12-31'), 1);
});

test('formatKoreanDate', () => {
  assert.equal(formatKoreanDate('2026-12-17'), '12월 17일 (목)');
});
