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

// ---------- Home: bodyweight ladders and the fixed 5kg dumbbell ----------

const homeTarget = { sets: 3, repMin: 8, repMax: 20 };
const hs = (date, exerciseId, reps, kg = 0) => ({ date, exerciseId, kg, reps });

test('bodyweight first session starts at the planned variant with no added load', () => {
  const rec = recommendNext('push-up', [], '2026-12-15', homeTarget);
  assert.deepEqual([rec.reason, rec.exerciseId, rec.kg], ['first', 'push-up', 0]);
});

test('fixed dumbbell first session prefills 5kg', () => {
  assert.equal(recommendNext('db-curl', [], '2026-12-15', { sets: 3, repMin: 15, repMax: 30 }).kg, 5);
});

test('maxing a bodyweight variant advances to the next variant', () => {
  const history = [hs('2026-12-10', 'push-up', 20), hs('2026-12-10', 'push-up', 20), hs('2026-12-10', 'push-up', 20)];
  const rec = recommendNext('push-up', history, '2026-12-15', homeTarget);
  assert.deepEqual([rec.reason, rec.exerciseId, rec.kg], ['advance', 'decline-push-up', 0]);
});

test('the slot follows the hardest variant already trained', () => {
  const history = [hs('2026-12-08', 'push-up', 20), hs('2026-12-10', 'decline-push-up', 12)];
  const rec = recommendNext('push-up', history, '2026-12-15', homeTarget);
  assert.deepEqual([rec.reason, rec.exerciseId], ['hold', 'decline-push-up']);
});

test('top of the ladder adds the 5kg dumbbell, then says maxed', () => {
  const t = { sets: 2, repMin: 4, repMax: 12 };
  const bw = [hs('2026-12-10', 'pull-up', 12), hs('2026-12-10', 'pull-up', 12)];
  const rec = recommendNext('negative-pull-up', bw, '2026-12-15', t);
  assert.deepEqual([rec.reason, rec.exerciseId, rec.kg], ['increase', 'pull-up', 5]);
  const loaded = [hs('2026-12-10', 'pull-up', 12, 5), hs('2026-12-10', 'pull-up', 12, 5)];
  assert.equal(recommendNext('negative-pull-up', loaded, '2026-12-15', t).reason, 'maxed');
});

test('fixed dumbbell at the top of the range says maxed instead of adding weight', () => {
  const t = { sets: 2, repMin: 15, repMax: 30 };
  const history = [hs('2026-12-10', 'db-curl', 30, 5), hs('2026-12-10', 'db-curl', 30, 5)];
  const rec = recommendNext('db-curl', history, '2026-12-15', t);
  assert.deepEqual([rec.reason, rec.kg], ['maxed', 5]);
});

test('bodyweight stalled twice at zero load steps back one variant', () => {
  const history = [hs('2026-12-08', 'decline-push-up', 5), hs('2026-12-10', 'decline-push-up', 6)];
  const rec = recommendNext('push-up', history, '2026-12-15', homeTarget);
  assert.deepEqual([rec.reason, rec.exerciseId], ['regress', 'push-up']);
});

test('bodyweight stalled twice with added load drops the load', () => {
  const t = { sets: 1, repMin: 4, repMax: 12 };
  const history = [hs('2026-12-08', 'pull-up', 3, 5), hs('2026-12-10', 'pull-up', 2, 5)];
  const rec = recommendNext('pull-up', history, '2026-12-15', t);
  assert.deepEqual([rec.reason, rec.exerciseId, rec.kg], ['deload', 'pull-up', 0]);
});

test('fixed dumbbell stalled twice just holds (cannot go lighter)', () => {
  const t = { sets: 1, repMin: 15, repMax: 30 };
  const history = [hs('2026-12-08', 'db-curl', 10, 5), hs('2026-12-10', 'db-curl', 9, 5)];
  assert.equal(recommendNext('db-curl', history, '2026-12-15', t).reason, 'hold');
});

test('gym recommendations report their own exercise id', () => {
  assert.equal(recommendNext('bench', [set('2026-12-10', 60, 9)], '2026-12-15', target).exerciseId, 'bench');
});

test('bodyweight PR is a reps record (e1RM is meaningless without load)', () => {
  const sets = [hs('2026-12-10', 'push-up', 15), hs('2026-12-15', 'push-up', 17)];
  const [pr] = detectPRs(sets, '2026-12-15');
  assert.deepEqual(pr.kinds, ['reps']);
  assert.equal(pr.reps, 17);
  assert.deepEqual(detectPRs([hs('2026-12-10', 'push-up', 15), hs('2026-12-15', 'push-up', 15)], '2026-12-15'), []);
});

test('bodyweight PR: more added load counts as a weight record', () => {
  const sets = [hs('2026-12-10', 'pull-up', 8), hs('2026-12-15', 'pull-up', 5, 5)];
  assert.deepEqual(detectPRs(sets, '2026-12-15')[0].kinds, ['weight']);
});

test('bodyweight summary reads 맨몸 / +5kg instead of 0kg', () => {
  const history = [hs('2026-12-10', 'push-up', 12), hs('2026-12-12', 'pull-up', 5, 5)];
  assert.equal(recommendNext('push-up', history, '2026-12-15', homeTarget).lastSummary, '맨몸 × 12');
  assert.equal(recommendNext('pull-up', history, '2026-12-15', homeTarget).lastSummary, '+5kg × 5');
});
