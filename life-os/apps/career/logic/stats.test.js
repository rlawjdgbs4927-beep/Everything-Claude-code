import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allocation, bestStreak, currentStreak, heatLevel, minutesSeries, monthGrid } from './stats.js';

const log = (date, minutes, taskId = 't1') => ({ date, minutes, taskId });

test('minutesSeries sums by day, null for empty days', () => {
  const series = minutesSeries([log('2026-12-15', 20), log('2026-12-15', 10), log('2026-12-17', 5)], '2026-12-17', 3);
  assert.deepEqual(series, [{ date: '2026-12-15', value: 30 }, { date: '2026-12-16', value: null }, { date: '2026-12-17', value: 5 }]);
});

test('currentStreak keeps yesterday alive while today is open', () => {
  const logs = [log('2026-12-14', 5), log('2026-12-15', 5), log('2026-12-16', 5)];
  assert.equal(currentStreak(logs, '2026-12-17'), 3);
  assert.equal(currentStreak([...logs, log('2026-12-17', 5)], '2026-12-17'), 4);
  assert.equal(currentStreak(logs, '2026-12-18'), 0);
  assert.equal(currentStreak([], '2026-12-18'), 0);
});

test('bestStreak finds the longest run', () => {
  const logs = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-05', '2026-11-06', '2026-11-02'].map((d) => log(d, 1));
  assert.equal(bestStreak(logs), 3);
  assert.equal(bestStreak([]), 0);
});

test('allocation rolls time up to 1-year goals', () => {
  const goals = [
    { id: 'y1', horizon: 'y1', title: '취업', parentId: null },
    { id: 'q', horizon: 'quarter', title: '필기', parentId: 'y1' },
  ];
  const tasks = [{ id: 't1', goalId: 'q' }, { id: 't2', goalId: null }, { id: 't3', goalId: 'y1' }];
  const out = allocation({ goals, tasks, logs: [log('2026-12-10', 30, 't1'), log('2026-12-11', 20, 't3'), log('2026-12-11', 70, 't2'), log('2026-11-01', 99, 't1')] }, '2026-12-01', '2026-12-31');
  assert.deepEqual(out, [{ id: null, title: '연결 없음', minutes: 70 }, { id: 'y1', title: '취업', minutes: 50 }]);
});

test('monthGrid and heatLevel', () => {
  const grid = monthGrid([log('2027-02-03', 40), log('2027-02-03', 5)], '2027-02');
  assert.equal(grid.length, 28);
  assert.deepEqual(grid[2], { date: '2027-02-03', minutes: 45 });
  assert.deepEqual([0, 10, 20, 30, 60].map((m) => heatLevel(m, 30)), [0, 1, 2, 3, 4]);
});
