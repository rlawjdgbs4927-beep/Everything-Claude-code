import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeBodyComp, sanitizeFood, sanitizeProtein, sanitizeRecovery, sanitizeSet, sanitizeSettings,
  sanitizeWeight, validateBodyBackup,
} from './validate.js';

test('sanitizeSet validates exercise, kg and reps', () => {
  assert.deepEqual(sanitizeSet({ exerciseId: 'bench', kg: '62.53', reps: '8', date: '2026-12-15' }).value,
    { exerciseId: 'bench', kg: 62.5, reps: 8, date: '2026-12-15' });
  assert.equal(sanitizeSet({ exerciseId: 'nope', kg: 10, reps: 5, date: '2026-12-15' }).ok, false);
  assert.equal(sanitizeSet({ exerciseId: 'bench', kg: -1, reps: 5, date: '2026-12-15' }).ok, false);
  assert.equal(sanitizeSet({ exerciseId: 'bench', kg: 60, reps: 0, date: '2026-12-15' }).ok, false);
  assert.equal(sanitizeSet({ exerciseId: 'bench', kg: 60, reps: 5.5, date: '2026-12-15' }).ok, false);
  assert.equal(sanitizeSet({ exerciseId: 'bench', kg: 60, reps: 5, date: 'x' }).ok, false);
  assert.equal(sanitizeSet({ exerciseId: 'bench', kg: '', reps: 5, date: '2026-12-15' }).ok, false);
});

test('sanitizeProtein', () => {
  assert.deepEqual(sanitizeProtein({ name: ' 닭가슴살 ', grams: '23', date: '2026-12-15' }).value,
    { name: '닭가슴살', grams: 23, date: '2026-12-15' });
  assert.equal(sanitizeProtein({ name: '', grams: 23, date: '2026-12-15' }).value.name, '직접 입력');
  assert.equal(sanitizeProtein({ name: 'x', grams: 0, date: '2026-12-15' }).ok, false);
  assert.equal(sanitizeProtein({ name: 'x', grams: 301, date: '2026-12-15' }).ok, false);
  assert.equal(sanitizeProtein({ name: 'x'.repeat(31), grams: 5, date: '2026-12-15' }).ok, false);
});

test('sanitizeWeight range and rounding', () => {
  assert.deepEqual(sanitizeWeight({ kg: '71.84', date: '2026-12-15' }).value, { kg: 71.8, date: '2026-12-15' });
  assert.equal(sanitizeWeight({ kg: 20, date: '2026-12-15' }).ok, false);
  assert.equal(sanitizeWeight({ kg: 'abc', date: '2026-12-15' }).ok, false);
});

test('sanitizeBodyComp needs at least one value, each in range', () => {
  assert.deepEqual(sanitizeBodyComp({ bodyFatPct: '14.2', muscleKg: '', waistCm: '78', date: '2026-12-15' }).value,
    { bodyFatPct: 14.2, waistCm: 78, date: '2026-12-15' });
  assert.equal(sanitizeBodyComp({ date: '2026-12-15' }).ok, false);
  assert.equal(sanitizeBodyComp({ bodyFatPct: 80, date: '2026-12-15' }).ok, false);
});

test('sanitizeFood', () => {
  assert.deepEqual(sanitizeFood({ name: '참치캔', grams: '20' }).value, { name: '참치캔', grams: 20 });
  assert.equal(sanitizeFood({ name: '', grams: 20 }).ok, false);
});

test('sanitizeRecovery keeps only known unique ids', () => {
  assert.deepEqual(sanitizeRecovery({ items: ['walk', 'walk', 'bad'], date: '2026-12-15' }).value,
    { items: ['walk'], date: '2026-12-15' });
  assert.equal(sanitizeRecovery({ items: 'walk', date: '2026-12-15' }).ok, false);
});

