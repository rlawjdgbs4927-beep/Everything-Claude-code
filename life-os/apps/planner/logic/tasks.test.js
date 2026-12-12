import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateTaskInput, newTaskFields, sortTasks, visibleTasks, toggleDonePatch, mitCount,
  canToggleMit, postponePatch, dropPatch, unresolvedBefore, postponeWarning,
} from './tasks.js';

const task = (over) => ({ ...newTaskFields({ title: 't', priority: 'mid', date: '2026-12-12' }), id: 'x', createdAt: '1', ...over });

test('validateTaskInput trims titles and checks priority/date', () => {
  assert.deepEqual(validateTaskInput({ title: '  보고서  ', date: '2026-12-12' }).value,
    { title: '보고서', priority: 'mid', date: '2026-12-12' });
  assert.equal(validateTaskInput({ title: '   ', date: '2026-12-12' }).ok, false);
  assert.equal(validateTaskInput({ title: 'a'.repeat(101), date: '2026-12-12' }).ok, false);
  assert.equal(validateTaskInput({ title: 'a', priority: 'urgent', date: '2026-12-12' }).ok, false);
  assert.equal(validateTaskInput({ title: 'a', date: '2026-13-01' }).ok, false);
  assert.equal(validateTaskInput(null).ok, false);
});

test('sortTasks puts open, MIT, high priority first without mutating', () => {
  const list = [
    task({ id: 'a', done: true, priority: 'high' }),
    task({ id: 'b', priority: 'low' }),
    task({ id: 'c', priority: 'high' }),
    task({ id: 'd', priority: 'low', mit: true }),
  ];
  const copy = [...list];
  assert.deepEqual(sortTasks(list).map((t) => t.id), ['d', 'c', 'b', 'a']);
  assert.deepEqual(list, copy);
});

test('visibleTasks hides dropped tasks and other dates', () => {
  const list = [task({ id: 'a' }), task({ id: 'b', dropped: true }), task({ id: 'c', date: '2026-12-13' })];
  assert.deepEqual(visibleTasks(list, '2026-12-12').map((t) => t.id), ['a']);
});

test('toggleDonePatch flips state', () => {
  assert.deepEqual(toggleDonePatch(task(), 'now'), { done: true, doneAt: 'now' });
  assert.deepEqual(toggleDonePatch(task({ done: true }), 'now'), { done: false, doneAt: null });
});

test('MIT limit is enforced per day', () => {
  const list = [task({ id: 'a', mit: true }), task({ id: 'b', mit: true }), task({ id: 'c' })];
  assert.equal(mitCount(list, '2026-12-12'), 2);
  assert.equal(canToggleMit(list, list[2], 2), false);
  assert.equal(canToggleMit(list, list[2], 3), true);
  assert.equal(canToggleMit(list, list[0], 2), true);
});

test('postponePatch moves forward and remembers where it came from', () => {
  const patch = postponePatch(task({ mit: true, postponeCount: 1, postponedFrom: [{ date: '2026-12-11', mit: false }] }), '2026-12-13');
  assert.equal(patch.date, '2026-12-13');
  assert.equal(patch.mit, false);
  assert.equal(patch.postponeCount, 2);
  assert.deepEqual(patch.postponedFrom.at(-1), { date: '2026-12-12', mit: true });
  assert.throws(() => postponePatch(task(), '2026-12-12'), /이후/);
});

test('dropPatch keeps the task on its day as dropped', () => {
  assert.deepEqual(dropPatch('now'), { dropped: true, droppedAt: 'now' });
});

test('unresolvedBefore lists open past tasks oldest first', () => {
  const list = [
    task({ id: 'a', date: '2026-12-11' }), task({ id: 'b', date: '2026-12-10' }),
    task({ id: 'c', date: '2026-12-10', done: true }), task({ id: 'd', date: '2026-12-09', dropped: true }),
    task({ id: 'e' }),
  ];
  assert.deepEqual(unresolvedBefore(list, '2026-12-12').map((t) => t.id), ['b', 'a']);
});

test('postponeWarning fires from the third postpone', () => {
  assert.equal(postponeWarning(task({ postponeCount: 2 })), null);
  assert.match(postponeWarning(task({ postponeCount: 3 })), /3번 미뤘다/);
});
