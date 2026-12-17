import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeMetrics, latestWeight, safeNote } from './metrics.js';

test('body metrics', () => {
  assert.deepEqual(
    describeMetrics('body', { volumeKg: 12400, sets: 18, plannedSets: 20, proteinG: 132, proteinTargetG: 140, weightKg: 71.8 }),
    ['볼륨 12,400kg', '세트 18/20', '단백질 132/140g', '체중 71.8kg'],
  );
  assert.deepEqual(describeMetrics('body', { sets: 0, plannedSets: 0 }), []);
});

test('knowledge, planner, money and journal metrics', () => {
  assert.deepEqual(describeMetrics('knowledge', { studyMin: 85, goalMin: 120, tilCount: 2, dueLeft: 0 }),
    ['공부 1시간 25분 / 2시간', '배운 것 2개', '복습 끝']);
  assert.deepEqual(describeMetrics('knowledge', { studyMin: 0, goalMin: 60, dueLeft: 12 }), ['공부 0분 / 1시간', '복습 12장 남음']);
  assert.deepEqual(describeMetrics('planner', { done: 4, planned: 6, mitDone: 1, mitTotal: 1 }), ['할 일 4/6', 'MIT 1/1']);
  assert.deepEqual(describeMetrics('money', { spentWon: 12400, budgetWon: 30000, noSpend: 0 }), ['지출 1.24만원 / 예산 3만원']);
  assert.deepEqual(describeMetrics('money', { spentWon: 0, budgetWon: 30000, noSpend: 1 }), ['지출 0만원 / 예산 3만원', '무지출']);
  assert.deepEqual(describeMetrics('journal', { linesDone: 3, mood: 7 }), ['회고 3/3줄', '감정 7/10']);
});

test('career metrics (lifeos:career:daily)', () => {
  assert.deepEqual(describeMetrics('career', { minutes: 50, logs: 2, tasksDone: 1, focusMet: 1, examDays: 12 }),
    ['진척 2건 · 50분', '할 일 완료 1', '집중 과제 달성', '시험 D-12']);
  assert.deepEqual(describeMetrics('career', { minutes: 0, logs: 1, tasksDone: 0, focusMet: 0 }), ['진척 1건 · 0분', '집중 과제 미달']);
});

test('unknown apps and junk values produce nothing', () => {
  assert.deepEqual(describeMetrics('condition', { a: 1 }), []);
  assert.deepEqual(describeMetrics('body', { volumeKg: 'lots', sets: Infinity }), []);
  assert.deepEqual(describeMetrics('body', null), []);
});

test('safeNote keeps short strings only', () => {
  assert.equal(safeNote('  하체 데이  '), '하체 데이');
  assert.equal(safeNote(42), '');
  assert.equal(safeNote('x'.repeat(200)).length, 80);
});

test('latestWeight finds the newest body weight', () => {
  const body = { '2026-12-10': { metrics: { weightKg: 71.2 } }, '2026-12-15': { metrics: { weightKg: 71.9 } }, '2026-12-16': { metrics: {} } };
  assert.deepEqual(latestWeight(body), { date: '2026-12-15', kg: 71.9 });
  assert.equal(latestWeight({}), null);
});
