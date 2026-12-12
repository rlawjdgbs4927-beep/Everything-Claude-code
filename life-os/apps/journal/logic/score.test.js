import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  scoreEntry, isComplete, hasContent, isOnTime, buildDailySummary, missingItems,
} from './score.js';

const full = {
  date: '2026-12-12',
  good: '스쿼트 PR 찍었다 100kg',
  bad: '오후에 SNS 2시간 날렸다',
  fix: '폰은 책상 밖에 두고 공부한다',
  mood: 7,
  tags: ['뿌듯'],
  prevFixKept: true,
  completedOn: '2026-12-12',
};

test('a complete on-time entry with mood scores 100', () => {
  assert.equal(scoreEntry(full, 10).score, 100);
  assert.equal(isOnTime(full), true);
});

test('each line under the minimum length scores 0 for that line', () => {
  const entry = { ...full, bad: '폰', completedOn: null };
  const { score, breakdown } = scoreEntry(entry, 10);
  assert.deepEqual(breakdown.lines, [25, 0, 25]);
  assert.equal(breakdown.onTime, 0);
  assert.equal(score, 65);
});

test('late completion loses only the on-time points', () => {
  const late = { ...full, completedOn: '2026-12-13' };
  assert.equal(scoreEntry(late, 10).score, 90);
  assert.equal(isOnTime(late), false);
});

test('missing mood loses 15 points', () => {
  assert.equal(scoreEntry({ ...full, mood: null }, 10).score, 85);
});

test('isComplete and hasContent', () => {
  assert.equal(isComplete(full, 10), true);
  assert.equal(isComplete({ ...full, fix: '' }, 10), false);
  assert.equal(hasContent({ good: '', bad: '', fix: '', mood: null, tags: [] }), false);
  assert.equal(hasContent({ good: '', bad: '', fix: '', mood: 3, tags: [] }), true);
});

test('buildDailySummary returns null for an empty entry', () => {
  assert.equal(buildDailySummary({ good: '', bad: '', fix: '', mood: null, tags: [] }, 10), null);
});

test('buildDailySummary reports score, numeric metrics and a note', () => {
  const summary = buildDailySummary(full, 10);
  assert.equal(summary.score, 100);
  assert.deepEqual(summary.metrics, { mood: 7, linesDone: 3, onTime: 1, prevFixKept: 1 });
  assert.match(summary.note, /^내일: 폰은/);
});

test('buildDailySummary omits prevFixKept when unchecked and notes partial lines', () => {
  const summary = buildDailySummary({ ...full, fix: '', prevFixKept: null, completedOn: null }, 10);
  assert.equal('prevFixKept' in summary.metrics, false);
  assert.equal(summary.note, '회고 2/3줄');
});

test('missingItems tells exactly what is left', () => {
  const items = missingItems({ ...full, good: '운동함', mood: null }, 10);
  assert.deepEqual(items, ['잘한 것 7자 더 써라', '감정 점수 안 찍었다']);
  assert.deepEqual(missingItems(full, 10), []);
});
