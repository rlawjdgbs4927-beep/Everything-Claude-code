import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSeries, summarize, mitStreak } from './stats.js';

const day = (date, score, mitDone, mitTotal, postponed = 0) =>
  ({ score, metrics: { completionPct: score, mitDone, mitTotal, postponed } });

test('buildSeries treats missing days as 0 and ignores malformed metrics', () => {
  const daily = { '2026-12-11': day('2026-12-11', 80, 1, 1), '2026-12-12': { score: 'x', metrics: 'bad' } };
  const series = buildSeries(['2026-12-10', '2026-12-11', '2026-12-12'], (d) => daily[d] ?? null);
  assert.deepEqual(series.map((s) => s.score), [0, 80, 0]);
  assert.deepEqual(series.map((s) => s.recorded), [false, true, false]);
  assert.equal(series[1].mitTotal, 1);
  assert.equal(series[2].mitTotal, 0);
});

test('summarize computes averages, pass days and MIT rate', () => {
  const series = buildSeries(['a', 'b', 'c', 'd'], (d) => ({
    a: day('a', 90, 1, 1, 2), b: day('b', 70, 0, 2), c: null, d: day('d', 40, 1, 1),
  })[d]);
  assert.deepEqual(summarize(series, 'd'), {
    avgScore: 50, passDays: 2, recordedDays: 3, mitRate: 50, postponed: 2, mitStreak: 1,
  });
  assert.equal(summarize(buildSeries(['a'], () => null), 'a').mitRate, null);
});

test('mitStreak skips an unfinished today and stops at the first miss', () => {
  const series = buildSeries(['a', 'b', 'c', 'd'], (d) => ({
    a: day('a', 0, 0, 1), b: day('b', 0, 1, 1), c: day('c', 0, 2, 2), d: day('d', 0, 0, 1),
  })[d]);
  assert.equal(mitStreak(series, 'd'), 2);
  assert.equal(mitStreak(series, 'x'), 0);
});
