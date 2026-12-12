import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrateEntry, migrateEntries, ENTRY_VERSION } from './migrate.js';

test('migrateEntry fills defaults without touching the original', () => {
  const raw = Object.freeze({ id: 'a', date: '2026-12-12', good: '잘함' });
  const migrated = migrateEntry(raw);
  assert.deepEqual(migrated, {
    id: 'a', date: '2026-12-12', good: '잘함', bad: '', fix: '', mood: null, tags: [],
    prevFixKept: null, completedOn: null, v: ENTRY_VERSION,
  });
  assert.equal(raw.bad, undefined);
});

test('migrateEntry keeps existing valid values and fixes broken types', () => {
  const migrated = migrateEntry({ id: 'b', date: '2026-12-12', mood: 4, tags: 'x', prevFixKept: false, completedOn: '2026-12-12' });
  assert.equal(migrated.mood, 4);
  assert.deepEqual(migrated.tags, []);
  assert.equal(migrated.prevFixKept, false);
  assert.equal(migrated.completedOn, '2026-12-12');
});

test('migrateEntries maps every record', () => {
  assert.equal(migrateEntries([{ id: 'a' }, { id: 'b' }]).length, 2);
});
