import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bestRepsSeries, dailySeries, e1rmSeries, exercisesWithHistory, sumBy, volumeOf } from './stats.js';

const keys = ['2026-12-13', '2026-12-14', '2026-12-15'];

test('volumeOf sums kg × reps', () => {
  assert.equal(volumeOf([{ kg: 60, reps: 10 }, { kg: 50.5, reps: 2 }]), 701);
});

test('sumBy groups numbers by date', () => {
  const totals = sumBy([{ date: 'a', grams: 10 }, { date: 'a', grams: 5 }, { date: 'b', grams: 1 }], (r) => r.grams);
  assert.equal(totals.get('a'), 15);
  assert.equal(totals.get('b'), 1);
});

test('dailySeries maps keys to values, null when missing', () => {
  const totals = new Map([['2026-12-14', 30]]);
  assert.deepEqual(dailySeries(keys, totals), [
    { date: '2026-12-13', value: null }, { date: '2026-12-14', value: 30 }, { date: '2026-12-15', value: null },
  ]);
});

test('e1rmSeries keeps the best e1RM per session, oldest first, capped', () => {
  const sets = [
    { date: '2026-12-15', exerciseId: 'bench', kg: 60, reps: 10 },
    { date: '2026-12-15', exerciseId: 'bench', kg: 70, reps: 1 },
    { date: '2026-12-10', exerciseId: 'bench', kg: 60, reps: 5 },
    { date: '2026-12-11', exerciseId: 'squat', kg: 100, reps: 5 },
  ];
  assert.deepEqual(e1rmSeries(sets, 'bench'), [
    { date: '2026-12-10', value: 70 }, { date: '2026-12-15', value: 80 },
  ]);
  assert.equal(e1rmSeries(sets, 'bench', 1).length, 1);
});

test('exercisesWithHistory lists exercise ids by most sessions', () => {
  const sets = [
    { date: 'a', exerciseId: 'bench' }, { date: 'b', exerciseId: 'bench' }, { date: 'b', exerciseId: 'bench' },
    { date: 'a', exerciseId: 'squat' },
  ];
  assert.deepEqual(exercisesWithHistory(sets), ['bench', 'squat']);
});

test('volumeOf counts the bodyweight share for bodyweight exercises', () => {
  assert.equal(volumeOf([{ exerciseId: 'push-up', kg: 0, reps: 10 }], 70), 448);
  assert.equal(volumeOf([{ exerciseId: 'push-up', kg: 0, reps: 10 }]), 0);
});

test('bestRepsSeries tracks the best set per session', () => {
  const sets = [
    { date: '2026-12-10', exerciseId: 'pull-up', kg: 0, reps: 6 },
    { date: '2026-12-10', exerciseId: 'pull-up', kg: 0, reps: 8 },
    { date: '2026-12-12', exerciseId: 'pull-up', kg: 0, reps: 9 },
  ];
  assert.deepEqual(bestRepsSeries(sets, 'pull-up'), [{ date: '2026-12-10', value: 8 }, { date: '2026-12-12', value: 9 }]);
});