test('sanitizeSettings', () => {
  const ok = sanitizeSettings({
    goal: 'cut', targetWeightKg: '70', program: 'ppl', trainingDays: [6, 1, 1, 3], proteinPerKg: '1.8', onboarded: true,
  });
  assert.deepEqual(ok.value, {
    goal: 'cut', targetWeightKg: 70, program: 'ppl', trainingDays: [1, 3, 6], proteinPerKg: 1.8, onboarded: true,
  });
  assert.equal(sanitizeSettings({ ...ok.value, goal: 'x' }).ok, false);
  assert.equal(sanitizeSettings({ ...ok.value, program: 'x' }).ok, false);
  assert.equal(sanitizeSettings({ ...ok.value, trainingDays: [] }).ok, false);
  assert.equal(sanitizeSettings({ ...ok.value, trainingDays: [7] }).ok, false);
  assert.equal(sanitizeSettings({ ...ok.value, proteinPerKg: 2.5 }).ok, false);
  assert.equal(sanitizeSettings({ ...ok.value, targetWeightKg: 10 }).ok, false);
});

const wrap = (items) => ({ schemaVersion: 1, updatedAt: 'x', items });
const rec = (fields) => ({ id: 'i', createdAt: 'c', updatedAt: 'u', ...fields });

test('validateBodyBackup accepts a valid body backup and keeps only body keys', () => {
  const backup = {
    format: 'lifeos-backup', schemaVersion: 1, data: {
      'lifeos:body:sets': wrap([rec({ date: '2026-12-15', exerciseId: 'bench', kg: 60, reps: 8 })]),
      'lifeos:body:weights': wrap([rec({ date: '2026-12-15', kg: 71.5 })]),
      'lifeos:body:daily': { days: { '2026-12-15': { score: 80, metrics: {} } } },
      'lifeos:money:spend': wrap([]),
    },
  };
  const result = validateBodyBackup(backup);
  assert.equal(result.ok, true);
  assert.deepEqual(Object.keys(result.value.data).sort(), ['lifeos:body:daily', 'lifeos:body:sets', 'lifeos:body:weights']);
});

test('validateBodyBackup rejects bad records and unknown collections', () => {
  const base = { format: 'lifeos-backup', schemaVersion: 1 };
  assert.equal(validateBodyBackup(null).ok, false);
  assert.equal(validateBodyBackup({ ...base, data: { 'lifeos:body:sets': wrap([rec({ date: '2026-12-15', exerciseId: 'bench', kg: 'x', reps: 8 })]) } }).ok, false);
  assert.equal(validateBodyBackup({ ...base, data: { 'lifeos:body:weird': wrap([]) } }).ok, false);
  assert.equal(validateBodyBackup({ ...base, data: { 'lifeos:body:sets': { items: 'x' } } }).ok, false);
  assert.equal(validateBodyBackup({ ...base, data: { 'lifeos:body:daily': { days: { bad: { score: 1 } } } } }).ok, false);
  assert.equal(validateBodyBackup({ ...base, data: { 'lifeos:money:x': wrap([]) } }).ok, false);
  assert.equal(validateBodyBackup({ ...base, data: { 'lifeos:body:sets': wrap([{ date: '2026-12-15', exerciseId: 'bench', kg: 6, reps: 8 }]) } }).ok, false);
});

test('validateBodyBackup returns sanitized item values', () => {
  const backup = { format: 'lifeos-backup', schemaVersion: 1, data: {
    'lifeos:body:weights': wrap([rec({ date: '2026-12-15', kg: '70.04' })]),
  } };
  const [item] = validateBodyBackup(backup).value.data['lifeos:body:weights'].items;
  assert.equal(item.kg, 70);
  assert.equal(item.id, 'i');
});

test('sanitizers reject dates after today when today is given', () => {
  assert.equal(sanitizeWeight({ kg: 70, date: '2026-12-16' }, '2026-12-15').ok, false);
  assert.equal(sanitizeWeight({ kg: 70, date: '2026-12-15' }, '2026-12-15').ok, true);
});
