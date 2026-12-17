import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carriedTaskFields, carryCandidates, minutesByTask, monthProgress, tasksOfMonth } from './tasks.js';

const task = (id, month, over = {}) => ({
  id, month, title: id, goalId: 'g', certId: null, projectId: null, done: false, doneDate: null,
  carriedFrom: null, createdAt: `2026-11-0${id.length}T00:00:00Z`, ...over,
});

test('tasksOfMonth: open first, then done, each by creation', () => {
  const tasks = [task('bb', '2026-12', { done: true }), task('a', '2026-12'), task('ccc', '2026-12'), task('x', '2026-11')];
  assert.deepEqual(tasksOfMonth(tasks, '2026-12').map((t) => t.id), ['a', 'ccc', 'bb']);
});

test('carryCandidates: last month, unfinished, not carried yet', () => {
  const tasks = [
    task('a', '2026-11'), task('bb', '2026-11', { done: true }), task('ccc', '2026-11'),
    task('dddd', '2026-12', { carriedFrom: 'a' }), task('eeeee', '2026-10'),
  ];
  assert.deepEqual(carryCandidates(tasks, '2026-12').map((t) => t.id), ['ccc']);
  assert.deepEqual(carryCandidates([task('a', '2026-12')], '2027-01').map((t) => t.id), ['a']);
});

test('carriedTaskFields resets done and links back', () => {
  const copy = carriedTaskFields(task('a', '2026-11', { certId: 'c', done: true, doneDate: '2026-11-03' }), '2026-12');
  assert.deepEqual(copy, { month: '2026-12', title: 'a', goalId: 'g', certId: 'c', projectId: null, done: false, doneDate: null, carriedFrom: 'a' });
});

test('minutesByTask and monthProgress', () => {
  const m = minutesByTask([{ taskId: 'a', minutes: 20 }, { taskId: 'a', minutes: 15 }, { taskId: 'b', minutes: 5 }]);
  assert.equal(m.get('a'), 35);
  assert.equal(m.get('b'), 5);
  assert.deepEqual(monthProgress([task('a', 'm', { done: true }), task('b', 'm')]), { done: 1, total: 2, ratio: 0.5 });
  assert.deepEqual(monthProgress([]), { done: 0, total: 0, ratio: 0 });
});
