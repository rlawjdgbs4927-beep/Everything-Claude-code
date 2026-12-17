import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrateSettings } from './migrate.js';
import { DEFAULT_SETTINGS, SCHEMA_VERSION } from './constants.js';

test('migrateSettings fills defaults for a first run', () => {
  assert.deepEqual(migrateSettings(undefined), { ...DEFAULT_SETTINGS, schemaVersion: SCHEMA_VERSION });
});

test('migrateSettings keeps valid fields and replaces broken ones one by one', () => {
  const migrated = migrateSettings({ onboarded: true, startDate: '2026-12-01', notify: 'yes', extra: 1, id: 'x' });
  assert.equal(migrated.onboarded, true);
  assert.equal(migrated.startDate, '2026-12-01');
  assert.equal(migrated.notify, false);
  assert.equal('extra' in migrated, false);
});
