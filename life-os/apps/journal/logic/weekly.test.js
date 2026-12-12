import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weekSummary } from './weekly.js';

const LONG = '열 글자 이상 채운 문장이다';
const make = (date, extra = {}) => ({
  date, good: `운동 ${LONG}`, bad: LONG, fix: LONG, mood: 6, tags: ['피곤'],
  prevFixKept: null, completedOn: date, ...extra,
});

test('weekSummary aggregates one Monday..Sunday week', () => {
  const entries = [
    make('2026-12-07', { mood: 4, prevFixKept: false }),
    make('2026-12-09', { mood: 8, prevFixKept: true, tags: ['뿌듯', '피곤'] }),
    make('2026-12-10', { fix: '' }),
    make('2026-12-14'), // next week
  ];
  const week = weekSummary(entries, '2026-12-12', 10);
  assert.equal(week.start, '2026-12-07');
  assert.equal(week.end, '2026-12-13');
  assert.equal(week.days.length, 7);
  assert.equal(week.written, 2);
  assert.equal(week.avgMood, 6);
  assert.deepEqual(week.kept, { kept: 1, missed: 1, rate: 50 });
  assert.deepEqual(week.topTags[0], { word: '피곤', count: 3 });
  assert.ok(week.topWords.some((w) => w.word === '운동' && w.count === 3));
  assert.equal(week.days[1].entry, null);
});
