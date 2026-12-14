import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays, dayOfYear, daysInYear, diffDays, formatKoreanDate, isDateKey, lastNDays, shortDate, weekday,
} from './dates.js';

test('isDateKey accepts real dates only', () => {
  assert.equal(isDateKey('2026-12-14'), true);
  assert.equal(isDateKey('2026-02-30'), false);
  assert.equal(isDateKey('2026-1-01'), false);
  assert.equal(isDateKey(20261214), false);
});

test('addDays and diffDays cross month and year boundaries', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(diffDays('2026-12-01', '2026-12-14'), 13);
  assert.equal(diffDays('2026-12-14', '2026-12-01'), -13);
});

test('lastNDays returns oldest first, ending on the key', () => {
  assert.deepEqual(lastNDays('2026-12-02', 3), ['2026-11-30', '2026-12-01', '2026-12-02']);
});

test('weekday, dayOfYear, daysInYear', () => {
  assert.equal(weekday('2026-12-14'), 1);
  assert.equal(dayOfYear('2026-01-01'), 1);
  assert.equal(dayOfYear('2026-12-31'), 365);
  assert.equal(daysInYear(2028), 366);
});

test('Korean labels', () => {
  assert.equal(formatKoreanDate('2026-12-14'), '12월 14일 (월)');
  assert.equal(shortDate('2026-01-05'), '1/5');
});
