import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDailySummary, coachLines, computeScore, proteinTarget } from './score.js';

const plan = {
  type: 'workout', name: '상체', dayId: 'upper',
  exercises: [
    { exerciseId: 'bench', sets: 2, repMin: 6, repMax: 10 },
    { exerciseId: 'ohp', sets: 2, repMin: 8, repMax: 12 },
  ],
};
const rest = { type: 'rest', name: '휴식', dayId: null, exercises: [] };
const set = (exerciseId, kg = 50, reps = 8) => ({ exerciseId, kg, reps });

test('proteinTarget = weight × factor, rounded', () => {
  assert.equal(proteinTarget(71.5, 2.0), 143);
  assert.equal(proteinTarget(70, 1.6), 112);
});

test('perfect workout day = 100', () => {
  const r = computeScore({
    plan, sets: [set('bench'), set('bench'), set('ohp'), set('ohp')],
    proteinG: 140, proteinTargetG: 143, weightLogged: true, recoveryCount: 0,
  });
  assert.equal(r.score, 100);
  assert.deepEqual(r.parts, { training: 50, protein: 30, weight: 20 });
});

test('extra sets of one exercise do not fill another exercise', () => {
  const r = computeScore({
    plan, sets: [set('bench'), set('bench'), set('bench'), set('bench'), set('squat')],
    proteinG: 0, proteinTargetG: 143, weightLogged: false, recoveryCount: 0,
  });
  assert.equal(r.doneSets, 2);
  assert.equal(r.plannedSets, 4);
  assert.equal(r.parts.training, 25);
  assert.equal(r.score, 25);
});

test('protein below 90% scales linearly', () => {
  const r = computeScore({ plan: rest, sets: [], proteinG: 64, proteinTargetG: 160, weightLogged: false, recoveryCount: 0 });
  assert.equal(r.parts.protein, 13); // 64 / 144 * 30 = 13.3
});

test('rest day: two recovery items earn full training points', () => {
  const r = computeScore({ plan: rest, sets: [], proteinG: 150, proteinTargetG: 143, weightLogged: true, recoveryCount: 2 });
  assert.equal(r.score, 100);
  const half = computeScore({ plan: rest, sets: [], proteinG: 0, proteinTargetG: 143, weightLogged: false, recoveryCount: 1 });
  assert.equal(half.parts.training, 25);
});

test('training on a rest day counts as recovery done', () => {
  const r = computeScore({ plan: rest, sets: [set('bench')], proteinG: 0, proteinTargetG: 143, weightLogged: false, recoveryCount: 0 });
  assert.equal(r.parts.training, 50);
});

test('zero protein target never divides by zero', () => {
  const r = computeScore({ plan: rest, sets: [], proteinG: 10, proteinTargetG: 0, weightLogged: false, recoveryCount: 0 });
  assert.equal(r.parts.protein, 30);
});

test('coachLines names what is missing', () => {
  const r = computeScore({ plan, sets: [set('bench')], proteinG: 100, proteinTargetG: 143, weightLogged: false, recoveryCount: 0 });
  assert.deepEqual(coachLines(r, { proteinG: 100, proteinTargetG: 143, plan }), [
    '세트 3개 남았다', '단백질 43g 부족', '체중 안 쟀다',
  ]);
  const rr = computeScore({ plan: rest, sets: [], proteinG: 200, proteinTargetG: 143, weightLogged: true, recoveryCount: 1 });
  assert.deepEqual(coachLines(rr, { proteinG: 200, proteinTargetG: 143, plan: rest }), ['회복 1개 더 해라']);
});

test('buildDailySummary returns null when the day has no records', () => {
  assert.equal(buildDailySummary({
    plan, sets: [], proteinG: 0, proteinTargetG: 143, weightKg: null, recoveryCount: 0, prs: [], hasRecords: false,
  }), null);
});

test('buildDailySummary metrics and PR note', () => {
  const summary = buildDailySummary({
    plan, sets: [set('bench', 60, 10), set('bench', 60, 10)], proteinG: 150, proteinTargetG: 143,
    weightKg: 71.8, recoveryCount: 0, prs: [{ exerciseId: 'bench' }], hasRecords: true,
  });
  assert.equal(summary.score, 75);
  assert.deepEqual(summary.metrics, {
    volumeKg: 1200, sets: 2, plannedSets: 4, proteinG: 150, proteinTargetG: 143, weightKg: 71.8,
  });
  assert.equal(summary.note, '상체 · 벤치프레스 PR');
});

test('buildDailySummary note for rest day without PR', () => {
  const summary = buildDailySummary({
    plan: rest, sets: [], proteinG: 50, proteinTargetG: 143, weightKg: null, recoveryCount: 2, prs: [], hasRecords: true,
  });
  assert.equal(summary.note, '휴식일');
  assert.equal('weightKg' in summary.metrics, false);
});

test('any variant of a ladder counts toward its planned slot', () => {
  const homePlan = { type: 'workout', name: '상체', dayId: 'x', exercises: [{ exerciseId: 'push-up', sets: 2 }] };
  const r = computeScore({
    plan: homePlan, sets: [set('decline-push-up', 0, 10), set('incline-push-up', 0, 20), set('pull-up', 0, 5)],
    proteinG: 0, proteinTargetG: 100, weightLogged: false, recoveryCount: 0,
  });
  assert.equal(r.doneSets, 2);
  assert.equal(r.plannedSets, 2);
});

test('bodyweight volume uses body weight', () => {
  const summary = buildDailySummary({
    plan: rest, sets: [set('pull-up', 0, 10)], proteinG: 0, proteinTargetG: 100, weightKg: 70,
    bodyKg: 70, recoveryCount: 0, prs: [], hasRecords: true,
  });
  assert.equal(summary.metrics.volumeKg, 700);
});
