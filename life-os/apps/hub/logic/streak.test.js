import { test } from 'node:test';
import assert from 'node:assert/strict';
import { streakStats, warningLevel, weakestApp } from './streak.js';

const day = (date, total, scores = {}) => ({ date, total, pass: total >= 70, scores });

test('streakStats counts the trailing pass run and the longest run', () => {
  const days = [day('d1', 80), day('d2', 90), day('d3', 75), day('d4', 50), day('d5', 70), day('d6', 71)];
  const stats = streakStats(days);
  assert.equal(stats.current, 2);
  assert.equal(stats.longest, 3);
  assert.equal(stats.failRun, 0);
  assert.equal(stats.passDays, 5);
});

test('streakStats counts the trailing fail run', () => {
  const stats = streakStats([day('d1', 80), day('d2', 69), day('d3', 10), day('d4', 0)]);
  assert.equal(stats.current, 0);
  assert.equal(stats.failRun, 3);
  assert.equal(stats.longest, 1);
});

test('streakStats on no days', () => {
  assert.deepEqual(streakStats([]), { current: 0, longest: 0, failRun: 0, passDays: 0 });
});

test('warningLevel: 2 fail days yellow, 3+ red (SPEC 6.3)', () => {
  assert.equal(warningLevel(0), 'none');
  assert.equal(warningLevel(1), 'none');
  assert.equal(warningLevel(2), 'yellow');
  assert.equal(warningLevel(3), 'red');
  assert.equal(warningLevel(9), 'red');
});

test('weakestApp names the lowest average over the given days, heavier weight on ties', () => {
  const days = [
    day('d1', 40, { body: 10, knowledge: 80, planner: 80, money: 80, condition: 80, journal: 80, career: 80 }),
    day('d2', 40, { body: 30, knowledge: 80, planner: 80, money: 80, condition: 80, journal: 80, career: 80 }),
  ];
  const weak = weakestApp(days);
  assert.equal(weak.id, 'body');
  assert.equal(weak.average, 20);
  const tie = [day('d1', 0, { body: 0, knowledge: 0, planner: 0, money: 0, condition: 0, journal: 0, career: 0 })];
  assert.equal(weakestApp(tie).id, 'body');
  assert.equal(weakestApp([]), null);
});
