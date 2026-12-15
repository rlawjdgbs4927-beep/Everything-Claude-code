import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrateSettings } from './migrate.js';
import { DEFAULT_SETTINGS } from './constants.js';

test('missing settings become defaults', () => {
  assert.deepEqual(migrateSettings(undefined), { ...DEFAULT_SETTINGS, schemaVersion: 1 });
});

test('saved fields win, missing fields are filled, extra store fields dropped', () => {
  const saved = { id: 'x', date: '2026-12-15', goal: 'cut', onboarded: true };
  const result = migrateSettings(saved);
  assert.equal(result.goal, 'cut');
  assert.equal(result.onboarded, true);
  assert.equal(result.program, DEFAULT_SETTINGS.program);
  assert.equal('id' in result, false);
});

test('invalid saved values fall back to defaults field by field', () => {
  const result = migrateSettings({ goal: 'nope', proteinPerKg: 9, trainingDays: 'x', onboarded: true });
  assert.equal(result.goal, DEFAULT_SETTINGS.goal);
  assert.equal(result.proteinPerKg, DEFAULT_SETTINGS.proteinPerKg);
  assert.deepEqual(result.trainingDays, DEFAULT_SETTINGS.trainingDays);
  assert.equal(result.onboarded, true);
});
