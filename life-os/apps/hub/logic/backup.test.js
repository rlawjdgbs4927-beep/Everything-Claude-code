import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupAgeDays, backupFileName, cleanBackup, formatBytes, inspectBackup } from './backup.js';

const valid = {
  format: 'lifeos-backup',
  schemaVersion: 1,
  exportedAt: '2026-12-16T12:00:00.000Z',
  data: {
    'lifeos:profile': { birthYear: 2007 },
    'lifeos:body:daily': { days: {} },
    'lifeos:body:sets': { items: [] },
    'lifeos:hub:ledger': { items: [] },
  },
};

test('inspectBackup counts keys per app', () => {
  const result = inspectBackup(valid);
  assert.equal(result.ok, true);
  assert.equal(result.keyCount, 4);
  assert.equal(result.hasProfile, true);
  assert.deepEqual(result.apps, { body: 2, hub: 1 });
  assert.equal(result.exportedAt, '2026-12-16T12:00:00.000Z');
});

test('inspectBackup rejects files that are not Life OS backups', () => {
  assert.equal(inspectBackup(null).ok, false);
  assert.equal(inspectBackup({ format: 'other', data: {} }).ok, false);
  assert.equal(inspectBackup({ format: 'lifeos-backup', data: [] }).ok, false);
  assert.equal(inspectBackup({ format: 'lifeos-backup', data: {} }).ok, false);
  const foreign = inspectBackup({ format: 'lifeos-backup', data: { 'other:key': {}, 'lifeos:nope:x': {} } });
  assert.equal(foreign.ok, false);
  assert.match(foreign.error, /Life OS 데이터가 없다/);
});

test('inspectBackup rejects values that are not objects', () => {
  const bad = inspectBackup({ format: 'lifeos-backup', data: { 'lifeos:body:daily': 'boom' } });
  assert.equal(bad.ok, false);
  assert.match(bad.error, /lifeos:body:daily/);
});

test('backupFileName and backupAgeDays', () => {
  assert.equal(backupFileName('2026-12-17'), 'lifeos-backup-2026-12-17.json');
  assert.equal(backupAgeDays(null, new Date('2026-12-17T00:00:00Z')), null);
  assert.equal(backupAgeDays('2026-12-07T00:00:00Z', new Date('2026-12-17T01:00:00Z')), 10);
  assert.equal(backupAgeDays('junk', new Date()), null);
});

test('formatBytes', () => {
  assert.equal(formatBytes(512), '512B');
  assert.equal(formatBytes(2048), '2.0KB');
  assert.equal(formatBytes(3 * 1024 * 1024), '3.00MB');
});

test('cleanBackup keeps known Life OS keys only', () => {
  const dirty = { ...valid, data: { ...valid.data, 'lifeos:evil:x': {}, 'other:y': {}, 'lifeos:body:Bad Key': {} } };
  const clean = cleanBackup(dirty);
  assert.deepEqual(Object.keys(clean.data).sort(), Object.keys(valid.data).sort());
  assert.equal(clean.format, 'lifeos-backup');
  assert.equal(dirty.data['lifeos:evil:x'] !== undefined, true);
});
