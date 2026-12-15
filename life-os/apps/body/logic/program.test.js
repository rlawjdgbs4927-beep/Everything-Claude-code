import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plannedSessionFor, plannedSetCount, weeklySchedule } from './program.js';

const upperLower = { program: 'upper-lower', trainingDays: [1, 2, 4, 5] };

test('training days rotate through the program days in weekday order', () => {
  // 2026-12-14 Mon, 15 Tue, 17 Thu, 18 Fri
  assert.equal(plannedSessionFor('2026-12-14', upperLower).dayId, 'upper');
  assert.equal(plannedSessionFor('2026-12-15', upperLower).dayId, 'lower');
  assert.equal(plannedSessionFor('2026-12-17', upperLower).dayId, 'upper');
  assert.equal(plannedSessionFor('2026-12-18', upperLower).dayId, 'lower');
});

test('non-training weekday is a planned rest day', () => {
  const plan = plannedSessionFor('2026-12-16', upperLower);
  assert.equal(plan.type, 'rest');
  assert.equal(plannedSetCount(plan), 0);
});

test('workout plan carries exercises and set count', () => {
  const plan = plannedSessionFor('2026-12-14', upperLower);
  assert.equal(plan.type, 'workout');
  assert.equal(plan.name, '상체');
  assert.equal(plan.exercises[0].exerciseId, 'bench');
  assert.equal(plannedSetCount(plan), 17);
});

test('ppl over six days repeats push/pull/legs', () => {
  const settings = { program: 'ppl', trainingDays: [1, 2, 3, 4, 5, 6] };
  const ids = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19']
    .map((d) => plannedSessionFor(d, settings).dayId);
  assert.deepEqual(ids, ['push', 'pull', 'legs', 'push', 'pull', 'legs']);
});

test('unknown program falls back to rest instead of throwing', () => {
  assert.equal(plannedSessionFor('2026-12-14', { program: 'nope', trainingDays: [1] }).type, 'rest');
});

test('weeklySchedule lists Monday to Sunday', () => {
  const week = weeklySchedule(upperLower);
  assert.equal(week.length, 7);
  assert.deepEqual(week[0], { weekday: 1, label: '월', name: '상체' });
  assert.deepEqual(week[2], { weekday: 3, label: '수', name: '휴식' });
  assert.deepEqual(week[6], { weekday: 0, label: '일', name: '휴식' });
});

test('home program: upper/lower on the four default days, every slot has sets', () => {
  const settings = { program: 'home', trainingDays: [1, 2, 4, 5] };
  const names = ['2026-12-14', '2026-12-15', '2026-12-17', '2026-12-18'].map((d) => plannedSessionFor(d, settings).name);
  assert.deepEqual(names, ['상체 A', '하체 A', '상체 B', '하체 B']);
  const sets = ['2026-12-14', '2026-12-15', '2026-12-17', '2026-12-18']
    .map((d) => plannedSetCount(plannedSessionFor(d, settings)));
  assert.ok(sets.every((n) => n >= 15 && n <= 22), `sets per session ${sets}`);
});
