import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildNote, coachLines, computeScore, reviewRatio } from './score.js';

const base = { studyMin: 120, goalMin: 120, reviewCleared: 10, dueLeft: 0, tilCount: 1 };

test('perfect day scores 100', () => {
  assert.deepEqual(computeScore(base), { score: 100, parts: { time: 50, review: 30, til: 20 } });
});

test('time is proportional and capped at the goal', () => {
  assert.equal(computeScore({ ...base, studyMin: 60 }).parts.time, 25);
  assert.equal(computeScore({ ...base, studyMin: 400 }).parts.time, 50);
  assert.equal(computeScore({ ...base, studyMin: 0 }).parts.time, 0);
});

test('review: nothing due is full marks; remaining cards cut proportionally', () => {
  assert.equal(reviewRatio(0, 0), 1);
  assert.equal(computeScore({ ...base, reviewCleared: 0, dueLeft: 0 }).parts.review, 30);
  assert.equal(computeScore({ ...base, reviewCleared: 5, dueLeft: 15 }).parts.review, 8);
  assert.equal(computeScore({ ...base, reviewCleared: 0, dueLeft: 4 }).parts.review, 0);
});

test('TIL is all or nothing', () => {
  assert.equal(computeScore({ ...base, tilCount: 0 }).score, 80);
  assert.equal(computeScore({ ...base, tilCount: 3 }).parts.til, 20);
});

test('empty day only gets the "nothing due" review points', () => {
  assert.equal(computeScore({ studyMin: 0, goalMin: 120, reviewCleared: 0, dueLeft: 0, tilCount: 0 }).score, 30);
});

test('coach lines name what is missing', () => {
  assert.deepEqual(coachLines(base), []);
  assert.deepEqual(coachLines({ studyMin: 35, goalMin: 120, dueLeft: 12, tilCount: 0 }), [
    '공부 1시간 25분 부족. 타이머 켜라', '복습 12장 남았다. 지금 넘겨라', '오늘 배운 것 0개. 한 줄 써라',
  ]);
});

test('hub note', () => {
  assert.equal(buildNote({ studyMin: 85, dueLeft: 0, tilCount: 2 }), '공부 1시간 25분 · 복습 완료 · 배운 것 2개');
  assert.equal(buildNote({ studyMin: 0, dueLeft: 3, tilCount: 0 }), '공부 0분 · 복습 3장 남음 · 배운 것 0개');
});
