import { test } from 'node:test';
import assert from 'node:assert/strict';
import { movingAverageSeries, rateAdvice, weeklyRate, weightOn } from './weight.js';

const w = (date, kg) => ({ date, kg });

test('weightOn returns the latest weight on or before the date', () => {
  const weights = [w('2026-12-10', 71.5), w('2026-12-12', 72), w('2026-12-20', 73)];
  assert.equal(weightOn(weights, '2026-12-15'), 72);
  assert.equal(weightOn(weights, '2026-12-09'), null);
});

test('movingAverageSeries averages logged days within the trailing 7 days', () => {
  const weights = [w('2026-12-01', 70), w('2026-12-03', 72)];
  const series = movingAverageSeries(weights, ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-10']);
  assert.deepEqual(series.map((p) => p.value), [70, 70, 71, null]);
});

test('weeklyRate compares this 7-day average with the previous 7 days', () => {
  const weights = [
    w('2026-12-02', 70), w('2026-12-04', 70), w('2026-12-06', 70),
    w('2026-12-09', 70.3), w('2026-12-11', 70.3), w('2026-12-13', 70.3),
  ];
  const rate = weeklyRate(weights, '2026-12-13');
  assert.equal(rate.rateKg, 0.3);
  assert.equal(rate.ratePct, 0.43);
});

test('weeklyRate needs 3 entries in each week', () => {
  assert.equal(weeklyRate([w('2026-12-13', 70)], '2026-12-13'), null);
});

test('rateAdvice per goal', () => {
  assert.equal(rateAdvice('lean-bulk', null).status, 'insufficient');
  assert.equal(rateAdvice('lean-bulk', { rateKg: 0.3, ratePct: 0.43 }).status, 'ok');
  const slow = rateAdvice('lean-bulk', { rateKg: 0, ratePct: 0 });
  assert.equal(slow.status, 'slow');
  assert.match(slow.text, /느리다/);
  assert.equal(rateAdvice('lean-bulk', { rateKg: 0.7, ratePct: 1 }).status, 'fast');
  assert.equal(rateAdvice('cut', { rateKg: -0.5, ratePct: -0.7 }).status, 'ok');
  assert.equal(rateAdvice('cut', { rateKg: 0, ratePct: 0 }).status, 'slow');
  assert.equal(rateAdvice('maintain', { rateKg: -0.5, ratePct: -0.7 }).status, 'fast');
});
