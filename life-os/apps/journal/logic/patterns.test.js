import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findRepeats, repeatWarning, recurringClusters, topWords } from './patterns.js';

const e = (date, bad) => ({ date, bad });

const history = [
  e('2026-12-01', '늦잠 잤다'),
  e('2026-12-05', '또 늦잠을 잤다'),
  e('2026-12-08', '운동 빼먹음'),
  e('2026-10-01', '늦잠 잤다'), // outside the 30-day window
];

test('findRepeats counts similar past mistakes inside the window', () => {
  const result = findRepeats('오늘도 늦잠 잤다', history, '2026-12-12');
  assert.equal(result.count, 3);
  assert.deepEqual(result.matches.map((m) => m.date), ['2026-12-01', '2026-12-05']);
});

test('findRepeats ignores the same day and empty text', () => {
  assert.equal(findRepeats('늦잠 잤다', [e('2026-12-12', '늦잠 잤다')], '2026-12-12').count, 1);
  assert.equal(findRepeats('', history, '2026-12-12').count, 0);
});

test('repeatWarning fires from the third time', () => {
  assert.equal(repeatWarning('늦잠 잤다', history, '2026-12-12'), '같은 실수 3번째다');
  assert.equal(repeatWarning('운동 빼먹음', history, '2026-12-12'), null);
});

test('recurringClusters groups repeated mistakes with 3+ hits', () => {
  const clusters = recurringClusters([...history, e('2026-12-11', '늦잠 자버림 늦잠')], '2026-12-12');
  assert.equal(clusters.length, 1);
  assert.equal(clusters[0].label, '늦잠 잤다');
  assert.equal(clusters[0].count, 3);
});

test('topWords ranks repeated words and drops singletons', () => {
  const words = topWords(['운동 했다 운동', '공부 운동', '공부 했다'], 5);
  assert.deepEqual(words, [{ word: '운동', count: 3 }, { word: '공부', count: 2 }]);
});
