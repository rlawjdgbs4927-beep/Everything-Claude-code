import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidKey, addDays, dayOfWeek, weekStartOf, weekDays, lastNDays,
  formatDateLabel, formatDuration, isValidTime, zonedParts, seoulIso, monthKey, minutesBetween,
} from './dates.js';

test('isValidKey accepts real dates and rejects bad ones', () => {
  assert.equal(isValidKey('2026-12-12'), true);
  assert.equal(isValidKey('2026-02-30'), false);
  assert.equal(isValidKey('2026-1-01'), false);
  assert.equal(isValidKey(20261212), false);
});

test('addDays crosses month and year boundaries', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});

test('weeks start on Monday', () => {
  assert.equal(dayOfWeek('2026-12-12'), 6);
  assert.equal(weekStartOf('2026-12-12'), '2026-12-07');
  assert.equal(weekStartOf('2026-12-13'), '2026-12-07');
  assert.equal(weekStartOf('2026-12-07'), '2026-12-07');
  const days = weekDays('2026-12-07');
  assert.equal(days.length, 7);
  assert.equal(days[6], '2026-12-13');
});

test('lastNDays ends on the given day in ascending order', () => {
  assert.deepEqual(lastNDays('2026-12-12', 3), ['2026-12-10', '2026-12-11', '2026-12-12']);
});

test('formatting helpers use Korean units', () => {
  assert.equal(formatDateLabel('2026-12-12'), '12월 12일 (토)');
  assert.equal(formatDuration(85), '1시간 25분');
  assert.equal(formatDuration(60), '1시간');
  assert.equal(formatDuration(40), '40분');
  assert.equal(monthKey('2026-12-12'), '2026-12');
});

test('time helpers validate and convert', () => {
  assert.equal(isValidTime('09:30'), true);
  assert.equal(isValidTime('24:00'), false);
  assert.equal(minutesBetween('09:30', '11:00'), 90);
  assert.equal(seoulIso('2026-12-12'), '2026-12-12T00:00:00+09:00');
  assert.deepEqual(zonedParts(new Date('2026-12-12T08:00:00Z')), { date: '2026-12-12', time: '17:00' });
  assert.deepEqual(zonedParts(new Date('2026-12-12T16:30:00Z')), { date: '2026-12-13', time: '01:30' });
});
