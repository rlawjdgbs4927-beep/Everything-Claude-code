import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  indexByDate, writingStreak, moodSeries, scoreSeries, keptRate, average,
} from './stats.js';

const LONG = '열 글자 이상 채운 문장이다';
const make = (date, extra = {}) => ({
  date, good: LONG, bad: LONG, fix: LONG, mood: 6, tags: [], prevFixKept: null,
  completedOn: date, updatedAt: `${date}T12:00:00.000Z`, ...extra,
});

test('indexByDate keeps the most recently updated entry per date', () => {
  const map = indexByDate([
    make('2026-12-10', { mood: 1, updatedAt: '2026-12-10T01:00:00.000Z' }),
    make('2026-12-10', { mood: 9, updatedAt: '2026-12-10T05:00:00.000Z' }),
  ]);
  assert.equal(map.get('2026-12-10').mood, 9);
});

test('writingStreak counts on-time complete days up to today or yesterday', () => {
  const entries = ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11'].map((d) => make(d));
  assert.deepEqual(writingStreak(entries, '2026-12-12', 10), { current: 4, best: 4 });
  assert.deepEqual(writingStreak([...entries, make('2026-12-12')], '2026-12-12', 10), { current: 5, best: 5 });
});

test('writingStreak breaks on late or incomplete days and tracks best', () => {
  const entries = [
    make('2026-12-01'), make('2026-12-02'), make('2026-12-03'),
    make('2026-12-04', { completedOn: '2026-12-05' }),
    make('2026-12-11'),
  ];
  assert.deepEqual(writingStreak(entries, '2026-12-12', 10), { current: 1, best: 3 });
  assert.deepEqual(writingStreak([], '2026-12-12', 10), { current: 0, best: 0 });
});

test('moodSeries fills empty days with null', () => {
  const series = moodSeries([make('2026-12-11', { mood: 8 })], '2026-12-12', 3);
  assert.deepEqual(series, [
    { date: '2026-12-10', value: null },
    { date: '2026-12-11', value: 8 },
    { date: '2026-12-12', value: null },
  ]);
});

test('scoreSeries uses the entry score or null', () => {
  const series = scoreSeries([make('2026-12-12')], '2026-12-12', 2, 10);
  assert.deepEqual(series.map((p) => p.value), [null, 100]);
});

test('keptRate counts checked promises only', () => {
  const entries = [
    make('2026-12-10', { prevFixKept: true }),
    make('2026-12-11', { prevFixKept: false }),
    make('2026-12-12', { prevFixKept: true }),
    make('2026-11-01', { prevFixKept: false }),
  ];
  assert.deepEqual(keptRate(entries, '2026-12-12', 7), { kept: 2, missed: 1, rate: 67 });
  assert.deepEqual(keptRate([], '2026-12-12', 7), { kept: 0, missed: 0, rate: null });
});

test('average ignores nulls and rounds to one decimal', () => {
  assert.equal(average([7, null, 8, 8]), 7.7);
  assert.equal(average([null]), null);
});
