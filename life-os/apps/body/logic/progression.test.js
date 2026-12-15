import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bestE1rm, detectPRs, e1rm, recommendNext, roundToStep } from './progression.js';

const target = { sets: 3, repMin: 8, repMax: 12 };
const set = (date, kg, reps, exerciseId = 'bench') => ({ date, exerciseId, kg, reps });

test('e1rm uses Epley and returns kg for singles', () => {
  assert.equal(e1rm(100, 1), 100);
  assert.equal(e1rm(60, 10), 80);
  assert.equal(e1rm(0, 5), 0);
});

test('roundToStep keeps one decimal', () => {
  assert.equal(roundToStep(63.4, 2.5), 62.5);
  assert.equal(roundToStep(57.6, 1), 58);
});

test('no history: first session asks for a starting weight', () => {
  const rec = recommendNext('bench', [], '2026-12-15', target);
  assert.equal(rec.reason, 'first');
  assert.equal(rec.kg, null);
});

test('all planned sets at the top of the range -> add one step', () => {
  const history = [set('2026-12-10', 60, 12), set('2026-12-10', 60, 12), set('2026-12-10', 60, 12)];
  const rec = recommendNext('bench', history, '2026-12-15', target);
  assert.equal(rec.reason, 'increase');
  assert.equal(rec.kg, 62.5);
  assert.equal(rec.lastSummary, '60kg × 12, 12, 12');
});

test('range not maxed -> hold the weight', () => {
  const history = [set('2026-12-10', 60, 12), set('2026-12-10', 60, 11), set('2026-12-10', 60, 10)];
  const rec = recommendNext('bench', history, '2026-12-15', target);
  assert.equal(rec.reason, 'hold');
  assert.equal(rec.kg, 60);
});

test('fewer sets than planned is not a progression even at max reps', () => {
  const history = [set('2026-12-10', 60, 12), set('2026-12-10', 60, 12)];
  assert.equal(recommendNext('bench', history, '2026-12-15', target).reason, 'hold');
});

test('two sessions in a row below the range at the same weight -> deload 10%', () => {
  const history = [
    set('2026-12-08', 70, 8), set('2026-12-08', 70, 6), set('2026-12-08', 70, 5),
    set('2026-12-10', 70, 7), set('2026-12-10', 70, 6), set('2026-12-10', 70, 6),
  ];
  const rec = recommendNext('bench', history, '2026-12-15', target);
  assert.equal(rec.reason, 'deload');
  assert.equal(rec.kg, 62.5);
});

test('one failed session alone only holds', () => {
  const history = [set('2026-12-08', 65, 9), set('2026-12-10', 70, 7)];
  assert.equal(recommendNext('bench', history, '2026-12-15', target).reason, 'hold');
});

test('sets on or after the target date are ignored', () => {
  const history = [set('2026-12-15', 100, 12), set('2026-12-10', 60, 9)];
  const rec = recommendNext('bench', history, '2026-12-15', target);
  assert.equal(rec.kg, 60);
});

test('other exercises are ignored', () => {
  const rec = recommendNext('bench', [set('2026-12-10', 100, 5, 'squat')], '2026-12-15', target);
  assert.equal(rec.reason, 'first');
});

test('bestE1rm picks the best set', () => {
  assert.equal(bestE1rm([set('d', 60, 10), set('d', 70, 3)]), 80);
  assert.equal(bestE1rm([]), 0);
});

test('detectPRs reports weight and e1RM records against earlier days only', () => {
  const sets = [
    set('2026-12-10', 60, 10), set('2026-12-10', 60, 8),
    set('2026-12-15', 62.5, 10), set('2026-12-15', 62.5, 6),
    set('2026-12-15', 100, 5, 'squat'),
  ];
  const prs = detectPRs(sets, '2026-12-15');
  assert.equal(prs.length, 1);
  assert.equal(prs[0].exerciseId, 'bench');
  assert.deepEqual(prs[0].kinds, ['weight', 'e1rm']);
  assert.equal(prs[0].kg, 62.5);
});

test('detectPRs: e1RM-only record', () => {
  const sets = [set('2026-12-10', 60, 8), set('2026-12-15', 60, 10)];
  assert.deepEqual(detectPRs(sets, '2026-12-15')[0].kinds, ['e1rm']);
});

test('detectPRs: no PR when nothing beats history', () => {
  const sets = [set('2026-12-10', 60, 10), set('2026-12-15', 60, 9)];
  assert.deepEqual(detectPRs(sets, '2026-12-15'), []);
});
