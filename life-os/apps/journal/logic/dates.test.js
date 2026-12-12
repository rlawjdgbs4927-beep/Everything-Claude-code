import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isDateKey, addDays, diffDays, lastNDays, weekStart, weekDays, dayOfWeek, formatKoreanDate,
} from './dates.js';

test('isDateKey accepts real dates only', () => {
  assert.equal(isDateKey('2026-12-12'), true);
  assert.equal(isDateKey('2026-02-30'), false);
  assert.equal(isDateKey('2026-1-05'), false);
  assert.equal(isDateKey(20261212), false);
});

test('addDays crosses month and year boundaries', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});

test('diffDays counts calendar days between keys', () => {
  assert.equal(diffDays('2026-12-01', '2026-12-12'), 11);
  assert.equal(diffDays('2026-12-12', '2026-12-01'), -11);
});

test('lastNDays lists oldest first and ends on the given day', () => {
  assert.deepEqual(lastNDays('2026-12-12', 3), ['2026-12-10', '2026-12-11', '2026-12-12']);
});

test('weekStart is Monday and weekDays covers Mon..Sun', () => {
  assert.equal(weekStart('2026-12-13'), '2026-12-07'); // Sunday
  assert.equal(weekStart('2026-12-07'), '2026-12-07'); // Monday
  const days = weekDays('2026-12-10');
  assert.equal(days.length, 7);
  assert.equal(days[0], '2026-12-07');
  assert.equal(days[6], '2026-12-13');
});

test('dayOfWeek uses 0 for Sunday', () => {
  assert.equal(dayOfWeek('2026-12-13'), 0);
  assert.equal(dayOfWeek('2026-12-12'), 6);
});

test('formatKoreanDate prints month, day and weekday', () => {
  assert.equal(formatKoreanDate('2026-12-12'), '12월 12일 (토)');
});
