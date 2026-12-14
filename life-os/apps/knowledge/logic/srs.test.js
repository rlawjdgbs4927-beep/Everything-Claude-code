import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildQueue, intervalLabel, isDue, MIN_EASE, newCardState, previewIntervals, schedule,
} from './srs.js';

const T = '2026-12-14';
const card = (fields = {}) => ({ ...newCardState(), id: 'x', createdAt: '2026-12-01T00:00:00Z', ...fields });

test('new card: good -> 1 day, easy -> 4 days, again -> back today', () => {
  const good = schedule(card(), 'good', T);
  assert.equal(good.state, 'review');
  assert.equal(good.interval, 1);
  assert.equal(good.due, '2026-12-15');
  assert.equal(good.reps, 1);
  assert.equal(good.firstReviewDate, T);
  assert.equal(schedule(card(), 'easy', T).interval, 4);
  const again = schedule(card(), 'again', T);
  assert.deepEqual([again.state, again.due, again.interval, again.lapses], ['learning', T, 0, 0]);
});

test('review card grows by ease; hard grows slowly and lowers ease', () => {
  const c = card({ state: 'review', interval: 10, ease: 2.5, reps: 3 });
  assert.equal(schedule(c, 'good', T).interval, 25);
  const hard = schedule(c, 'hard', T);
  assert.equal(hard.interval, 12);
  assert.equal(hard.ease, 2.35);
  const easy = schedule(c, 'easy', T);
  assert.equal(easy.interval, 33);
  assert.equal(easy.ease, 2.65);
});

test('lapse on a review card counts and lowers ease, never below the floor', () => {
  const lapse = schedule(card({ state: 'review', interval: 20, ease: 1.4 }), 'again', T);
  assert.equal(lapse.lapses, 1);
  assert.equal(lapse.ease, MIN_EASE);
  assert.equal(lapse.due, T);
});

test('relearning card after again uses first intervals and keeps firstReviewDate', () => {
  const learning = card({ state: 'learning', interval: 0, firstReviewDate: '2026-12-01', reps: 4 });
  const next = schedule(learning, 'good', T);
  assert.equal(next.interval, 1);
  assert.equal(next.firstReviewDate, '2026-12-01');
});

test('schedule does not mutate and rejects unknown grades', () => {
  const c = Object.freeze(card());
  schedule(c, 'good', T);
  assert.throws(() => schedule(c, 'perfect', T), /알 수 없는 평가/);
});

test('previewIntervals', () => {
  assert.deepEqual(previewIntervals(card()), { again: 0, hard: 1, good: 1, easy: 4 });
});

test('buildQueue: due first, then new cards up to the remaining daily limit', () => {
  const cards = [
    card({ id: 'n1', createdAt: '2026-12-02T00:00:00Z' }),
    card({ id: 'n2', createdAt: '2026-12-03T00:00:00Z' }),
    card({ id: 'r1', state: 'review', due: '2026-12-13' }),
    card({ id: 'r2', state: 'review', due: '2026-12-20' }),
    card({ id: 't1', state: 'review', due: '2026-12-15', firstReviewDate: T }),
  ];
  const q = buildQueue(cards, T, 2);
  assert.deepEqual(q.due.map((c) => c.id), ['r1']);
  assert.equal(q.introducedToday, 1);
  assert.deepEqual(q.fresh.map((c) => c.id), ['n1']);
  assert.equal(buildQueue(cards, T, 0).fresh.length, 0);
  assert.equal(isDue(card(), T), false);
});

test('intervalLabel', () => {
  assert.equal(intervalLabel(0), '지금');
  assert.equal(intervalLabel(3), '3일');
  assert.equal(intervalLabel(60), '2달');
  assert.equal(intervalLabel(511), '1.4년');
});

test('buildQueue puts cards failed today behind unseen ones, earliest failure first', () => {
  const cards = [
    card({ id: 'f2', state: 'learning', due: T, lastReviewDate: T, updatedAt: '2026-12-14T10:05:00Z' }),
    card({ id: 'f1', state: 'learning', due: T, lastReviewDate: T, updatedAt: '2026-12-14T10:00:00Z' }),
    card({ id: 'u', state: 'review', due: T }),
  ];
  assert.deepEqual(buildQueue(cards, T, 0).due.map((c) => c.id), ['u', 'f1', 'f2']);
});
