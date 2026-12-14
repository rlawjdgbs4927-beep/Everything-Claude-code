import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  average, bookProgress, goalStreak, heatLevel, heatmapCells, minutesByDate, readingPace, recentSubjects, series,
} from './stats.js';

const sessions = [
  { date: '2026-12-13', minutes: 30, subject: '영어' },
  { date: '2026-12-13', minutes: 100, subject: '수학' },
  { date: '2026-12-14', minutes: 45, subject: '영어' },
];

test('minutesByDate sums per day; series fills gaps with 0', () => {
  const by = minutesByDate(sessions);
  assert.deepEqual(by, { '2026-12-13': 130, '2026-12-14': 45 });
  assert.deepEqual(series(by, '2026-12-14', 3).map((p) => p.value), [0, 130, 45]);
  assert.equal(average(series(by, '2026-12-14', 3)), 58);
  assert.equal(average([]), 0);
});

test('heatLevel thresholds', () => {
  assert.equal(heatLevel(0, 120), 0);
  assert.equal(heatLevel(30, 120), 1);
  assert.equal(heatLevel(60, 120), 2);
  assert.equal(heatLevel(120, 120), 3);
  assert.equal(heatLevel(180, 120), 4);
});

test('heatmapCells: Sunday-first weeks, last cell is today', () => {
  const cells = heatmapCells({ '2026-12-14': 120 }, '2026-12-14', 120, 2);
  assert.equal(cells.length, 9); // last full week (7) + Sun, Mon
  assert.equal(cells[0].date, '2026-12-06');
  assert.equal(cells[0].row, 0);
  const last = cells[cells.length - 1];
  assert.deepEqual([last.date, last.col, last.row, last.level], ['2026-12-14', 1, 1, 3]);
});

test('goalStreak counts back from today, or from yesterday if today is not met yet', () => {
  const by = { '2026-12-12': 120, '2026-12-13': 130, '2026-12-14': 10 };
  assert.equal(goalStreak(by, 120, '2026-12-14'), 2);
  assert.equal(goalStreak({ ...by, '2026-12-14': 120 }, 120, '2026-12-14'), 3);
  assert.equal(goalStreak({}, 120, '2026-12-14'), 0);
});

test('readingPace', () => {
  const pace = readingPace(20, 24, '2026-12-14');
  assert.equal(pace.expected, 22.9);
  assert.equal(pace.diff, -2.9);
  assert.equal(pace.projected, 21);
});

test('bookProgress clamps; recentSubjects are distinct, newest first', () => {
  assert.equal(bookProgress({ currentPage: 50, totalPages: 200 }), 0.25);
  assert.equal(bookProgress({ currentPage: 500, totalPages: 200 }), 1);
  assert.equal(bookProgress({ currentPage: 5, totalPages: 0 }), 0);
  assert.deepEqual(recentSubjects(sessions), ['영어', '수학']);
});
