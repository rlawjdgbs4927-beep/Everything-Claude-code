import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTask, taskMigrations } from './migrate.js';

test('normalizeTask fills defaults and repairs bad fields without mutating', () => {
  const raw = Object.freeze({ id: 'a', title: 'x', date: '2026-12-12', priority: 'urgent', postponedFrom: 'bad' });
  const t = normalizeTask(raw);
  assert.equal(t.priority, 'mid');
  assert.equal(t.done, false);
  assert.equal(t.mit, false);
  assert.equal(t.dropped, false);
  assert.equal(t.postponeCount, 0);
  assert.deepEqual(t.postponedFrom, []);
  assert.equal(raw.priority, 'urgent');
});

test('taskMigrations only returns tasks that need a patch', () => {
  const good = normalizeTask({ id: 'g', title: 'g', date: '2026-12-12', priority: 'high' });
  const patches = taskMigrations([good, { id: 'b', title: 'b', date: '2026-12-12' }]);
  assert.equal(patches.length, 1);
  assert.equal(patches[0].id, 'b');
  assert.equal(patches[0].patch.priority, 'mid');
});
