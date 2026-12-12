import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeEntryInput, sanitizeSettings, validateJournalBackup, sanitizeWeeklyLine } from './validate.js';

const today = '2026-12-12';

test('sanitizeEntryInput normalizes valid input', () => {
  const result = sanitizeEntryInput({
    date: '2026-12-11', good: '  잘함  ', bad: '', fix: '고침', mood: '7', tags: ['뿌듯', '뿌듯', '피곤'], prevFixKept: true,
  }, today);
  assert.equal(result.ok, true);
  assert.deepEqual(result.value, {
    date: '2026-12-11', good: '잘함', bad: '', fix: '고침', mood: 7, tags: ['뿌듯', '피곤'], prevFixKept: true,
  });
});

test('sanitizeEntryInput rejects future dates, bad moods and unknown tags', () => {
  const result = sanitizeEntryInput({ date: '2026-12-13', mood: 11, tags: ['해킹'] }, today);
  assert.equal(result.ok, false);
  assert.equal(result.errors.length, 3);
});

test('sanitizeEntryInput rejects too many tags and too long lines', () => {
  const tags = ['뿌듯', '집중', '평온', '의욕', '감사', '피곤'];
  const result = sanitizeEntryInput({ date: today, tags, good: 'x'.repeat(501) }, today);
  assert.equal(result.ok, false);
  assert.equal(result.errors.length, 2);
});

test('sanitizeEntryInput treats missing mood and prevFixKept as null', () => {
  const result = sanitizeEntryInput({ date: today, mood: '', prevFixKept: 'yes' }, today);
  assert.equal(result.ok, true);
  assert.equal(result.value.mood, null);
  assert.equal(result.value.prevFixKept, null);
});

test('sanitizeSettings clamps minChars into range', () => {
  assert.deepEqual(sanitizeSettings({ minChars: '0' }), { ok: false, errors: ['한 줄 최소 글자 수는 1~100 사이로 정해라'] });
  assert.deepEqual(sanitizeSettings({ minChars: 15 }), { ok: true, value: { minChars: 15 } });
});

test('sanitizeWeeklyLine trims and limits length', () => {
  assert.deepEqual(sanitizeWeeklyLine('  버텼다 '), { ok: true, value: '버텼다' });
  assert.equal(sanitizeWeeklyLine('x'.repeat(501)).ok, false);
});

const backup = (data) => ({ format: 'lifeos-backup', schemaVersion: 1, data });

test('validateJournalBackup accepts a journal export', () => {
  const result = validateJournalBackup(backup({
    'lifeos:journal:entries': { items: [{ id: 'a', date: today, good: 'x', bad: '', fix: '', mood: 5, tags: [] }] },
    'lifeos:journal:daily': { days: {} },
  }));
  assert.deepEqual(result, { ok: true, errors: [] });
});

test('validateJournalBackup rejects other apps and malformed entries', () => {
  assert.equal(validateJournalBackup(null).ok, false);
  assert.equal(validateJournalBackup(backup({ 'lifeos:body:workouts': { items: [] } })).ok, false);
  assert.equal(validateJournalBackup(backup({ 'lifeos:journal:entries': { items: 'x' } })).ok, false);
  assert.equal(validateJournalBackup(backup({
    'lifeos:journal:entries': { items: [{ id: 'a', date: 'bad', good: 1, mood: 99, tags: 'x' }] },
  })).ok, false);
  assert.equal(validateJournalBackup(backup({})).ok, false);
  assert.equal(validateJournalBackup(backup({ 'lifeos:journal:notes': { items: [{ id: 'n', kind: 'bad' }] } })).ok, false);
  assert.equal(validateJournalBackup(backup({
    'lifeos:journal:notes': { items: [{ id: 'n', kind: 'wish', text: '다크모드', date: today }] },
  })).ok, true);
});
