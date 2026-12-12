import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePlannerBackup, emptyPlannerBackup, PLANNER_COLLECTIONS } from './backup.js';

const wrap = (data) => ({ format: 'lifeos-backup', schemaVersion: 1, data });
const task = { id: 't', title: '할 일', date: '2026-12-12', done: false };

test('accepts a valid planner backup', () => {
  const res = validatePlannerBackup(wrap({
    'lifeos:planner:tasks': { items: [task] },
    'lifeos:planner:daily': { days: { '2026-12-12': { score: 80 } } },
  }));
  assert.equal(res.ok, true);
});

test('rejects foreign keys, bad shapes and bad tasks', () => {
  assert.equal(validatePlannerBackup(null).ok, false);
  assert.equal(validatePlannerBackup({ format: 'x', data: {} }).ok, false);
  assert.equal(validatePlannerBackup(wrap({ 'lifeos:body:workouts': { items: [] } })).ok, false);
  assert.equal(validatePlannerBackup(wrap({ 'lifeos:planner:unknown': { items: [] } })).ok, false);
  assert.equal(validatePlannerBackup(wrap({ 'lifeos:planner:tasks': { items: 'x' } })).ok, false);
  assert.equal(validatePlannerBackup(wrap({ 'lifeos:planner:tasks': { items: [{ ...task, title: 5 }] } })).ok, false);
  assert.equal(validatePlannerBackup(wrap({ 'lifeos:planner:tasks': { items: [{ ...task, date: 'x' }] } })).ok, false);
  assert.equal(validatePlannerBackup(wrap({ 'lifeos:planner:daily': { days: [] } })).ok, false);
  assert.equal(validatePlannerBackup(wrap({})).ok, false);
});

test('emptyPlannerBackup clears every planner key', () => {
  const backup = emptyPlannerBackup('now');
  assert.equal(backup.format, 'lifeos-backup');
  assert.equal(Object.keys(backup.data).length, PLANNER_COLLECTIONS.length + 1);
  assert.deepEqual(backup.data['lifeos:planner:daily'].days, {});
  assert.deepEqual(backup.data['lifeos:planner:tasks'].items, []);
});
