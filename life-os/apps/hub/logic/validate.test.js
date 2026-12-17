import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SETTINGS_FIELDS, ageFrom, bmi, validateProfile, validateStartDate } from './validate.js';

test('validateProfile accepts sane values and converts strings', () => {
  const result = validateProfile({ birthYear: '2007', heightCm: '182', startWeightKg: '71.55' }, 2026);
  assert.equal(result.ok, true);
  assert.deepEqual(result.value, { birthYear: 2007, heightCm: 182, startWeightKg: 71.6 });
});

test('validateProfile reports each bad field', () => {
  const result = validateProfile({ birthYear: '1800', heightCm: 'abc', startWeightKg: '0' }, 2026);
  assert.equal(result.ok, false);
  assert.deepEqual(Object.keys(result.errors).sort(), ['birthYear', 'heightCm', 'startWeightKg']);
  assert.equal(validateProfile({ birthYear: '2030', heightCm: '180', startWeightKg: '70' }, 2026).ok, false);
});

test('validateStartDate allows today and the past only', () => {
  assert.equal(validateStartDate('2026-12-17', '2026-12-17'), null);
  assert.equal(validateStartDate('2026-11-01', '2026-12-17'), null);
  assert.match(validateStartDate('2026-12-18', '2026-12-17'), /미래/);
  assert.match(validateStartDate('2026-13-01', '2026-12-17'), /날짜/);
});

test('ageFrom and bmi', () => {
  assert.equal(ageFrom(2007, 2026), 19);
  assert.equal(bmi(71.5, 182), 21.6);
  assert.equal(bmi(70, 0), null);
});

test('SETTINGS_FIELDS reject wrong types', () => {
  assert.equal(SETTINGS_FIELDS.onboarded(true), true);
  assert.equal(SETTINGS_FIELDS.onboarded('yes'), undefined);
  assert.equal(SETTINGS_FIELDS.startDate('2026-12-01'), '2026-12-01');
  assert.equal(SETTINGS_FIELDS.startDate('bad'), undefined);
  assert.equal(SETTINGS_FIELDS.startDate(null), null);
  assert.equal(SETTINGS_FIELDS.lastBackupAt('2026-12-01T00:00:00.000Z'), '2026-12-01T00:00:00.000Z');
  assert.equal(SETTINGS_FIELDS.lastBackupAt('yesterday'), undefined);
  assert.equal(SETTINGS_FIELDS.featuredTitle('streak-7'), 'streak-7');
  assert.equal(SETTINGS_FIELDS.featuredTitle(7), undefined);
});
