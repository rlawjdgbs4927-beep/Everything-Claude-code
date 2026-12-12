import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayPlan, scoreFromPlan, dailySummary, MIN_TASKS } from './score.js';

const D = '2026-12-12';
const t = (over) => ({ date: D, done: false, mit: false, dropped: false, postponedFrom: [], ...over });

test('perfect day: all tasks and MITs done = 100', () => {
  const tasks = [t({ done: true, mit: true }), t({ done: true }), t({ done: true })];
  assert.equal(dailySummary(tasks, D).score, 100);
});

test('no MIT chosen gives zero MIT points', () => {
  const tasks = [t({ done: true }), t({ done: true }), t({ done: true })];
  assert.equal(dailySummary(tasks, D).score, 60);
  assert.match(dailySummary(tasks, D).note, /MIT 미지정/);
});

test(`fewer than ${MIN_TASKS} tasks caps completion points`, () => {
  const tasks = [t({ done: true, mit: true })];
  assert.equal(dailySummary(tasks, D).score, 60); // 60*1/3 + 40
});

test('postponed and dropped tasks count as missed on their original day', () => {
  const tasks = [
    t({ done: true, mit: true }),
    t({ dropped: true }),
    t({ date: '2026-12-13', postponedFrom: [{ date: D, mit: true }] }),
    t({ done: true }),
  ];
  const plan = dayPlan(tasks, D);
  assert.deepEqual(plan, { planned: 4, done: 2, postponed: 1, dropped: 1, mitTotal: 2, mitDone: 1 });
  assert.equal(scoreFromPlan(plan), 50); // 60*2/4 + 40*1/2
  assert.equal(dailySummary(tasks, D).metrics.completionPct, 50);
});

test('a dropped task marked done does not count as done', () => {
  assert.equal(dayPlan([t({ done: true, dropped: true })], D).done, 0);
});

test('day without tasks has no summary', () => {
  assert.equal(dailySummary([t({ date: '2026-12-11' })], D), null);
  assert.equal(scoreFromPlan({ planned: 0, done: 0, mitTotal: 0, mitDone: 0 }), 0);
});
